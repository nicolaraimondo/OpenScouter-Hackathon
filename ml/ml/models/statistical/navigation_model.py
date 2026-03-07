"""Navigation Markov chain model -- Phase 2.

Models element-to-element transition probabilities conditioned on ND
profile.  Trained primarily on browsing-mode data (organic navigation
patterns), with testing-mode data used for validation.

The model answers: "Given the user just interacted with element A and
has ND profile P, which elements are they most likely to interact with
next?"  Unexpected transitions (low probability) may indicate navigation
confusion, while missing expected transitions may indicate that key
elements are inaccessible.

Typical usage
-------------
>>> mc = NavigationMarkovChain()
>>> mc.load(Path("models/navigation_v1"))
>>> top_next = mc.predict_next("button#submit", ["adhd"], top_k=5)
>>> for selector, prob in top_next:
...     print(f"  {selector}: {prob:.3f}")
"""

from __future__ import annotations

import logging
from collections import defaultdict
from pathlib import Path
from typing import Any

import joblib
import numpy as np

from ...config import ND_CATEGORIES

logger = logging.getLogger(__name__)


# ---------------------------------------------------------------------------
# Smoothing constant for Laplace smoothing
# ---------------------------------------------------------------------------

_SMOOTHING_ALPHA = 1e-6


# ---------------------------------------------------------------------------
# Model class
# ---------------------------------------------------------------------------

