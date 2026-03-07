"""Deep learning models: Transformer, GNN, VAE (Phase 3).

Modules:
    - dom_encoder: Hierarchical Transformer encoder for DOM tree structure.
    - sequence_model: Interaction sequence Transformer for next-action prediction.
    - behavioral_vae: Variational Autoencoder for behavioral pattern distributions.
"""

from .dom_encoder import DOMEncoder, DOMTokenizer
from .sequence_model import InteractionSequenceModel, ActionTokenizer, NDProfileEncoder
from .behavioral_vae import BehavioralVAE

__all__ = [
    "DOMEncoder",
    "DOMTokenizer",
    "InteractionSequenceModel",
    "ActionTokenizer",
    "NDProfileEncoder",
    "BehavioralVAE",
]
