"""
SpaceLoop Local Vision Model Inference Loader
=============================================
Safely loads a trained `room_condition_model_v1.joblib` artifact (when present)
and scores Before/After room photo pairs using the canonical 107-feature extractor.

Returns `None` whenever no trained artifact exists on disk so callers seamlessly
fall back to Gemini multimodal inspection and deterministic CV thresholds.
"""
import logging
import os
from datetime import datetime
from typing import Any, Dict, Optional

import numpy as np

from backend.modules.vision.features import FEATURE_NAMES, extract_pair_features

logger = logging.getLogger("spaceloop.vision.inference")

CURRENT_DIR = os.path.dirname(os.path.abspath(__file__))
DEFAULT_MODEL_PATH = os.path.join(CURRENT_DIR, "artifacts", "room_condition_model_v1.joblib")

# In-memory cache keyed by absolute path -> (mtime, artifact_dict)
_MODEL_CACHE: Dict[str, tuple[float, Dict[str, Any]]] = {}

# Score baselines when mapping class predictions into the SpaceLoop escrow contract
_CLASS_META: Dict[str, Dict[str, Any]] = {
    "CLEAN": {
        "score": 96.0,
        "furniture_unchanged": True,
        "no_waste_detected": True,
        "damage_detected": False,
        "trash_detected": False,
        "cleared": True,
        "summary": "Local vision model verified CLEAN condition: premises preserved and ₹100 deposit cleared for instant release.",
    },
    "MINOR_CHANGE": {
        "score": 88.0,
        "furniture_unchanged": True,
        "no_waste_detected": True,
        "damage_detected": False,
        "trash_detected": False,
        "cleared": True,
        "summary": "Local vision model detected MINOR_CHANGE only (within acceptable bounds). ₹100 deposit cleared for release.",
    },
    "SIGNIFICANT_CHANGE": {
        "score": 68.0,
        "furniture_unchanged": False,
        "no_waste_detected": False,
        "damage_detected": False,
        "trash_detected": True,
        "cleared": False,
        "summary": "Local vision model flagged SIGNIFICANT_CHANGE (possible clutter, moved furniture, or appliances left on). Held for host review.",
    },
    "DAMAGE": {
        "score": 45.0,
        "furniture_unchanged": False,
        "no_waste_detected": False,
        "damage_detected": True,
        "trash_detected": True,
        "cleared": False,
        "summary": "Local vision model flagged potential DAMAGE between check-in and check-out photos. Security deposit retained for host review.",
    },
}


def load_room_condition_model(model_path: str = DEFAULT_MODEL_PATH) -> Optional[Dict[str, Any]]:
    """Loads and caches a trained joblib artifact; returns None if missing or invalid."""
    abs_path = os.path.abspath(model_path)
    if not os.path.isfile(abs_path):
        _MODEL_CACHE.pop(abs_path, None)
        return None

    try:
        mtime = os.path.getmtime(abs_path)
        cached = _MODEL_CACHE.get(abs_path)
        if cached and cached[0] == mtime:
            return cached[1]

        import joblib

        artifact = joblib.load(abs_path)
        if not isinstance(artifact, dict) or "model" not in artifact or "id_to_label" not in artifact:
            logger.warning("Vision artifact at %s is missing required keys ('model', 'id_to_label').", abs_path)
            return None

        _MODEL_CACHE[abs_path] = (mtime, artifact)
        return artifact
    except Exception as exc:
        logger.warning("Failed to load vision model artifact at %s: %s", abs_path, exc)
        return None


def predict_room_condition(
    before_image: Any,
    after_image: Any,
    model_path: str = DEFAULT_MODEL_PATH,
    now_iso: Optional[str] = None,
) -> Optional[Dict[str, Any]]:
    """
    Runs local ML inference on a Before/After image pair when a real artifact exists.
    Returns a SpaceLoop checkout inspection dict, or None if no artifact is available.
    """
    artifact = load_room_condition_model(model_path=model_path)
    if artifact is None:
        return None

    try:
        feats, vec = extract_pair_features(before_image, after_image)
        expected_features = artifact.get("feature_names") or FEATURE_NAMES
        if expected_features and len(vec) != len(expected_features):
            logger.warning(
                "Vision feature dimension mismatch: got %d, expected %d.",
                len(vec),
                len(expected_features),
            )
            return None

        pipeline = artifact["model"]
        id_to_label = artifact["id_to_label"]

        x = np.asarray(vec, dtype=np.float32).reshape(1, -1)
        pred_id = int(pipeline.predict(x)[0])
        predicted_class = str(id_to_label.get(pred_id, id_to_label.get(str(pred_id), "SIGNIFICANT_CHANGE")))

        confidence: Optional[float] = None
        if hasattr(pipeline, "predict_proba"):
            probs = pipeline.predict_proba(x)[0]
            confidence = round(float(np.max(probs)), 4)

        meta = _CLASS_META.get(predicted_class, _CLASS_META["SIGNIFICANT_CHANGE"])
        abs_delta_lum = float(feats.get("abs_delta_luminance", 0.0))
        delta_high_lum = float(feats.get("delta_high_lum_ratio", 0.0))
        fans_lights_cleared = bool(abs_delta_lum < 0.25 and delta_high_lum <= 0.08)

        is_cleared = bool(meta["cleared"] and fans_lights_cleared)
        if meta["cleared"] and not fans_lights_cleared:
            summary = (
                f"Local vision model classified pair as {predicted_class}, "
                f"but electrical/luminance delta suggests lights or appliances may remain active. Held for host review."
            )
        else:
            summary = meta["summary"]

        if confidence is not None:
            summary = f"{summary} (Confidence: {round(confidence * 100, 1)}%)"

        return {
            "condition_match_score": float(meta["score"]),
            "furniture_unchanged": bool(meta["furniture_unchanged"]),
            "no_waste_detected": bool(meta["no_waste_detected"]),
            "lights_off": fans_lights_cleared,
            "fan_off": fans_lights_cleared,
            "fans_lights_cleared": fans_lights_cleared,
            "trash_detected": bool(meta["trash_detected"]),
            "damage_detected": bool(meta["damage_detected"]),
            "escrow_decision": "RELEASE_FULL" if is_cleared else "REVIEW_REQUIRED",
            "escrow_status": "released" if is_cleared else "held",
            "status": "Released" if is_cleared else "Review required",
            "deposit_refund_amount": 100.0 if is_cleared else 0.0,
            "inspection_summary": summary,
            "inspected_at": now_iso or datetime.utcnow().isoformat(),
            "inspection_source": "local_vision_model",
            "predicted_class": predicted_class,
            "confidence": confidence,
            "model_version": str(artifact.get("version", "1.0.0")),
        }
    except Exception as exc:
        logger.warning("Local vision model inference failed; falling back to deterministic CV: %s", exc)
        return None
