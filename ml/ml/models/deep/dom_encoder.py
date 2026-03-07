"""DOM tree encoder -- converts DOM structure into fixed-size representation.

Phase 3 model. Uses a hierarchical Transformer to encode DOM tree structure.
Shared input module for all deep learning models.

Architecture overview:
    1. Element-level: Each DOM element is tokenized (tag + attributes + position)
       and embedded into a d_model-dimensional vector.
    2. Tree-level: A Transformer encoder applies self-attention across all
       element embeddings with sinusoidal positional encoding reflecting
       DOM traversal order.
    3. Output: The [CLS] token representation is projected to produce a
       fixed-size page-level embedding.

Usage:
    tokenizer = DOMTokenizer(vocab_size=512)
    tokenizer.build_vocab(training_elements)
    encoder = DOMEncoder(vocab_size=512, d_model=128)

    token_ids = tokenizer.batch_tokenize(elements, max_length=64)
    page_embedding = encoder(token_ids)  # (batch, d_model)
"""

from __future__ import annotations

import logging
import math
from typing import Any

import torch
import torch.nn as nn

from ...config import ND_CATEGORIES

logger = logging.getLogger(__name__)


# ---------------------------------------------------------------------------
# DOMTokenizer
# ---------------------------------------------------------------------------


class DOMTokenizer:
    """Convert DOM element features into token sequences for the encoder.

    Each element is represented as a short token sequence:
        [CLS] <tag_token> <attr_token_1> ... <attr_token_n> [SEP]

    Vocabularies are built from training data. Unknown tags / attributes
    fall back to the [UNK] special token.
    """

    SPECIAL_TOKENS: dict[str, int] = {
        "[PAD]": 0,
        "[CLS]": 1,
        "[SEP]": 2,
        "[UNK]": 3,
    }

    # Attribute keys that are encoded as binary presence tokens.
    _BINARY_ATTR_KEYS = (
        "has_aria_label",
        "has_role",
        "has_alt_text",
        "is_interactive",
        "is_form_element",
        "input_focus_without_label",
    )

    def __init__(self, vocab_size: int = 512) -> None:
        self.vocab_size = vocab_size
        self.tag_vocab: dict[str, int] = {}
        self.attr_vocab: dict[str, int] = {}
        self._next_id: int = len(self.SPECIAL_TOKENS)

    # ------------------------------------------------------------------
    # Vocabulary construction
    # ------------------------------------------------------------------

    def build_vocab(self, elements: list[dict[str, Any]]) -> None:
        """Build vocabulary from training elements.

        Parameters
        ----------
        elements:
            List of element feature dicts (e.g. serialized
            ``ElementFeatureVector`` dicts).  Each must contain at least
            a ``tag`` key.
        """
        tag_counts: dict[str, int] = {}
        attr_counts: dict[str, int] = {}

        for elem in elements:
            tag = str(elem.get("tag", "unknown")).lower()
            tag_counts[tag] = tag_counts.get(tag, 0) + 1

            for attr_key in self._BINARY_ATTR_KEYS:
                if elem.get(attr_key):
                    token_name = f"attr:{attr_key}"
                    attr_counts[token_name] = attr_counts.get(token_name, 0) + 1

        # Assign IDs in frequency order, respecting vocab budget.
        budget = self.vocab_size - self._next_id
        sorted_tags = sorted(tag_counts, key=lambda t: -tag_counts[t])
        sorted_attrs = sorted(attr_counts, key=lambda a: -attr_counts[a])

        idx = self._next_id
        for tag in sorted_tags:
            if idx >= self.vocab_size:
                break
            self.tag_vocab[tag] = idx
            idx += 1

        for attr in sorted_attrs:
            if idx >= self.vocab_size:
                break
            self.attr_vocab[attr] = idx
            idx += 1

        self._next_id = idx
        logger.info(
            "DOMTokenizer vocab built: %d tags, %d attrs, %d / %d used.",
            len(self.tag_vocab),
            len(self.attr_vocab),
            self._next_id,
            self.vocab_size,
        )

    # ------------------------------------------------------------------
    # Tokenization
    # ------------------------------------------------------------------

    def tokenize(self, element: dict[str, Any]) -> list[int]:
        """Convert a single element feature dict to a list of token IDs.

        Token sequence: [CLS] <tag> <attr_1> ... <attr_n> [SEP]
        """
        tokens: list[int] = [self.SPECIAL_TOKENS["[CLS]"]]

        # Tag token
        tag = str(element.get("tag", "unknown")).lower()
        tokens.append(self.tag_vocab.get(tag, self.SPECIAL_TOKENS["[UNK]"]))

        # Attribute presence tokens
        for attr_key in self._BINARY_ATTR_KEYS:
            if element.get(attr_key):
                token_name = f"attr:{attr_key}"
                tid = self.attr_vocab.get(token_name, self.SPECIAL_TOKENS["[UNK]"])
                tokens.append(tid)

        tokens.append(self.SPECIAL_TOKENS["[SEP]"])
        return tokens

    def batch_tokenize(
        self,
        elements: list[dict[str, Any]],
        max_length: int = 64,
    ) -> torch.Tensor:
        """Tokenize and pad a batch of elements.

        Parameters
        ----------
        elements:
            List of element feature dicts.
        max_length:
            Maximum token sequence length.  Shorter sequences are padded;
            longer sequences are truncated (keeping [CLS] and [SEP]).

        Returns
        -------
        torch.Tensor
            Integer tensor of shape ``(len(elements), max_length)``.
        """
        pad_id = self.SPECIAL_TOKENS["[PAD]"]
        sep_id = self.SPECIAL_TOKENS["[SEP]"]
        batch: list[list[int]] = []

        for elem in elements:
            ids = self.tokenize(elem)

            # Truncate if needed, ensuring [SEP] is the last real token.
            if len(ids) > max_length:
                ids = ids[: max_length - 1] + [sep_id]

            # Pad to max_length.
            ids = ids + [pad_id] * (max_length - len(ids))
            batch.append(ids)

        return torch.tensor(batch, dtype=torch.long)


