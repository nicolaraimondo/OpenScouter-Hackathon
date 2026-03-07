"""Behavioral VAE -- learns latent distributions of behavioral patterns per ND category.

Phase 3 model. Enables sampling diverse synthetic sessions for data
augmentation and behavioral profile analysis.

The VAE is trained on behavioral feature vectors extracted from real sessions
(via ``compute_session_behavioral_features``).  The latent space is
conditioned on ND categories so that each category cluster learns its own
behavioral distribution.

Applications:
    - Data augmentation: Sample synthetic behavioral profiles for under-
      represented ND categories.
    - Behavioral analysis: Visualize latent space clusters to understand
      how different ND categories navigate differently.
    - Anomaly detection: Flag sessions whose behavioral vectors have low
      reconstruction probability under their ND category's learned distribution.

Architecture:
    - Encoder: input_dim -> hidden -> (mu, log_var) with ND conditioning
    - Reparameterization trick for differentiable sampling
    - Decoder: latent_dim -> hidden -> input_dim with ND conditioning
    - Loss: Reconstruction (MSE) + beta * KL divergence
"""

from __future__ import annotations

import logging
from typing import Optional

import torch
import torch.nn as nn
import torch.nn.functional as F

from ...config import ND_CATEGORIES

logger = logging.getLogger(__name__)


# ---------------------------------------------------------------------------
# ND category conditioning module
# ---------------------------------------------------------------------------


class _NDConditioner(nn.Module):
    """Produces an additive conditioning bias from multi-hot ND categories.

    Used by both encoder and decoder to make the latent space ND-aware.
    """

    def __init__(self, num_categories: int, output_dim: int) -> None:
        super().__init__()
        self.embedding = nn.Embedding(num_categories, output_dim)
        self.norm = nn.LayerNorm(output_dim)

    def forward(self, nd_categories: torch.Tensor) -> torch.Tensor:
        """Compute conditioning vector.

        Parameters
        ----------
        nd_categories:
            Multi-hot tensor ``(batch, num_categories)`` where 1.0
            indicates the tester has that ND category.

        Returns
        -------
        torch.Tensor
            Conditioning bias ``(batch, output_dim)``.
        """
        # Weighted sum of category embeddings.
        weights = nd_categories.float().unsqueeze(-1)  # (batch, num_cat, 1)
        all_emb = self.embedding.weight.unsqueeze(0)  # (1, num_cat, output_dim)
        conditioned = (all_emb * weights).sum(dim=1)  # (batch, output_dim)

        # Normalize by active count to stabilize magnitude.
        active = weights.sum(dim=1).clamp(min=1.0)  # (batch, 1)
        conditioned = conditioned / active

        return self.norm(conditioned)


# ---------------------------------------------------------------------------
# BehavioralVAE
# ---------------------------------------------------------------------------


