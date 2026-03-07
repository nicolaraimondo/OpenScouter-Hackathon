"""Rule-based accessibility risk scorer using ND behavioural profiles.

This is the **Phase 1** model: no training data required.  It scores
every DOM element on a page for accessibility risk, personalised to
one or more neurodivergent categories, using research-backed heuristics
and WCAG 2.2 criteria.

Typical usage
-------------
>>> scorer = HeuristicScorer(nd_categories=["dyspraxia", "adhd"])
>>> results = scorer.score_page(element_profiles)
>>> for r in results[:5]:
...     print(r["selector"], r["overall_risk"], r["wcag_criteria"])
"""

from __future__ import annotations

from dataclasses import dataclass, field
from typing import Any

from ...config import ND_CATEGORIES, NEGATIVE_EMOTIONS
from ...data.schemas import ElementFeatureVector
from .nd_profiles import get_combined_profile, get_feature_importance_weights


# ---------------------------------------------------------------------------
# WCAG criterion references
# ---------------------------------------------------------------------------

_WCAG = {
    "name_role_value": "4.1.2 Name, Role, Value",
    "target_size": "2.5.5 Target Size (Enhanced)",
    "text_spacing": "1.4.12 Text Spacing",
    "consistent_navigation": "3.2.3 Consistent Navigation",
    "consistent_identification": "3.2.4 Consistent Identification",
    "info_relationships": "1.3.1 Info and Relationships",
    "keyboard": "2.1.1 Keyboard",
    "labels_instructions": "3.3.2 Labels or Instructions",
    "non_text_content": "1.1.1 Non-text Content",
    "seizures": "2.3.1 Three Flashes or Below Threshold",
    "error_identification": "3.3.1 Error Identification",
    "focus_visible": "2.4.7 Focus Visible",
    "link_purpose": "2.4.4 Link Purpose (In Context)",
    "headings_labels": "2.4.6 Headings and Labels",
}


# ---------------------------------------------------------------------------
# Internal thresholds
# ---------------------------------------------------------------------------

# Minimum risk to emit a finding (keeps output focused)
_MIN_RISK_THRESHOLD = 0.15

# Rage-click thresholds
_RAGE_CLICK_HIGH = 3
_RAGE_CLICK_MODERATE = 1

# Hover duration thresholds (ms)
_HOVER_LONG_MS = 3000
_HOVER_VERY_LONG_MS = 8000

# Scroll depth thresholds
_SCROLL_DEEP = 10
_SCROLL_MODERATE = 4

# Tab navigation thresholds
_TAB_MANY = 8
_TAB_MODERATE = 4

# Negative emotion threshold
_NEG_EMOTION_HIGH = 0.5
_NEG_EMOTION_MODERATE = 0.25

# Selector depth threshold (deeply nested = harder to reach)
_SELECTOR_DEPTH_DEEP = 8


# ---------------------------------------------------------------------------
# Scorer
# ---------------------------------------------------------------------------

