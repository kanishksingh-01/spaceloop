import unittest
from datetime import datetime, timedelta

from app import create_app
from backend.app.api.v1.booking_receipt import compute_booking_breakdown
from models import Booking, Space, User, db


class TestBookingReceipt(unittest.TestCase):
    """Tests for GET /api/booking/<id>/receipt and canonical fallback pricing math."""

    def setUp(self):
        self.app = create_app()
        self.app.config["TESTING"] = True
        self.app.config["WTF_CSRF_ENABLED"] = False
        self.client = self.app.test_client()
        self._created_booking_ids = []
        self._created_space_ids = []
        self._created_user_ids = []

    def tearDown(self):
        with self.app.app_context():
            for bid in self._created_booking_ids:
                bk = Booking.query.get(bid)
                if bk:
                    db.session.delete(bk)
            for sid in self._created_space_ids:
                sp = Space.query.get(sid)
                if sp:
                    db.session.delete(sp)
            for uid in self._created_user_ids:
                usr = User.query.get(uid)
                if usr:
                    db.session.delete(usr)
            db.session.commit()

    def _create_user(self, email_prefix: str, role: str = "seeker", is_admin: bool = False) -> tuple[int, str]:
        stamp = f"{datetime.utcnow().timestamp():.6f}"
        email = f"{email_prefix}_{stamp}@spaceloop-test.in"
        with self.app.app_context():
            user = User(
                name=f"Test {email_prefix}",
                email=email,
                role=role,
                is_admin=is_admin,
                is_email_verified=True,
            )
            user.set_password("StrongPass123!")
            db.session.add(user)
            db.session.commit()
            self._created_user_ids.append(user.id)
            return user.id, email

    def _login(self, email: str, password: str = "StrongPass123!"):
        res = self.client.post("/api/v1/auth/login", json={"email": email, "password": password})
        self.assertEqual(res.status_code, 200, f"Login failed for {email}: {res.get_data(as_text=True)}")

    def _create_booking(
        self,
        owner_id: int,
        renter_id: int,
        status: str = "confirmed",
        escrow_status: str = "held",
        total_price: float = 310.0,
        purpose: str = "Focused work & <script> & \"demo\"",
        platform_fee_amount: float = 0.0,
        net_payout_amount: float = 0.0,
    ) -> int:
        with self.app.app_context():
            space = Space(
                title=f"Receipt Test Space {datetime.utcnow().timestamp()}",
                description="Quiet fiber workspace for receipt testing",
                category="Workspace",
                max_capacity=2,
                sqft=150,
                price_hourly=100.0,
                address="Baner Road, Pune",
                city="Pune",
                state="Maharashtra",
                latitude=18.5590,
                longitude=73.7868,
                owner_id=owner_id,
                is_active=True,
                is_verified=True,
            )
            db.session.add(space)
            db.session.flush()
            self._created_space_ids.append(space.id)

            start_dt = datetime.utcnow() + timedelta(days=1)
            end_dt = start_dt + timedelta(hours=2)
            booking = Booking(
                space_id=space.id,
                renter_id=renter_id,
                start_time=start_dt,
                end_time=end_dt,
                hours_booked=2.0,
                total_price=total_price,
                status=status,
                intended_purpose=purpose,
                session_state="checked_out" if status == "completed" else status,
                escrow_status=escrow_status,
                escrow_deposit_amount=100.0,
                platform_fee_amount=platform_fee_amount,
                net_payout_amount=net_payout_amount,
            )
            db.session.add(booking)
            db.session.commit()
            self._created_booking_ids.append(booking.id)
            return booking.id

    def test_unauthenticated_receipt_returns_401(self):
        res = self.client.get("/api/booking/1/receipt")
        self.assertEqual(res.status_code, 401)

    def test_nonexistent_booking_returns_404(self):
        _, email = self._create_user("missing")
        self._login(email)
        res = self.client.get("/api/booking/99999999/receipt")
        self.assertEqual(res.status_code, 404)

    def test_receipt_access_control_and_pdf_generation(self):
        host_id, host_email = self._create_user("host", role="host")
        renter_id, renter_email = self._create_user("renter", role="seeker")
        _, other_email = self._create_user("other", role="seeker")
        _, admin_email = self._create_user("admin", role="admin", is_admin=True)
        booking_id = self._create_booking(host_id, renter_id, status="completed", escrow_status="released")

        # Unrelated user blocked (IDOR prevention)
        self._login(other_email)
        forbidden = self.client.get(f"/api/booking/{booking_id}/receipt")
        self.assertEqual(forbidden.status_code, 403)
        self.client.post("/api/v1/auth/logout")

        # Renter, host, and admin can each download a valid PDF
        for email in (renter_email, host_email, admin_email):
            self._login(email)
            res = self.client.get(f"/api/booking/{booking_id}/receipt")
            self.assertEqual(res.status_code, 200)
            self.assertEqual(res.mimetype, "application/pdf")
            self.assertEqual(res.headers.get("Cache-Control"), "no-store")
            self.assertIn(f"SpaceLoop_Receipt_{booking_id}.pdf", res.headers.get("Content-Disposition", ""))
            self.assertTrue(res.data.startswith(b"%PDF-"))
            self.client.post("/api/v1/auth/logout")

    def test_cancelled_booking_receipt_and_canonical_math(self):
        host_id, _ = self._create_user("cancel_host", role="host")
        renter_id, renter_email = self._create_user("cancel_renter", role="seeker")
        booking_id = self._create_booking(host_id, renter_id, status="cancelled", escrow_status="refunded", total_price=310.0)

        with self.app.app_context():
            bk = Booking.query.get(booking_id)
            breakdown = compute_booking_breakdown(bk)
            self.assertEqual(breakdown["rental_subtotal"], 200.0)
            self.assertEqual(breakdown["platform_fee"], 10.0)
            self.assertEqual(breakdown["escrow_deposit"], 100.0)
            self.assertEqual(breakdown["refund_amount"], 300.0)
            self.assertEqual(breakdown["net_host_payout"], 0.0)

            serialized = bk.to_dict()
            self.assertEqual(serialized["net_payout_amount"], 200.0)
            self.assertEqual(serialized["platform_fee_amount"], 10.0)

        self._login(renter_email)
        res = self.client.get(f"/api/booking/{booking_id}/receipt")
        self.assertEqual(res.status_code, 200)
        self.assertTrue(res.data.startswith(b"%PDF-"))


if __name__ == "__main__":
    unittest.main()
