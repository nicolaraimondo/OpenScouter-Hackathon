"""Interaction sequence Transformer -- predicts next user action.

Phase 3 model. Takes (DOM_encoding, ND_profile, action_history) -> next_action.

Training modes:
    - Pre-training (browsing mode): Self-supervised next-action prediction on
      unlabeled browsing sessions.  The model learns general web interaction
      patterns conditioned on ND profile.
    - Fine-tuning (testing mode): Supervised on labeled testing sessions with
      multi-modal signals (facial, voice, DOM context).  The model learns to
      predict frustration-associated action patterns.

Architecture:
    1. Action embedding + sinusoidal positional encoding
    2. ND profile conditioning via cross-attention
    3. Optional DOM context conditioning via cross-attention
    4. Causal (autoregressive) self-attention mask
    5. Output logits over the action vocabulary
"""

from __future__ import annotations

import logging
import math
from typing import Optional

import torch
import torch.nn as nn
import torch.nn.functional as F

from ...config import ND_CATEGORIES, EVENT_TYPES

logger = logging.getLogger(__name__)


# ---------------------------------------------------------------------------
# ActionTokenizer
# ---------------------------------------------------------------------------


class ActionTokenizer:
    """Convert user action events to integer token sequences.

    Token layout:
        [0]          = [PAD]
        [1]          = [BOS] (beginning of sequence)
        [2]          = [EOS] (end of sequence)
        [3..3+N-1]   = action type tokens
        [3+N .. ]    = element hash buckets (element identity encoded via
                       hashing into a fixed number of bins)

    The final token ID for an action is:
        base_offset + (element_hash % num_element_buckets)
    where base_offset = len(SPECIAL) + len(ACTION_TYPES).
    """

    ACTION_TYPES: list[str] = [
        "[PAD]",
        "[BOS]",
        "[EOS]",
        "click",
        "scroll",
        "navigation",
        "input",
        "hover",
        "rage_click",
        "tab_navigation",
        "error",
        "flag",
        "cursor_move",
        "session_start",
        "session_end",
        "step_transition",
        "break_start",
        "custom",
    ]

    PAD_ID: int = 0
    BOS_ID: int = 1
    EOS_ID: int = 2

    def __init__(self, num_element_buckets: int = 256) -> None:
        self.num_element_buckets = num_element_buckets

        # Build action type -> ID mapping.
        self._action_to_id: dict[str, int] = {
            action: idx for idx, action in enumerate(self.ACTION_TYPES)
        }

        # Element bucket offset starts after all action type tokens.
        self._element_offset = len(self.ACTION_TYPES)

        # Total vocab = special/action tokens + element buckets
        self.vocab_size = self._element_offset + num_element_buckets

    def encode_action(self, event_type: str, element_hash: int = 0) -> int:
        """Encode a single action event into a token ID.

        Parameters
        ----------
        event_type:
            One of the known action types (e.g. ``"click"``, ``"scroll"``).
        element_hash:
            Hash of the element selector.  Used to differentiate actions
            on different DOM elements.

        Returns
        -------
        int
            Token ID in ``[0, vocab_size)``.
        """
        action_id = self._action_to_id.get(event_type, self._action_to_id.get("custom", 3))

        if element_hash == 0:
            return action_id

        # Combine action type and element identity into a single token.
        bucket = element_hash % self.num_element_buckets
        return self._element_offset + bucket

    def decode_action(self, token_id: int) -> tuple[str, int]:
        """Decode a token ID back to (event_type, element_bucket).

        Parameters
        ----------
        token_id:
            Integer token ID.

        Returns
        -------
        tuple[str, int]
            ``(event_type_string, element_bucket_index)``.
            If the token is a pure action type (no element), bucket is -1.
        """
        if token_id < self._element_offset:
            if 0 <= token_id < len(self.ACTION_TYPES):
                return self.ACTION_TYPES[token_id], -1
            return "[UNK]", -1

        bucket = token_id - self._element_offset
        return "element_action", bucket

    def encode_sequence(
        self,
        events: list[tuple[str, int]],
        max_length: int = 512,
        add_bos: bool = True,
        add_eos: bool = True,
    ) -> list[int]:
        """Encode a full action sequence with optional BOS/EOS.

        Parameters
        ----------
        events:
            List of ``(event_type, element_hash)`` tuples.
        max_length:
            Maximum output length (truncates from the end).
        add_bos:
            Prepend [BOS] token.
        add_eos:
            Append [EOS] token.

        Returns
        -------
        list[int]
            Token ID sequence.
        """
        tokens: list[int] = []
        if add_bos:
            tokens.append(self.BOS_ID)

        for event_type, element_hash in events:
            tokens.append(self.encode_action(event_type, element_hash))

        if add_eos:
            tokens.append(self.EOS_ID)

        # Truncate to max_length (keep BOS, trim tail, re-add EOS).
        if len(tokens) > max_length:
            tokens = tokens[: max_length - 1] + [self.EOS_ID]

        return tokens

    def pad_sequence(self, tokens: list[int], max_length: int = 512) -> list[int]:
        """Pad a token sequence to ``max_length`` with [PAD]."""
        return tokens + [self.PAD_ID] * (max_length - len(tokens))


