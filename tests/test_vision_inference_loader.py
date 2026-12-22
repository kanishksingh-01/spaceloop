import os
import tempfile
import unittest
from PIL import Image

from backend.modules.vision.inference import (
    load_room_condition_model,
    predict_room_condition,
)
from backend.modules.vision.train import (
    _generate_synthetic_sample_data,
    train_room_condition_model,
)


class TestVisionInferenceLoader(unittest.TestCase):
    def test_missing_artifact_returns_none_gracefully(self):
        with tempfile.TemporaryDirectory() as tmpdir:
            missing_path = os.path.join(tmpdir, "does_not_exist.joblib")
            self.assertIsNone(load_room_condition_model(model_path=missing_path))
            img = Image.new("RGB", (64, 64), color=(120, 120, 120))
            self.assertIsNone(predict_room_condition(img, img, model_path=missing_path))

    def test_trained_artifact_loads_and_predicts_contract(self):
        with tempfile.TemporaryDirectory() as tmpdir:
            ds_dir = os.path.join(tmpdir, "dataset")
            art_dir = os.path.join(tmpdir, "artifacts")
            model_name = "test_condition_model.joblib"

            _generate_synthetic_sample_data(ds_dir, pairs_per_class=4)
            train_room_condition_model(
                dataset_dir=ds_dir,
                artifact_dir=art_dir,
                model_filename=model_name,
                verbose=False,
            )

            model_path = os.path.join(art_dir, model_name)
            self.assertTrue(os.path.isfile(model_path))

            artifact = load_room_condition_model(model_path=model_path)
            self.assertIsNotNone(artifact)

            img_before = Image.new("RGB", (128, 128), color=(180, 180, 180))
            img_after = Image.new("RGB", (128, 128), color=(180, 180, 180))
            result = predict_room_condition(img_before, img_after, model_path=model_path)

            self.assertIsNotNone(result)
            self.assertEqual(result["inspection_source"], "local_vision_model")
            self.assertIn(result["predicted_class"], ("CLEAN", "MINOR_CHANGE", "SIGNIFICANT_CHANGE", "DAMAGE"))
            self.assertIn(result["escrow_decision"], ("RELEASE_FULL", "REVIEW_REQUIRED"))
            self.assertIn("condition_match_score", result)
            self.assertIn("fans_lights_cleared", result)
            self.assertIn("deposit_refund_amount", result)
            self.assertIsNotNone(result["confidence"])


if __name__ == "__main__":
    unittest.main()
