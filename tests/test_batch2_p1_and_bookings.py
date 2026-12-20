"""
Batch 2 — P1 Security & Booking/Escrow Correctness Regression Tests
"""
import io
import unittest
import uuid
from datetime import datetime, timedelta
from unittest.mock import patch
from PIL import Image

from app import create_app
from models import db, User, Space, Booking, EscrowTransaction, Notification
from backend.modules.auth.session import generate_session_token


class TestBatch2P1AndBookings(unittest.TestCase):

    def setUp(self):
        self.app = create_app()
        self.app.config["TESTING"] = True
        self.client = self.app.test_client()
        self._user_emails = []
        self._space_ids = []
        self._booking_ids = []

    def tearDown(self):
        with self.app.app_context():
            for bid in self._booking_ids:
                EscrowTransaction.query.filter_by(booking_id=bid).delete()
                b = Booking.query.get(bid)
                if b:
                    db.session.delete(b)
            for sid in self._space_ids:
                s = Space.query.get(sid)
                if s:
                    db.session.delete(s)
            for email in self._user_emails:
                u = User.query.filter_by(email=email).first()
                if u:
                    Notification.query.filter_by(user_id=u.id).delete()
                    db.session.delete(u)
            db.session.commit()

    def _create_user(self, role="seeker", is_admin=False, is_host_verified=False):
        email = f"b2_{role}_{uuid.uuid4().hex[:8]}@spaceloop.in"
        self._user_emails.append(email)
        with self.app.app_context():
            u = User(
                name=f"B2 {role.title()}",
                first_name="B2",
                last_name=role.title(),
                email=email,
                role=role,
                is_active=True,
                is_admin=is_admin,
                is_email_verified=True,
                is_host_verified=is_host_verified,
            )
            u.set_password("StrongPass123!")
            db.session.add(u)
            db.session.commit()
            return u.id, generate_session_token(u.id)

    def _create_space(self, owner_id, price_hourly=100.0):
        with self.app.app_context():
            s = Space(
                owner_id=owner_id,
                title=f"B2 Space {uuid.uuid4().hex[:6]}",
                description="Batch 2 test space description.",
                category="Studio",
                address="Test Road",
                city="Pune",
                sqft=200,
                max_capacity=4,
                price_hourly=price_hourly,
                is_active=True,
                room_qr_token=f"QR_{uuid.uuid4().hex[:10]}",
                latitude=18.52,
                longitude=73.85,
            )
            db.session.add(s)
            db.session.commit()
            self._space_ids.append(s.id)
            return s.id

    def test_cors_blocks_arbitrary_vercel_and_onrender_origins(self):
        for evil in ("https://attacker-phish.vercel.app", "https://evil-clone.onrender.com"):
            res = self.client.get("/api/health", headers={"Origin": evil})
            self.assertNotEqual(res.headers.get("Access-Control-Allow-Origin"), evil)
            self.assertNotEqual(res.headers.get("Access-Control-Allow-Credentials"), "true")

        for trusted in ("https://spaceloop.vercel.app", "http://localhost:5173"):
            res = self.client.get("/api/health", headers={"Origin": trusted})
            self.assertEqual(res.headers.get("Access-Control-Allow-Origin"), trusted)
            self.assertEqual(res.headers.get("Access-Control-Allow-Credentials"), "true")

    def test_toggle_ai_simulation_requires_admin_and_disabled_in_prod(self):
        _, user_tok = self._create_user(role="seeker", is_admin=False)
        _, admin_tok = self._create_user(role="both", is_admin=True)

        # Single canonical route rule
        rules = [r for r in self.app.url_map.iter_rules() if r.rule == "/api/dev/toggle-ai-simulation"]
        self.assertEqual(len(rules), 1)

        # Unauthenticated -> 401
        self.assertEqual(self.client.post("/api/dev/toggle-ai-simulation", headers={"Accept": "application/json"}).status_code, 401)
        # Non-admin -> 403
        self.assertEqual(self.client.post("/api/dev/toggle-ai-simulation", headers={"Authorization": f"Bearer {user_tok}"}).status_code, 403)
        # Admin in production -> 403
        with patch.dict("os.environ", {"FLASK_ENV": "production"}, clear=False):
            res_prod = self.client.post("/api/dev/toggle-ai-simulation", headers={"Authorization": f"Bearer {admin_tok}"})
            self.assertEqual(res_prod.status_code, 403)

    def test_seed_sample_space_does_not_elevate_seeker(self):
        uid, tok = self._create_user(role="seeker", is_admin=False, is_host_verified=False)
        res = self.client.post("/api/host/seed-sample-space", headers={"Authorization": f"Bearer {tok}"})
        self.assertEqual(res.status_code, 403)
        with self.app.app_context():
            u = User.query.get(uid)
            self.assertEqual(u.role, "seeker")
            self.assertFalse(u.is_host_verified)

    def test_printable_qr_requires_owner_or_admin(self):
        host_id, host_tok = self._create_user(role="owner", is_host_verified=True)
        _, other_tok = self._create_user(role="seeker")
        _, admin_tok = self._create_user(role="both", is_admin=True)
        space_id = self._create_space(host_id)

        # Unauthenticated -> redirect / 401
        res_unauth = self.client.get(f"/space/{space_id}/printable-qr", headers={"Accept": "application/json"})
        self.assertEqual(res_unauth.status_code, 401)
        # Non-owner -> 403
        res_other = self.client.get(f"/space/{space_id}/printable-qr", headers={"Authorization": f"Bearer {other_tok}"})
        self.assertEqual(res_other.status_code, 403)
        # Owner -> 200
        res_owner = self.client.get(f"/space/{space_id}/printable-qr", headers={"Authorization": f"Bearer {host_tok}"})
        self.assertEqual(res_owner.status_code, 200)
        # Admin -> 200
        res_admin = self.client.get(f"/space/{space_id}/printable-qr", headers={"Authorization": f"Bearer {admin_tok}"})
        self.assertEqual(res_admin.status_code, 200)

    def test_upload_inspection_photo_blocks_traversal_and_fake_images(self):
        host_id, _ = self._create_user(role="owner", is_host_verified=True)
        seeker_id, seeker_tok = self._create_user(role="seeker")
        space_id = self._create_space(host_id)
        with self.app.app_context():
            b = Booking(
                space_id=space_id, renter_id=seeker_id,
                start_time=datetime.utcnow(), end_time=datetime.utcnow() + timedelta(hours=2),
                hours_booked=2.0, total_price=310.0, escrow_deposit_amount=100.0,
                intended_purpose="Focus session",
                status="confirmed", session_state="confirmed",
            )
            db.session.add(b)
            db.session.commit()
            bid = b.id
            self._booking_ids.append(bid)

        hdrs = {"Authorization": f"Bearer {seeker_tok}"}

        # Path traversal attempt in photo type -> 400
        img_buf = io.BytesIO()
        Image.new("RGB", (8, 8), color=(100, 150, 200)).save(img_buf, format="PNG")
        valid_png = img_buf.getvalue()

        res_trav = self.client.post(
            f"/api/booking/{bid}/upload-inspection-photo",
            data={"type": "../../evil", "photo": (io.BytesIO(valid_png), "ok.png")},
            content_type="multipart/form-data",
            headers=hdrs,
        )
        self.assertEqual(res_trav.status_code, 400)

        # Fake non-image bytes with .jpg extension -> 400
        res_fake = self.client.post(
            f"/api/booking/{bid}/upload-inspection-photo",
            data={"type": "entry", "photo": (io.BytesIO(b"not an image"), "fake.jpg")},
            content_type="multipart/form-data",
            headers=hdrs,
        )
        self.assertEqual(res_fake.status_code, 400)

        # Valid PNG with allowed type -> 200
        res_ok = self.client.post(
            f"/api/booking/{bid}/upload-inspection-photo",
            data={"type": "entry", "photo": (io.BytesIO(valid_png), "entry.png")},
            content_type="multipart/form-data",
            headers=hdrs,
        )
        self.assertEqual(res_ok.status_code, 200)
        self.assertTrue(res_ok.get_json()["success"])

    def test_booking_create_flush_pin_and_checkout_payout_math(self):
        host_id, _ = self._create_user(role="owner", is_host_verified=True)
        _, seeker_tok = self._create_user(role="seeker")
        space_id = self._create_space(host_id, price_hourly=100.0)

        start = (datetime.utcnow() + timedelta(hours=2)).isoformat()
        res_create = self.client.post(
            "/api/bookings",
            json={"space_id": space_id, "start_time": start, "hours": 2, "attendees_count": 1},
            headers={"Authorization": f"Bearer {seeker_tok}"},
        )
        self.assertEqual(res_create.status_code, 201)
        bid = res_create.get_json()["booking_id"]
        self._booking_ids.append(bid)

        with self.app.app_context():
            bk = Booking.query.get(bid)
            # 2h * 100 = 200 subtotal + 10 (5% fee) + 100 deposit = 310
            self.assertEqual(bk.total_price, 310.0)
            self.assertEqual(bk.platform_fee_amount, 10.0)
            self.assertEqual(bk.net_payout_amount, 200.0)
            self.assertTrue(bk.arrival_pin.isdigit() and len(bk.arrival_pin) == 4)

            esc_tx = EscrowTransaction.query.filter_by(booking_id=bid, transaction_type="hold").first()
            self.assertIsNotNone(esc_tx)
            self.assertIn(f"#{bid}", esc_tx.details)

            notif = Notification.query.filter_by(user_id=host_id).order_by(Notification.id.desc()).first()
            self.assertIsNotNone(notif)
            self.assertEqual(notif.action_url, f"/host/bookings/{bid}")

            # Mark checked_in so checkout runs settlement math
            bk.session_state = "checked_in"
            bk.arrival_time = datetime.utcnow() - timedelta(hours=1)
            db.session.commit()

        # Perform checkout with clean simulated condition (mocking vision call only)
        clean_cv = {
            "condition_match_score": 96.0,
            "furniture_unchanged": True,
            "no_waste_detected": True,
            "lights_off": True,
            "fan_off": True,
            "fans_lights_cleared": True,
            "trash_detected": False,
            "damage_detected": False,
            "escrow_decision": "RELEASE_FULL",
            "inspection_summary": "Clean checkout.",
        }
        with patch("backend.app.api.v1.bookings.evaluate_room_condition_delta", return_value=clean_cv):
            res_co = self.client.post(
                f"/api/booking/{bid}/check-out",
                json={"exit_photo": "data:image/png;base64,iVBORw0KGgo="},
                headers={"Authorization": f"Bearer {seeker_tok}"},
            )
        self.assertEqual(res_co.status_code, 200)
        with self.app.app_context():
            bk = Booking.query.get(bid)
            # Exact math: subtotal=200.0, platform_fee=10.0, escrow_deposit=100.0 (NOT 5% of 310!)
            self.assertEqual(bk.platform_fee_amount, 10.0)
            self.assertEqual(bk.net_payout_amount, 200.0)
            self.assertEqual(round(bk.net_payout_amount + bk.platform_fee_amount + bk.escrow_deposit_amount, 2), bk.total_price)


if __name__ == "__main__":
    unittest.main()