class NavigationMarkovChain:
    """Phase 2: Markov chain for element-to-element transition probabilities.

    Maintains separate transition matrices per ND category so that
    navigation patterns can be compared across populations.  A
    ``"_baseline"`` matrix aggregates all sessions regardless of ND
    category and is used as a fallback for unseen categories.

    Internal representation
    -----------------------
    *  ``state_index``:  ``{element_selector: int}`` mapping selectors to
       matrix row/column indices.
    *  ``transition_counts``:  ``{category: np.ndarray}`` raw count
       matrices of shape ``(n_states, n_states)``.
    *  ``transition_matrices``:  ``{category: np.ndarray}`` row-normalised
       probability matrices (computed from counts after fitting).
    """

    def __init__(self) -> None:
        self.transition_matrices: dict[str, np.ndarray] = {}
        self.transition_counts: dict[str, np.ndarray] = {}
        self.state_index: dict[str, int] = {}
        self._index_to_state: dict[int, str] = {}
        self._is_fitted: bool = False

    # ------------------------------------------------------------------
    # Fitting
    # ------------------------------------------------------------------

    def fit(
        self,
        sessions: list[list[str]],
        nd_categories_per_session: list[list[str]],
    ) -> dict[str, Any]:
        """Build transition matrices from session action sequences.

        Parameters
        ----------
        sessions:
            List of sessions, where each session is an ordered list of
            element selectors representing the user's navigation path.
            Example: ``[["#nav-home", "button#search", "#results"], ...]``
        nd_categories_per_session:
            ND categories for the user in each session.  Used to build
            per-category transition matrices.

        Returns
        -------
        dict
            Fit summary: n_sessions, n_states, n_transitions, per-category
            transition counts.
        """
        logger.info("Fitting NavigationMarkovChain on %d sessions", len(sessions))

        # --- Pass 1: build the state vocabulary ---
        all_selectors: set[str] = set()
        for session in sessions:
            all_selectors.update(session)

        self.state_index = {sel: idx for idx, sel in enumerate(sorted(all_selectors))}
        self._index_to_state = {idx: sel for sel, idx in self.state_index.items()}
        n_states = len(self.state_index)

        logger.info("State vocabulary: %d unique element selectors", n_states)

        # --- Pass 2: accumulate transition counts ---
        # Categories to track: each known ND category + "_baseline"
        categories_to_track = set(ND_CATEGORIES) | {"_baseline"}
        self.transition_counts = {
            cat: np.zeros((n_states, n_states), dtype=np.float64)
            for cat in categories_to_track
        }

        total_transitions = 0
        category_transition_counts: dict[str, int] = defaultdict(int)

        for session, nd_cats in zip(sessions, nd_categories_per_session):
            if len(session) < 2:
                continue

            # Convert selectors to indices
            indices: list[int] = []
            for sel in session:
                if sel in self.state_index:
                    indices.append(self.state_index[sel])

            # Record transitions
            for i in range(len(indices) - 1):
                from_idx = indices[i]
                to_idx = indices[i + 1]

                # Baseline always gets the transition
                self.transition_counts["_baseline"][from_idx, to_idx] += 1
                total_transitions += 1
                category_transition_counts["_baseline"] += 1

                # Per-category matrices
                for cat in nd_cats:
                    if cat in self.transition_counts:
                        self.transition_counts[cat][from_idx, to_idx] += 1
                        category_transition_counts[cat] += 1

        # --- Pass 3: normalise to probabilities ---
        self.transition_matrices = {}
        for cat, counts in self.transition_counts.items():
            # Only build a matrix if we have data for this category
            if counts.sum() == 0:
                continue

            # Laplace smoothing + row normalisation
            smoothed = counts + _SMOOTHING_ALPHA
            row_sums = smoothed.sum(axis=1, keepdims=True)
            # Avoid division by zero for states with no outgoing transitions
            row_sums = np.where(row_sums == 0, 1.0, row_sums)
            self.transition_matrices[cat] = smoothed / row_sums

        self._is_fitted = True

        metrics: dict[str, Any] = {
            "n_sessions": len(sessions),
            "n_states": n_states,
            "n_transitions": total_transitions,
            "categories_with_data": list(self.transition_matrices.keys()),
            "transitions_per_category": dict(category_transition_counts),
        }
        logger.info("NavigationMarkovChain fit complete: %s", metrics)
        return metrics

    # ------------------------------------------------------------------
    # Prediction
    # ------------------------------------------------------------------

    def predict_next(
        self,
        current_element: str,
        nd_categories: list[str],
        top_k: int = 5,
    ) -> list[tuple[str, float]]:
        """Predict the most likely next elements to interact with.

        Parameters
        ----------
        current_element:
            CSS selector of the element the user just interacted with.
        nd_categories:
            ND categories for the current user.
        top_k:
            Number of top predictions to return.

        Returns
        -------
        list[tuple[str, float]]
            ``(selector, probability)`` pairs sorted by probability
            descending.  Returns an empty list if the element is not in
            the state vocabulary.
        """
        self._check_fitted()

        if current_element not in self.state_index:
            logger.warning(
                "Element %r not in state vocabulary; returning empty predictions",
                current_element,
            )
            return []

        from_idx = self.state_index[current_element]
        probs = self._get_blended_row(from_idx, nd_categories)

        # Get top-k indices
        top_indices = np.argsort(probs)[::-1][:top_k]

        results: list[tuple[str, float]] = []
        for idx in top_indices:
            selector = self._index_to_state.get(idx, f"unknown_{idx}")
            prob = float(probs[idx])
            if prob > 0:
                results.append((selector, prob))

        return results

    def get_transition_probability(
        self,
        from_element: str,
        to_element: str,
        nd_categories: list[str],
    ) -> float:
        """Get the transition probability between two specific elements.

        Returns
        -------
        float
            Transition probability (0.0 if either element is unknown).
        """
        self._check_fitted()

        if from_element not in self.state_index or to_element not in self.state_index:
            return 0.0

        from_idx = self.state_index[from_element]
        to_idx = self.state_index[to_element]
        probs = self._get_blended_row(from_idx, nd_categories)
        return float(probs[to_idx])

    def get_surprise_score(
        self,
        from_element: str,
        to_element: str,
        nd_categories: list[str],
    ) -> float:
        """Compute the surprise (negative log probability) of a transition.

        Higher surprise means the transition is less expected, which may
        indicate navigation confusion or accessibility barriers.

        Returns
        -------
        float
            Surprise score (>= 0). Returns ``float('inf')`` if the
            transition probability is zero.
        """
        prob = self.get_transition_probability(from_element, to_element, nd_categories)
        if prob <= 0:
            return float("inf")
        return float(-np.log(prob))

    def get_session_perplexity(
        self,
        session: list[str],
        nd_categories: list[str],
    ) -> float:
        """Compute the perplexity of an entire navigation session.

        Perplexity measures how "surprised" the model is by the observed
        navigation sequence.  Higher perplexity means the session
        deviates more from typical patterns, which may indicate
        navigation difficulties.

        Returns
        -------
        float
            Perplexity (>= 1).  Returns ``float('inf')`` if any
            transition has zero probability.
        """
        self._check_fitted()

        if len(session) < 2:
            return 1.0

        log_prob_sum = 0.0
        n_transitions = 0

        for i in range(len(session) - 1):
            prob = self.get_transition_probability(session[i], session[i + 1], nd_categories)
            if prob <= 0:
                return float("inf")
            log_prob_sum += np.log(prob)
            n_transitions += 1

        if n_transitions == 0:
            return 1.0

        avg_log_prob = log_prob_sum / n_transitions
        return float(np.exp(-avg_log_prob))

    # ------------------------------------------------------------------
    # Analysis utilities
    # ------------------------------------------------------------------

    def get_stationary_distribution(
        self,
        nd_categories: list[str],
        max_iterations: int = 1000,
        tolerance: float = 1e-8,
    ) -> dict[str, float]:
        """Compute the stationary distribution of the Markov chain.

        The stationary distribution gives the long-run probability of
        being at each element, which indicates which elements naturally
        attract the most attention from users with the given ND profile.

        Returns
        -------
        dict[str, float]
            Mapping from element selector to stationary probability,
            sorted by probability descending.
        """
        self._check_fitted()

        matrix = self._get_blended_matrix(nd_categories)
        n = matrix.shape[0]

        # Power iteration
        pi = np.ones(n) / n
        for _ in range(max_iterations):
            pi_new = pi @ matrix
            # Normalise to handle numerical drift
            pi_new = pi_new / pi_new.sum()
            if np.abs(pi_new - pi).max() < tolerance:
                break
            pi = pi_new

        result = {
            self._index_to_state[i]: float(pi[i])
            for i in range(n)
        }
        return dict(sorted(result.items(), key=lambda kv: kv[1], reverse=True))

    def compare_nd_categories(
        self,
        cat_a: str,
        cat_b: str,
    ) -> dict[str, float]:
        """Compare transition patterns between two ND categories.

        Returns the KL divergence of each state's transition distribution
        from ``cat_a`` relative to ``cat_b``.  High divergence states are
        where the two populations navigate most differently.

        Returns
        -------
        dict[str, float]
            ``{selector: kl_divergence}`` sorted by divergence descending.
        """
        self._check_fitted()

        mat_a = self.transition_matrices.get(cat_a)
        mat_b = self.transition_matrices.get(cat_b)

        if mat_a is None or mat_b is None:
            available = list(self.transition_matrices.keys())
            logger.warning(
                "One or both categories (%s, %s) have no transition data.  "
                "Available: %s",
                cat_a,
                cat_b,
                available,
            )
            return {}

        n = mat_a.shape[0]
        divergences: dict[str, float] = {}

        for i in range(n):
            p = mat_a[i]
            q = mat_b[i]
            # KL divergence with epsilon to avoid log(0)
            eps = 1e-12
            kl = float(np.sum(p * np.log((p + eps) / (q + eps))))
            selector = self._index_to_state.get(i, f"unknown_{i}")
            divergences[selector] = max(kl, 0.0)

        return dict(sorted(divergences.items(), key=lambda kv: kv[1], reverse=True))

    # ------------------------------------------------------------------
    # Internal helpers
    # ------------------------------------------------------------------

    def _check_fitted(self) -> None:
        if not self._is_fitted:
            raise RuntimeError(
                "Model not fitted.  Call fit() or load() first."
            )

    def _get_blended_row(
        self,
        from_idx: int,
        nd_categories: list[str],
    ) -> np.ndarray:
        """Get a blended transition probability row for given ND categories.

        Blending strategy: average the transition rows across all
        applicable category matrices, falling back to the baseline.
        """
        rows: list[np.ndarray] = []

        for cat in nd_categories:
            if cat in self.transition_matrices:
                rows.append(self.transition_matrices[cat][from_idx])

        # Always include baseline as a component
        if "_baseline" in self.transition_matrices:
            rows.append(self.transition_matrices["_baseline"][from_idx])

        if not rows:
            # No data at all; return uniform
            n = len(self.state_index)
            return np.ones(n) / n

        blended = np.mean(rows, axis=0)
        # Re-normalise
        total = blended.sum()
        if total > 0:
            blended /= total
        return blended

    def _get_blended_matrix(self, nd_categories: list[str]) -> np.ndarray:
        """Get a full blended transition matrix for given ND categories."""
        matrices: list[np.ndarray] = []

        for cat in nd_categories:
            if cat in self.transition_matrices:
                matrices.append(self.transition_matrices[cat])

        if "_baseline" in self.transition_matrices:
            matrices.append(self.transition_matrices["_baseline"])

        if not matrices:
            n = len(self.state_index)
            return np.ones((n, n)) / n

        blended = np.mean(matrices, axis=0)
        # Row-normalise
        row_sums = blended.sum(axis=1, keepdims=True)
        row_sums = np.where(row_sums == 0, 1.0, row_sums)
        return blended / row_sums

    # ------------------------------------------------------------------
    # Serialisation
    # ------------------------------------------------------------------

    def save(self, path: Path) -> None:
        """Save the fitted model to a directory."""
        path = Path(path)
        path.mkdir(parents=True, exist_ok=True)

        joblib.dump(self.transition_matrices, path / "transition_matrices.joblib")
        joblib.dump(self.transition_counts, path / "transition_counts.joblib")
        joblib.dump(self.state_index, path / "state_index.joblib")
        logger.info("NavigationMarkovChain saved to %s", path)

    def load(self, path: Path) -> None:
        """Load a fitted model from a directory."""
        path = Path(path)

        self.transition_matrices = joblib.load(path / "transition_matrices.joblib")
        self.transition_counts = joblib.load(path / "transition_counts.joblib")
        self.state_index = joblib.load(path / "state_index.joblib")
        self._index_to_state = {idx: sel for sel, idx in self.state_index.items()}
        self._is_fitted = True
        logger.info("NavigationMarkovChain loaded from %s", path)