class BehavioralVAE(nn.Module):
    """Variational Autoencoder for behavioral pattern distributions.

    Input:
        Behavioral feature vector of dimension ``input_dim`` (from session-
        level aggregation via ``compute_session_behavioral_features``).

    Latent:
        Per-ND-category conditioned latent space of dimension ``latent_dim``.

    Output:
        Reconstructed behavioral features.  During generation, sample from
        the learned prior conditioned on a target ND category.

    Parameters
    ----------
    input_dim:
        Dimension of the behavioral feature vector.
    latent_dim:
        Dimension of the latent space.
    hidden_dim:
        Hidden layer dimension in encoder and decoder.
    num_nd_categories:
        Number of ND categories for conditioning.
    dropout:
        Dropout probability in encoder/decoder MLPs.
    """

    def __init__(
        self,
        input_dim: int = 64,
        latent_dim: int = 16,
        hidden_dim: int = 128,
        num_nd_categories: int = 13,
        dropout: float = 0.1,
    ) -> None:
        super().__init__()
        self.input_dim = input_dim
        self.latent_dim = latent_dim
        self.hidden_dim = hidden_dim

        # ND conditioning for encoder and decoder
        self.encoder_conditioner = _NDConditioner(num_nd_categories, hidden_dim)
        self.decoder_conditioner = _NDConditioner(num_nd_categories, hidden_dim)

        # Encoder: input -> hidden -> (mu, log_var)
        self.encoder = nn.Sequential(
            nn.Linear(input_dim, hidden_dim),
            nn.GELU(),
            nn.LayerNorm(hidden_dim),
            nn.Dropout(dropout),
            nn.Linear(hidden_dim, hidden_dim),
            nn.GELU(),
            nn.LayerNorm(hidden_dim),
            nn.Dropout(dropout),
        )
        self.fc_mu = nn.Linear(hidden_dim, latent_dim)
        self.fc_log_var = nn.Linear(hidden_dim, latent_dim)

        # Decoder: latent -> hidden -> input
        self.decoder = nn.Sequential(
            nn.Linear(latent_dim, hidden_dim),
            nn.GELU(),
            nn.LayerNorm(hidden_dim),
            nn.Dropout(dropout),
            nn.Linear(hidden_dim, hidden_dim),
            nn.GELU(),
            nn.LayerNorm(hidden_dim),
            nn.Dropout(dropout),
            nn.Linear(hidden_dim, input_dim),
        )

    def encode(
        self,
        x: torch.Tensor,
        nd_categories: torch.Tensor,
    ) -> tuple[torch.Tensor, torch.Tensor]:
        """Encode input to latent distribution parameters.

        Parameters
        ----------
        x:
            Behavioral feature vector ``(batch, input_dim)``.
        nd_categories:
            Multi-hot ND categories ``(batch, num_nd_categories)``.

        Returns
        -------
        tuple[torch.Tensor, torch.Tensor]
            ``(mu, log_var)`` each of shape ``(batch, latent_dim)``.
        """
        h = self.encoder(x)

        # Add ND conditioning bias
        nd_bias = self.encoder_conditioner(nd_categories)
        h = h + nd_bias

        mu = self.fc_mu(h)
        log_var = self.fc_log_var(h)
        return mu, log_var

    def reparameterize(self, mu: torch.Tensor, log_var: torch.Tensor) -> torch.Tensor:
        """Reparameterization trick: z = mu + std * epsilon.

        During training, samples from the approximate posterior.
        During evaluation (model.eval()), returns the mean directly
        for deterministic output.

        Parameters
        ----------
        mu:
            Mean of the latent distribution ``(batch, latent_dim)``.
        log_var:
            Log variance of the latent distribution ``(batch, latent_dim)``.

        Returns
        -------
        torch.Tensor
            Sampled latent vector ``(batch, latent_dim)``.
        """
        if self.training:
            std = torch.exp(0.5 * log_var)
            eps = torch.randn_like(std)
            return mu + std * eps
        return mu

    def decode(
        self,
        z: torch.Tensor,
        nd_categories: torch.Tensor,
    ) -> torch.Tensor:
        """Decode from latent space to reconstructed behavioral features.

        Parameters
        ----------
        z:
            Latent vector ``(batch, latent_dim)``.
        nd_categories:
            Multi-hot ND categories ``(batch, num_nd_categories)``.

        Returns
        -------
        torch.Tensor
            Reconstructed features ``(batch, input_dim)``.
        """
        h = self.decoder[:-1](z)  # All layers except final linear

        # ND conditioning in the decoder
        nd_bias = self.decoder_conditioner(nd_categories)

        # The decoder sequential has 3 blocks of (Linear, GELU, LayerNorm, Dropout)
        # plus a final Linear.  We apply conditioning after the hidden layers.
        # Re-run through the full decoder for simplicity:
        h_raw = self.decoder[:4](z)     # First block: Linear + GELU + LN + Dropout
        h_raw = h_raw + nd_bias          # Apply conditioning
        h_raw = self.decoder[4:8](h_raw) # Second block: Linear + GELU + LN + Dropout
        h_raw = self.decoder[8](h_raw)   # Final Linear

        return h_raw

    def forward(
        self,
        x: torch.Tensor,
        nd_categories: torch.Tensor,
    ) -> tuple[torch.Tensor, torch.Tensor, torch.Tensor]:
        """Full forward pass: encode, sample, decode.

        Parameters
        ----------
        x:
            Behavioral feature vector ``(batch, input_dim)``.
        nd_categories:
            Multi-hot ND categories ``(batch, num_nd_categories)``.

        Returns
        -------
        tuple[torch.Tensor, torch.Tensor, torch.Tensor]
            ``(reconstructed_x, mu, log_var)``
        """
        mu, log_var = self.encode(x, nd_categories)
        z = self.reparameterize(mu, log_var)
        recon_x = self.decode(z, nd_categories)
        return recon_x, mu, log_var

    @torch.no_grad()
    def sample(
        self,
        nd_categories: torch.Tensor,
        n_samples: int = 1,
    ) -> torch.Tensor:
        """Sample new behavioral patterns for given ND categories.

        Draws from the standard normal prior and decodes through the
        ND-conditioned decoder.

        Parameters
        ----------
        nd_categories:
            Multi-hot ND categories ``(batch, num_nd_categories)``.
            If ``n_samples > 1``, the categories are repeated.
        n_samples:
            Number of samples to generate per input category set.

        Returns
        -------
        torch.Tensor
            Sampled behavioral features ``(batch * n_samples, input_dim)``.
        """
        self.eval()
        device = nd_categories.device
        batch_size = nd_categories.size(0)

        # Repeat categories for multiple samples.
        if n_samples > 1:
            nd_categories = nd_categories.repeat_interleave(n_samples, dim=0)

        # Sample from standard normal prior.
        z = torch.randn(batch_size * n_samples, self.latent_dim, device=device)

        # Decode.
        samples = self.decode(z, nd_categories)
        return samples

    @staticmethod
    def loss_function(
        recon_x: torch.Tensor,
        x: torch.Tensor,
        mu: torch.Tensor,
        log_var: torch.Tensor,
        beta: float = 1.0,
    ) -> dict[str, torch.Tensor]:
        """VAE loss = reconstruction + beta * KL divergence.

        Uses MSE for reconstruction (continuous behavioral features) and
        the analytic KL divergence for Gaussian latent variables.

        Parameters
        ----------
        recon_x:
            Reconstructed features ``(batch, input_dim)``.
        x:
            Original features ``(batch, input_dim)``.
        mu:
            Latent mean ``(batch, latent_dim)``.
        log_var:
            Latent log variance ``(batch, latent_dim)``.
        beta:
            Weight for the KL divergence term.  ``beta > 1`` encourages
            a more disentangled latent space (beta-VAE).

        Returns
        -------
        dict[str, torch.Tensor]
            Dictionary with keys ``"loss"``, ``"reconstruction_loss"``,
            and ``"kl_loss"`` (all scalar tensors).
        """
        # Reconstruction loss (MSE, averaged over batch and features).
        recon_loss = F.mse_loss(recon_x, x, reduction="mean")

        # KL divergence: -0.5 * sum(1 + log_var - mu^2 - exp(log_var))
        kl_loss = -0.5 * torch.mean(
            torch.sum(1 + log_var - mu.pow(2) - log_var.exp(), dim=-1)
        )

        total_loss = recon_loss + beta * kl_loss

        return {
            "loss": total_loss,
            "reconstruction_loss": recon_loss,
            "kl_loss": kl_loss,
        }