# ---------------------------------------------------------------------------
# Sinusoidal positional encoding
# ---------------------------------------------------------------------------


class SinusoidalPositionalEncoding(nn.Module):
    """Standard sinusoidal positional encoding (Vaswani et al., 2017)."""

    def __init__(self, d_model: int, max_len: int = 512, dropout: float = 0.1) -> None:
        super().__init__()
        self.dropout = nn.Dropout(p=dropout)

        pe = torch.zeros(max_len, d_model)
        position = torch.arange(0, max_len, dtype=torch.float32).unsqueeze(1)
        div_term = torch.exp(
            torch.arange(0, d_model, 2, dtype=torch.float32) * (-math.log(10000.0) / d_model)
        )
        pe[:, 0::2] = torch.sin(position * div_term)
        pe[:, 1::2] = torch.cos(position * div_term)
        pe = pe.unsqueeze(0)  # (1, max_len, d_model)
        self.register_buffer("pe", pe)

    def forward(self, x: torch.Tensor) -> torch.Tensor:
        """Add positional encoding to input embeddings.

        Parameters
        ----------
        x:
            Tensor of shape ``(batch, seq_len, d_model)``.
        """
        x = x + self.pe[:, : x.size(1), :]
        return self.dropout(x)


# ---------------------------------------------------------------------------
# DOMEncoder
# ---------------------------------------------------------------------------


class DOMEncoder(nn.Module):
    """Hierarchical Transformer encoder for DOM tree structure.

    Architecture:
        1. Element-level: Each element -> embedding via tag + attributes +
           position encoding.
        2. Tree-level: Multi-head self-attention over element embeddings
           captures inter-element relationships (sibling, parent-child
           proximity in DOM order).
        3. Output: The [CLS] token embedding is projected to a fixed-size
           page representation of dimension ``d_model``.

    Parameters
    ----------
    vocab_size:
        Total vocabulary size for the token embedding table.
    d_model:
        Hidden dimension throughout the encoder.
    nhead:
        Number of attention heads in each Transformer layer.
    num_layers:
        Number of stacked Transformer encoder layers.
    max_elements:
        Maximum number of DOM elements (sequence length).
    dropout:
        Dropout probability applied to embeddings and attention.
    """

    def __init__(
        self,
        vocab_size: int = 512,
        d_model: int = 128,
        nhead: int = 4,
        num_layers: int = 2,
        max_elements: int = 256,
        dropout: float = 0.1,
    ) -> None:
        super().__init__()
        self.d_model = d_model

        # Token embedding
        self.token_embedding = nn.Embedding(
            num_embeddings=vocab_size,
            embedding_dim=d_model,
            padding_idx=0,  # [PAD] = 0
        )

        # Positional encoding for DOM traversal order
        self.positional_encoding = SinusoidalPositionalEncoding(
            d_model=d_model,
            max_len=max_elements,
            dropout=dropout,
        )

        # Transformer encoder layers
        encoder_layer = nn.TransformerEncoderLayer(
            d_model=d_model,
            nhead=nhead,
            dim_feedforward=d_model * 4,
            dropout=dropout,
            activation="gelu",
            batch_first=True,
            norm_first=True,
        )
        self.transformer_encoder = nn.TransformerEncoder(
            encoder_layer=encoder_layer,
            num_layers=num_layers,
            enable_nested_tensor=False,
        )

        # Output projection (from [CLS] token to page embedding)
        self.output_norm = nn.LayerNorm(d_model)
        self.output_projection = nn.Linear(d_model, d_model)

    def forward(
        self,
        token_ids: torch.Tensor,
        attention_mask: torch.Tensor | None = None,
    ) -> torch.Tensor:
        """Encode a batch of tokenized DOM elements.

        Parameters
        ----------
        token_ids:
            Integer tensor of shape ``(batch_size, seq_len)`` containing
            token IDs produced by ``DOMTokenizer.batch_tokenize``.
        attention_mask:
            Optional boolean mask of shape ``(batch_size, seq_len)``.
            ``True`` indicates positions that should be **masked** (ignored).
            If not provided, padding tokens (ID=0) are masked automatically.

        Returns
        -------
        torch.Tensor
            Fixed-size page representations of shape ``(batch_size, d_model)``.
        """
        # Build padding mask if not provided: True where token_id == 0 (PAD).
        if attention_mask is None:
            attention_mask = token_ids == 0  # (batch, seq_len), True = masked

        # Embed tokens and add positional encoding.
        x = self.token_embedding(token_ids) * math.sqrt(self.d_model)
        x = self.positional_encoding(x)

        # Transformer encoder (src_key_padding_mask: True = ignore).
        x = self.transformer_encoder(x, src_key_padding_mask=attention_mask)

        # Extract [CLS] token representation (position 0).
        cls_output = x[:, 0, :]  # (batch, d_model)

        # Project and normalize.
        output = self.output_projection(self.output_norm(cls_output))
        return output