# ---------------------------------------------------------------------------
# NDProfileEncoder
# ---------------------------------------------------------------------------


class NDProfileEncoder(nn.Module):
    """Encode ND categories into a dense vector for cross-attention conditioning.

    Accepts multi-hot category indicators and produces a single
    ``d_model``-dimensional conditioning vector per sample.

    Parameters
    ----------
    num_categories:
        Number of ND categories (default 13, matching ``ND_CATEGORIES``).
    d_model:
        Output embedding dimension.
    """

    def __init__(self, num_categories: int = 13, d_model: int = 128) -> None:
        super().__init__()
        self.num_categories = num_categories
        self.d_model = d_model

        # Learnable embedding per category
        self.embedding = nn.Embedding(num_categories, d_model)

        # Projection after aggregation
        self.projection = nn.Sequential(
            nn.Linear(d_model, d_model),
            nn.GELU(),
            nn.LayerNorm(d_model),
        )

    def forward(self, nd_category_ids: torch.Tensor) -> torch.Tensor:
        """Encode multi-hot ND categories.

        Parameters
        ----------
        nd_category_ids:
            Multi-hot tensor of shape ``(batch, num_categories)`` where
            1.0 indicates the tester has that ND category.

        Returns
        -------
        torch.Tensor
            Conditioning vector of shape ``(batch, d_model)``.
        """
        # Weight embeddings by the multi-hot mask: (batch, num_cat, 1) * (num_cat, d_model)
        weights = nd_category_ids.float().unsqueeze(-1)  # (batch, num_cat, 1)
        all_embeddings = self.embedding.weight.unsqueeze(0)  # (1, num_cat, d_model)

        # Weighted sum of category embeddings.
        weighted = (all_embeddings * weights).sum(dim=1)  # (batch, d_model)

        # Normalize by number of active categories to avoid magnitude scaling.
        active_count = weights.sum(dim=1).clamp(min=1.0)  # (batch, 1)
        weighted = weighted / active_count

        return self.projection(weighted)


# ---------------------------------------------------------------------------
# Cross-attention conditioning layer
# ---------------------------------------------------------------------------


class CrossAttentionConditioner(nn.Module):
    """Single-head cross-attention layer for conditioning on external context.

    Used to inject ND profile or DOM context into the action sequence
    representation.
    """

    def __init__(self, d_model: int, nhead: int = 4, dropout: float = 0.1) -> None:
        super().__init__()
        self.cross_attn = nn.MultiheadAttention(
            embed_dim=d_model,
            num_heads=nhead,
            dropout=dropout,
            batch_first=True,
        )
        self.norm = nn.LayerNorm(d_model)
        self.dropout = nn.Dropout(dropout)

    def forward(
        self,
        query: torch.Tensor,
        context: torch.Tensor,
        context_mask: torch.Tensor | None = None,
    ) -> torch.Tensor:
        """Apply cross-attention.

        Parameters
        ----------
        query:
            Sequence tensor ``(batch, seq_len, d_model)`` from the main
            Transformer.
        context:
            Context tensor ``(batch, ctx_len, d_model)`` from ND profile
            or DOM encoder.
        context_mask:
            Optional key padding mask for the context.

        Returns
        -------
        torch.Tensor
            Conditioned sequence ``(batch, seq_len, d_model)``.
        """
        attn_output, _ = self.cross_attn(
            query=query,
            key=context,
            value=context,
            key_padding_mask=context_mask,
        )
        return self.norm(query + self.dropout(attn_output))