class HeuristicScorer:
    """Phase 1 model: scores DOM elements for accessibility risk using
    ND behavioural rules.

    No training data needed -- uses research-backed heuristics mapped to
    WCAG 2.2 success criteria.

    Parameters
    ----------
    nd_categories:
        List of ND category strings for the target user.
    """

    def __init__(self, nd_categories: list[str]) -> None:
        self.nd_categories = nd_categories
        self.profile = get_combined_profile(nd_categories)

        # Build merged importance weights across all categories
        self._weights: dict[str, float] = {}
        for cat in nd_categories:
            for feat, w in get_feature_importance_weights(cat).items():
                self._weights[feat] = max(self._weights.get(feat, 0.0), w)

    # ------------------------------------------------------------------
    # Public API
    # ------------------------------------------------------------------

    def score_element(self, element: ElementFeatureVector) -> dict[str, Any]:
        """Score a single element's accessibility risk for this ND profile.

        Returns
        -------
        dict with keys:
            selector        -- CSS selector of the element
            tag             -- HTML tag
            text            -- truncated visible text
            overall_risk    -- float 0-1 (1 = highest risk)
            risk_factors    -- list[str] human-readable risk descriptions
            wcag_criteria   -- list[str] relevant WCAG success criteria
            recommendations -- list[str] actionable remediation advice
        """
        risk_factors: list[str] = []
        wcag_criteria: list[str] = []
        recommendations: list[str] = []
        risk_scores: list[float] = []

        # --- 1. Missing ARIA on interactive elements (WCAG 4.1.2) ---
        self._check_aria(element, risk_factors, wcag_criteria, recommendations, risk_scores)

        # --- 2. Small / hard-to-reach targets for motor impairments (WCAG 2.5.5) ---
        self._check_target_size(element, risk_factors, wcag_criteria, recommendations, risk_scores)

        # --- 3. Text-heavy elements for dyslexia (WCAG 1.4.12) ---
        self._check_text_load(element, risk_factors, wcag_criteria, recommendations, risk_scores)

        # --- 4. Pattern consistency for autism (WCAG 3.2.3, 3.2.4) ---
        self._check_consistency(element, risk_factors, wcag_criteria, recommendations, risk_scores)

        # --- 5. Rage clicks (frustration signal) ---
        self._check_rage_clicks(element, risk_factors, wcag_criteria, recommendations, risk_scores)

        # --- 6. Negative emotions ---
        self._check_emotions(element, risk_factors, wcag_criteria, recommendations, risk_scores)

        # --- 7. Long hover / dwell times (cognitive load) ---
        self._check_hover_duration(element, risk_factors, wcag_criteria, recommendations, risk_scores)

        # --- 8. Scroll depth (discoverability) ---
        self._check_scroll_depth(element, risk_factors, wcag_criteria, recommendations, risk_scores)

        # --- 9. Input without label (WCAG 1.3.1) ---
        self._check_label(element, risk_factors, wcag_criteria, recommendations, risk_scores)

        # --- 10. Tab navigation difficulty (WCAG 2.1.1) ---
        self._check_tab_navigation(element, risk_factors, wcag_criteria, recommendations, risk_scores)

        # --- 11. Sensory / seizure risks for epilepsy ---
        self._check_sensory_risk(element, risk_factors, wcag_criteria, recommendations, risk_scores)

        # --- 12. Speech confusion signals ---
        self._check_speech_confusion(element, risk_factors, wcag_criteria, recommendations, risk_scores)

        # Compute overall risk (weighted average, clamped 0-1)
        if risk_scores:
            overall = min(sum(risk_scores) / len(risk_scores) + 0.1 * len(risk_scores), 1.0)
        else:
            overall = 0.0

        # De-duplicate WCAG criteria while preserving order
        seen: set[str] = set()
        unique_wcag: list[str] = []
        for c in wcag_criteria:
            if c not in seen:
                seen.add(c)
                unique_wcag.append(c)

        return {
            "selector": element.selector,
            "tag": element.tag,
            "text": element.text,
            "overall_risk": round(overall, 3),
            "risk_factors": risk_factors,
            "wcag_criteria": unique_wcag,
            "recommendations": recommendations,
        }

    def score_page(self, elements: list[ElementFeatureVector]) -> list[dict[str, Any]]:
        """Score all elements on a page, sorted by risk descending."""
        scored = [self.score_element(el) for el in elements]
        scored.sort(key=lambda r: r["overall_risk"], reverse=True)
        return scored

    def generate_findings(self, elements: list[ElementFeatureVector]) -> list[dict[str, Any]]:
        """Generate human-readable accessibility findings.

        Filters out low-risk elements and returns only actionable
        findings above the minimum risk threshold.

        Returns
        -------
        list[dict]
            Each dict has keys: selector, tag, text, severity
            ("critical" | "major" | "minor" | "info"), overall_risk,
            risk_factors, wcag_criteria, recommendations.
        """
        scored = self.score_page(elements)
        findings: list[dict[str, Any]] = []

        for result in scored:
            risk = result["overall_risk"]
            if risk < _MIN_RISK_THRESHOLD:
                continue

            # Map risk to severity label
            if risk >= 0.75:
                severity = "critical"
            elif risk >= 0.50:
                severity = "major"
            elif risk >= 0.30:
                severity = "minor"
            else:
                severity = "info"

            findings.append({**result, "severity": severity})

        return findings

    # ------------------------------------------------------------------
    # Private check methods
    # ------------------------------------------------------------------

    def _w(self, feature: str) -> float:
        """Shorthand to get the ND-weighted importance of a feature."""
        return self._weights.get(feature, 0.3)

    def _check_aria(
        self,
        el: ElementFeatureVector,
        factors: list[str],
        wcag: list[str],
        recs: list[str],
        scores: list[float],
    ) -> None:
        """Check missing ARIA attributes on interactive elements."""
        if not el.is_interactive:
            return

        if not el.has_aria_label and not el.has_role:
            risk = 0.8 * self._w("has_aria_label")
            factors.append("Interactive element missing both aria-label and role")
            wcag.append(_WCAG["name_role_value"])
            recs.append(
                f"Add an aria-label or appropriate role to <{el.tag}> "
                f"(selector: {el.selector})"
            )
            scores.append(risk)
        elif not el.has_aria_label:
            risk = 0.5 * self._w("has_aria_label")
            factors.append("Interactive element missing aria-label")
            wcag.append(_WCAG["name_role_value"])
            recs.append(f"Add an aria-label to <{el.tag}>")
            scores.append(risk)
        elif not el.has_role:
            risk = 0.3 * self._w("has_aria_label")
            factors.append("Interactive element missing explicit role")
            wcag.append(_WCAG["name_role_value"])
            recs.append(f"Add an explicit role attribute to <{el.tag}>")
            scores.append(risk)

        # Alt-text check for images used as interactive controls
        if el.tag in ("img", "svg") and not el.has_alt_text:
            factors.append("Image/SVG missing alt text")
            wcag.append(_WCAG["non_text_content"])
            recs.append(f"Add meaningful alt text to <{el.tag}>")
            scores.append(0.7)

    def _check_target_size(
        self,
        el: ElementFeatureVector,
        factors: list[str],
        wcag: list[str],
        recs: list[str],
        scores: list[float],
    ) -> None:
        """Check for small/hard-to-reach targets (dyspraxia profile)."""
        profile = self.profile

        # If user has motor difficulties, rage clicks on interactive
        # elements strongly suggest the target is too small.
        click_acc = profile.get("click_accuracy_modifier", 1.0)
        small_frustration = profile.get("small_target_frustration", 0.0)

        if not el.is_interactive:
            return

        if el.rage_click_count >= _RAGE_CLICK_MODERATE and small_frustration > 0.3:
            risk = min(0.5 + small_frustration * 0.3 + (1.0 - click_acc) * 0.2, 1.0)
            factors.append(
                f"Rage clicks ({el.rage_click_count}) on interactive element "
                f"suggest target may be too small for motor-impaired users"
            )
            wcag.append(_WCAG["target_size"])
            recs.append(
                "Increase the clickable area to at least 44x44 CSS pixels "
                "(WCAG 2.5.5 Enhanced) or provide an alternative interaction path"
            )
            scores.append(risk)

        # Deep selector depth correlates with small nested targets
        if el.selector_depth >= _SELECTOR_DEPTH_DEEP and small_frustration > 0.3:
            risk = 0.3 * self._w("selector_depth")
            factors.append("Deeply nested element may be hard to target precisely")
            wcag.append(_WCAG["target_size"])
            recs.append("Reduce nesting or increase target size for deeply nested controls")
            scores.append(risk)

    def _check_text_load(
        self,
        el: ElementFeatureVector,
        factors: list[str],
        wcag: list[str],
        recs: list[str],
        scores: list[float],
    ) -> None:
        """Check text-heavy elements for dyslexia profile."""
        text_frustration = self.profile.get("text_heavy_frustration", 0.0)
        if text_frustration <= 0.0:
            return

        # Long hover on text-heavy elements suggests reading difficulty
        has_long_hover = el.hover_duration_max_ms >= _HOVER_LONG_MS
        has_negative_emotion = el.negative_emotion_pct >= _NEG_EMOTION_MODERATE
        has_text = len(el.text) > 20

        if has_text and has_long_hover and has_negative_emotion:
            risk = min(text_frustration * 0.8, 1.0)
            factors.append(
                "Extended hover with negative emotion on text content "
                "suggests reading difficulty"
            )
            wcag.append(_WCAG["text_spacing"])
            wcag.append(_WCAG["headings_labels"])
            recs.append(
                "Break long text into shorter paragraphs, increase line spacing, "
                "use clear headings, and ensure sufficient contrast"
            )
            scores.append(risk)
        elif has_text and has_long_hover:
            risk = text_frustration * 0.4
            factors.append("Extended hover on text content may indicate reading difficulty")
            wcag.append(_WCAG["text_spacing"])
            recs.append("Consider text spacing improvements and shorter paragraphs")
            scores.append(risk)

    def _check_consistency(
        self,
        el: ElementFeatureVector,
        factors: list[str],
        wcag: list[str],
        recs: list[str],
        scores: list[float],
    ) -> None:
        """Check pattern consistency for autism profile."""
        pattern_frustration = self.profile.get("pattern_break_frustration", 0.0)
        if pattern_frustration <= 0.0:
            return

        # Confusion speech near interactive elements suggests
        # inconsistent or unpredictable behaviour
        if el.is_interactive and el.confusion_keyword_count >= 2:
            risk = min(pattern_frustration * 0.7, 1.0)
            factors.append(
                "Verbal confusion near interactive element suggests "
                "unpredictable or inconsistent behaviour"
            )
            wcag.append(_WCAG["consistent_navigation"])
            wcag.append(_WCAG["consistent_identification"])
            recs.append(
                "Ensure this element behaves consistently across pages and matches "
                "user expectations.  Avoid ambiguous labels."
            )
            scores.append(risk)

        # High emotion variance may indicate sensory overload
        if el.emotion_variance > 5.0 and pattern_frustration > 0.5:
            risk = 0.4 * pattern_frustration
            factors.append("High emotional variance suggests sensory overload or distress")
            recs.append("Reduce visual complexity and animation near this element")
            scores.append(risk)

    def _check_rage_clicks(
        self,
        el: ElementFeatureVector,
        factors: list[str],
        wcag: list[str],
        recs: list[str],
        scores: list[float],
    ) -> None:
        """Check rage click frequency as a frustration signal."""
        if el.rage_click_count >= _RAGE_CLICK_HIGH:
            base_risk = 0.8
            risk = min(
                base_risk * self._w("rage_click_count")
                + 0.05 * el.rage_click_max_burst,
                1.0,
            )
            factors.append(
                f"High rage click count ({el.rage_click_count}, "
                f"max burst {el.rage_click_max_burst}) indicates significant frustration"
            )
            recs.append(
                "Investigate why users are repeatedly clicking this element.  "
                "Check for: non-responsive buttons, broken links, slow feedback, "
                "insufficient target size."
            )
            scores.append(risk)
        elif el.rage_click_count >= _RAGE_CLICK_MODERATE:
            risk = 0.4 * self._w("rage_click_count")
            factors.append(f"Moderate rage clicks ({el.rage_click_count})")
            recs.append("Check element responsiveness and visual feedback")
            scores.append(risk)

    def _check_emotions(
        self,
        el: ElementFeatureVector,
        factors: list[str],
        wcag: list[str],
        recs: list[str],
        scores: list[float],
    ) -> None:
        """Check negative emotion signals from facial data."""
        if el.negative_emotion_pct >= _NEG_EMOTION_HIGH:
            risk = min(el.negative_emotion_pct * self._w("negative_emotion_pct"), 1.0)
            dominant = el.dominant_emotion or "unknown"
            factors.append(
                f"High negative emotion ({el.negative_emotion_pct:.0%}, "
                f"dominant: {dominant}) correlated with this element"
            )
            recs.append(
                "This element causes measurable emotional distress.  "
                "Review content, layout, and interaction patterns."
            )
            scores.append(risk)
        elif el.negative_emotion_pct >= _NEG_EMOTION_MODERATE:
            risk = el.negative_emotion_pct * self._w("negative_emotion_pct") * 0.6
            factors.append(
                f"Moderate negative emotion ({el.negative_emotion_pct:.0%})"
            )
            recs.append("Monitor this element for recurring negative reactions")
            scores.append(risk)

    def _check_hover_duration(
        self,
        el: ElementFeatureVector,
        factors: list[str],
        wcag: list[str],
        recs: list[str],
        scores: list[float],
    ) -> None:
        """Check long hover / dwell times as cognitive load signals."""
        hover_mult = self.profile.get("hover_duration_multiplier", 1.0)
        adjusted_hover = el.hover_duration_max_ms / max(hover_mult, 0.1)

        if adjusted_hover >= _HOVER_VERY_LONG_MS:
            risk = 0.7 * self._w("hover_duration_max_ms")
            factors.append(
                f"Very long hover ({el.hover_duration_max_ms}ms) suggests "
                f"high cognitive load or confusion"
            )
            recs.append(
                "Simplify content or provide progressive disclosure to reduce "
                "cognitive load"
            )
            scores.append(risk)
        elif adjusted_hover >= _HOVER_LONG_MS:
            risk = 0.4 * self._w("hover_duration_max_ms")
            factors.append(
                f"Extended hover ({el.hover_duration_max_ms}ms) may indicate "
                f"cognitive difficulty"
            )
            recs.append("Consider clearer labelling or tooltip help for this element")
            scores.append(risk)

    def _check_scroll_depth(
        self,
        el: ElementFeatureVector,
        factors: list[str],
        wcag: list[str],
        recs: list[str],
        scores: list[float],
    ) -> None:
        """Check if element requires excessive scrolling to discover."""
        if el.scrolls_before_reaching >= _SCROLL_DEEP:
            risk = 0.6 * self._w("scrolls_before_reaching")
            factors.append(
                f"Element requires {el.scrolls_before_reaching} scrolls to reach, "
                f"indicating poor discoverability"
            )
            recs.append(
                "Move important content higher on the page or add in-page navigation"
            )
            scores.append(risk)
        elif el.scrolls_before_reaching >= _SCROLL_MODERATE:
            risk = 0.3 * self._w("scrolls_before_reaching")
            factors.append(
                f"Element requires {el.scrolls_before_reaching} scrolls to reach"
            )
            recs.append("Consider improving content hierarchy or adding anchor links")
            scores.append(risk)

    def _check_label(
        self,
        el: ElementFeatureVector,
        factors: list[str],
        wcag: list[str],
        recs: list[str],
        scores: list[float],
    ) -> None:
        """Check for inputs without associated labels."""
        if not el.input_focus_without_label:
            return

        risk = 0.75 * self._w("input_focus_without_label")
        factors.append("Form input has no associated label")
        wcag.append(_WCAG["info_relationships"])
        wcag.append(_WCAG["labels_instructions"])
        recs.append(
            f"Add a <label> element associated with this <{el.tag}> input "
            f"via for/id attributes, or use aria-labelledby"
        )
        scores.append(risk)

    def _check_tab_navigation(
        self,
        el: ElementFeatureVector,
        factors: list[str],
        wcag: list[str],
        recs: list[str],
        scores: list[float],
    ) -> None:
        """Check for keyboard navigation difficulty."""
        if el.tab_navigations_to_reach >= _TAB_MANY:
            risk = 0.7 * self._w("tab_navigations_to_reach")
            factors.append(
                f"Element requires {el.tab_navigations_to_reach} tab presses to reach"
            )
            wcag.append(_WCAG["keyboard"])
            wcag.append(_WCAG["focus_visible"])
            recs.append(
                "Reduce the number of focusable elements before this control, "
                "add skip-links, or use tabindex to improve tab order"
            )
            scores.append(risk)
        elif el.tab_navigations_to_reach >= _TAB_MODERATE:
            risk = 0.35 * self._w("tab_navigations_to_reach")
            factors.append(
                f"Element requires {el.tab_navigations_to_reach} tab presses"
            )
            wcag.append(_WCAG["keyboard"])
            recs.append("Consider improving keyboard navigation flow")
            scores.append(risk)

    def _check_sensory_risk(
        self,
        el: ElementFeatureVector,
        factors: list[str],
        wcag: list[str],
        recs: list[str],
        scores: list[float],
    ) -> None:
        """Check for sensory / seizure risk (epilepsy profile)."""
        flash_risk = self.profile.get("flashing_content_risk")
        if flash_risk != "critical":
            return

        # If an element with the epilepsy profile active triggers negative
        # emotion, flag as potential seizure risk.  (A proper flashing
        # detector would need pixel analysis which is out of scope here.)
        if el.negative_emotion_pct >= _NEG_EMOTION_HIGH:
            factors.append(
                "Element correlated with negative emotion in epilepsy-sensitive user; "
                "check for flashing or strobing content"
            )
            wcag.append(_WCAG["seizures"])
            recs.append(
                "Audit this element for flashing content (>3 Hz) or "
                "rapid colour changes. Provide a reduced-motion alternative."
            )
            scores.append(0.9)

    def _check_speech_confusion(
        self,
        el: ElementFeatureVector,
        factors: list[str],
        wcag: list[str],
        recs: list[str],
        scores: list[float],
    ) -> None:
        """Check speech-based confusion signals."""
        if el.confusion_keyword_count >= 3:
            risk = min(0.3 + 0.1 * el.confusion_keyword_count, 0.9)
            risk *= self._w("confusion_keyword_count")
            factors.append(
                f"Verbal confusion ({el.confusion_keyword_count} keywords) "
                f"near this element"
            )
            wcag.append(_WCAG["link_purpose"])
            wcag.append(_WCAG["headings_labels"])
            recs.append(
                "Users verbally expressed confusion.  Review element labelling, "
                "instructions, and visual hierarchy."
            )
            scores.append(risk)
        elif el.confusion_keyword_count >= 1:
            risk = 0.2 * self._w("confusion_keyword_count")
            factors.append("Some verbal confusion detected near this element")
            recs.append("Check element clarity and labelling")
            scores.append(risk)