# ---------------------------------------------------------------------------
# Sinusoidal positional encoding (reused from dom_encoder, standalone here
# to keep this module self-contained).
# ---------------------------------------------------------------------------


class _PositionalEncoding(nn.Module):
    """Sinusoidal positional encoding."""

    def __init__(self, d_model: int, max_len: int = 512, dropout: float = 0.1) -> None:
        super().__init__()
        self.dropout = nn.Dropout(p=dropout)

        pe = torch.zeros(max_len, d_model)
        position = torch.arange(0, max_len, dtype=torch.float32).unsqueeze(1)
        div_term = torch.exp(
            torch.arange(0, d_model, 2, dtype=torch.float32)
            * (-math.log(10000.0) / d_model)
        )
        pe[:, 0::2] = torch.sin(position * div_term)
        pe[:, 1::2] = torch.cos(position * div_term)
        pe = pe.unsqueeze(0)
        self.register_buffer("pe", pe)

    def forward(self, x: torch.Tensor) -> torch.Tensor:
        x = x + self.pe[:, : x.size(1), :]
        return self.dropout(x)


# ---------------------------------------------------------------------------
# InteractionSequenceModel
# ---------------------------------------------------------------------------


class InteractionSequenceModel(nn.Module):
    """Transformer for predicting next user interaction.

    This is the primary Phase 3 sequence model. It autoregressively predicts
    the next action token given action history, ND profile, and optional
    DOM context.

    Architecture:
        - Action token embedding + sinusoidal positional encoding
        - Causal (lower-triangular) self-attention mask for autoregressive
          generation
        - ND profile conditioning via cross-attention after each layer
        - Optional DOM context conditioning via a second cross-attention

    Parameters
    ----------
    action_vocab_size:
        Size of the action token vocabulary.
    d_model:
        Hidden dimension throughout.
    nhead:
        Number of attention heads.
    num_layers:
        Number of Transformer decoder layers.
    max_seq_len:
        Maximum action sequence length.
    num_nd_categories:
        Number of ND categories for the profile encoder.
    dropout:
        Dropout probability.
    """

    def __init__(
        self,
        action_vocab_size: int = 1024,
        d_model: int = 128,
        nhead: int = 4,
        num_layers: int = 4,
        max_seq_len: int = 512,
        num_nd_categories: int = 13,
        dropout: float = 0.1,
    ) -> None:
        super().__init__()
        self.d_model = d_model
        self.max_seq_len = max_seq_len
        self.action_vocab_size = action_vocab_size

        # Action token embedding
        self.action_embedding = nn.Embedding(
            num_embeddings=action_vocab_size,
            embedding_dim=d_model,
            padding_idx=0,  # [PAD] = 0
        )

        # Positional encoding
        self.positional_encoding = _PositionalEncoding(
            d_model=d_model,
            max_len=max_seq_len,
            dropout=dropout,
        )

        # ND profile encoder
        self.nd_encoder = NDProfileEncoder(
            num_categories=num_nd_categories,
            d_model=d_model,
        )

        # Transformer decoder layers (causal self-attention + cross-attention)
        self.self_attn_layers = nn.ModuleList()
        self.nd_cross_attn_layers = nn.ModuleList()
        self.dom_cross_attn_layers = nn.ModuleList()
        self.ffn_layers = nn.ModuleList()

        for _ in range(num_layers):
            # Causal self-attention
            self.self_attn_layers.append(
                nn.TransformerEncoderLayer(
                    d_model=d_model,
                    nhead=nhead,
                    dim_feedforward=d_model * 4,
                    dropout=dropout,
                    activation="gelu",
                    batch_first=True,
                    norm_first=True,
                )
            )
            # Cross-attention for ND conditioning
            self.nd_cross_attn_layers.append(
                CrossAttentionConditioner(d_model=d_model, nhead=nhead, dropout=dropout)
            )
            # Cross-attention for DOM context (optional)
            self.dom_cross_attn_layers.append(
                CrossAttentionConditioner(d_model=d_model, nhead=nhead, dropout=dropout)
            )

        # Output head
        self.output_norm = nn.LayerNorm(d_model)
        self.output_head = nn.Linear(d_model, action_vocab_size)

    def _generate_causal_mask(self, seq_len: int, device: torch.device) -> torch.Tensor:
        """Generate a causal (lower-triangular) attention mask.

        Returns a float mask where masked positions are ``-inf`` and
        unmasked positions are ``0.0``, compatible with
        ``nn.TransformerEncoderLayer``.
        """
        mask = torch.triu(
            torch.full((seq_len, seq_len), float("-inf"), device=device),
            diagonal=1,
        )
        return mask

    def forward(
        self,
        action_ids: torch.Tensor,
        nd_profile: torch.Tensor,
        dom_context: torch.Tensor | None = None,
        attention_mask: torch.Tensor | None = None,
    ) -> torch.Tensor:
        """Forward pass through the sequence model.

        Parameters
        ----------
        action_ids:
            Integer tensor ``(batch, seq_len)`` of action token IDs.
        nd_profile:
            Multi-hot tensor ``(batch, num_nd_categories)`` indicating
            the tester's ND categories.
        dom_context:
            Optional DOM encoder output ``(batch, num_elements, d_model)``
            for cross-attention conditioning.
        attention_mask:
            Optional boolean padding mask ``(batch, seq_len)`` where
            ``True`` = ignore position.

        Returns
        -------
        torch.Tensor
            Logits over the action vocabulary, shape
            ``(batch, seq_len, action_vocab_size)``.
        """
        batch_size, seq_len = action_ids.shape
        device = action_ids.device

        # Embed actions
        x = self.action_embedding(action_ids) * math.sqrt(self.d_model)
        x = self.positional_encoding(x)

        # Build causal mask
        causal_mask = self._generate_causal_mask(seq_len, device)

        # Build padding mask
        if attention_mask is None:
            attention_mask = action_ids == 0  # PAD positions

        # Encode ND profile as conditioning context: (batch, 1, d_model)
        nd_cond = self.nd_encoder(nd_profile).unsqueeze(1)

        # Pass through transformer layers
        for self_attn, nd_cross, dom_cross in zip(
            self.self_attn_layers,
            self.nd_cross_attn_layers,
            self.dom_cross_attn_layers,
        ):
            # Causal self-attention
            x = self_attn(x, src_mask=causal_mask, src_key_padding_mask=attention_mask)

            # ND profile cross-attention
            x = nd_cross(query=x, context=nd_cond)

            # DOM context cross-attention (if available)
            if dom_context is not None:
                x = dom_cross(query=x, context=dom_context)

        # Output logits
        x = self.output_norm(x)
        logits = self.output_head(x)  # (batch, seq_len, vocab_size)
        return logits

    @torch.no_grad()
    def generate(
        self,
        start_tokens: torch.Tensor,
        nd_profile: torch.Tensor,
        max_length: int = 100,
        temperature: float = 1.0,
        top_k: int = 10,
        dom_context: torch.Tensor | None = None,
    ) -> torch.Tensor:
        """Autoregressively generate an action sequence.

        Parameters
        ----------
        start_tokens:
            Seed token IDs ``(batch, seed_len)``.  Typically just ``[BOS]``.
        nd_profile:
            Multi-hot ND categories ``(batch, num_nd_categories)``.
        max_length:
            Maximum sequence length to generate.
        temperature:
            Sampling temperature.  Lower = more deterministic.
        top_k:
            Number of top tokens to sample from at each step.
        dom_context:
            Optional DOM context for conditioning.

        Returns
        -------
        torch.Tensor
            Generated token IDs ``(batch, generated_len)``.
        """
        self.eval()
        device = start_tokens.device
        generated = start_tokens.clone()

        eos_id = 2  # [EOS]

        for _ in range(max_length - start_tokens.size(1)):
            # Truncate to max_seq_len if needed.
            input_ids = generated[:, -self.max_seq_len :]

            logits = self.forward(
                action_ids=input_ids,
                nd_profile=nd_profile,
                dom_context=dom_context,
            )

            # Take logits for the last position.
            next_logits = logits[:, -1, :] / max(temperature, 1e-8)

            # Top-k filtering.
            if top_k > 0 and top_k < next_logits.size(-1):
                topk_values, _ = torch.topk(next_logits, top_k, dim=-1)
                threshold = topk_values[:, -1].unsqueeze(-1)
                next_logits = next_logits.masked_fill(next_logits < threshold, float("-inf"))

            # Sample from the filtered distribution.
            probs = F.softmax(next_logits, dim=-1)
            next_token = torch.multinomial(probs, num_samples=1)  # (batch, 1)

            generated = torch.cat([generated, next_token], dim=1)

            # Stop if all sequences have generated [EOS].
            if (next_token == eos_id).all():
                break

        return generated
