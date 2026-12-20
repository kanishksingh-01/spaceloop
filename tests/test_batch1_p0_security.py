"""
Batch 1 — Critical P0 Security Remediation Regression Tests
Covers:
1. POST /api/v1/auth/instant-verify (token enforcement, expiry, mismatch, reuse, prod disabled)
2. POST /api/v1/auth/student-sso (existing account password check, generic 401, new student, invalid assertion)
3. /fraud/* Flask blueprint (401 unauth, 403 non-admin, admin allowed, public /fraud/health)
4. POST /api/v1/auth/test-email (401 unauth, 403 non-admin, admin allowed, invalid recipient)
"""
import unittest
import uuid
from datetime import datetime, timedelta
from unittest.mock import patch

from app import create_app
from config import Config
from models import db, User, EmailVerificationToken, FraudEventRecord, FraudAlertRecord
from backend.modules.auth.service import AuthService
from backend.modules.auth.session import generate_session_token
from backend.modules.email import EmailService, DevelopmentEmailAdapter


class TestBatch1P0Security(unittest.TestCase):

    def setUp(self):
        self.app = create_app()
        self.app.config["TESTING"] = True
        self.client = self.app.test_client()
        self._created_emails = []
        self._created_event_ids = []

    def tearDown(self):
        with self.app.app_context():
            for email in self._created_emails:
                u = User.query.filter_by(email=email).first()
                if u:
                    EmailVerificationToken.query.filter_by(user_id=u.id).delete()
                    db.session.delete(u)
            for eid in self._created_event_ids:
                FraudAlertRecord.query.filter_by(event_id=eid).delete()
                FraudEventRecord.query.filter_by(event_id=eid).delete()
            db.session.commit()

    def _create_user(self, email: str, password: str = "StrongPass123!", role: str = "seeker",
                     is_admin: bool = False, is_email_verified: bool = True) -> tuple[int, str]:
        self._created_emails.append(email.lower())
        with self.app.app_context():
            existing = User.query.filter_by(email=email.lower()).first()
            if existing:
                db.session.delete(existing)
                db.session.commit()
            u = User(
                name="Batch1 Test User",
                first_name="Batch1",
                last_name="User",
                email=email.lower(),
                role=role,
                is_active=True,
                is_admin=is_admin,
                is_email_verified=is_email_verified,
            )
            u.set_password(password)
            db.session.add(u)
            db.session.commit()
            return u.id, generate_session_token(u.id)

    # =========================================================================
    # 1. POST /api/v1/auth/instant-verify
    # =========================================================================
    def test_instant_verify_missing_token_rejected(self):
        email = f"b1_iv_missing_{uuid.uuid4().hex[:8]}@spaceloop.in"
        uid, _ = self._create_user(email, is_email_verified=False)

        res = self.client.post("/api/v1/auth/instant-verify", json={"email": email})
        self.assertEqual(res.status_code, 400)
        self.assertFalse(res.get_json()["success"])
        with self.app.app_context():
            self.assertFalse(User.query.get(uid).is_email_verified)

    def test_instant_verify_invalid_token_rejected(self):
        email = f"b1_iv_invalid_{uuid.uuid4().hex[:8]}@spaceloop.in"
        uid, _ = self._create_user(email, is_email_verified=False)

        res = self.client.post("/api/v1/auth/instant-verify", json={
            "email": email,
            "token": "completely_invalid_token_123456"
        })
        self.assertEqual(res.status_code, 400)
        self.assertFalse(res.get_json()["success"])
        with self.app.app_context():
            self.assertFalse(User.query.get(uid).is_email_verified)

    def test_instant_verify_expired_token_rejected(self):
        email = f"b1_iv_expired_{uuid.uuid4().hex[:8]}@spaceloop.in"
        uid, _ = self._create_user(email, is_email_verified=False)
        with self.app.app_context():
            raw_token, token_hash = AuthService.create_email_verification_token(uid)
            row = EmailVerificationToken.query.filter_by(token_hash=token_hash).first()
            row.expires_at = datetime.utcnow() - timedelta(minutes=5)
            db.session.commit()

        res = self.client.post("/api/v1/auth/instant-verify", json={"email": email, "token": raw_token})
        self.assertEqual(res.status_code, 400)
        self.assertFalse(res.get_json()["success"])
        with self.app.app_context():
            self.assertFalse(User.query.get(uid).is_email_verified)

    def test_instant_verify_mismatched_email_rejected_without_consuming_token(self):
        email_a = f"b1_iv_a_{uuid.uuid4().hex[:8]}@spaceloop.in"
        email_b = f"b1_iv_b_{uuid.uuid4().hex[:8]}@spaceloop.in"
        uid_a, _ = self._create_user(email_a, is_email_verified=False)
        uid_b, _ = self._create_user(email_b, is_email_verified=False)
        with self.app.app_context():
            raw_token_a, token_hash_a = AuthService.create_email_verification_token(uid_a)

        res = self.client.post("/api/v1/auth/instant-verify", json={"email": email_b, "token": raw_token_a})
        self.assertEqual(res.status_code, 403)
        self.assertFalse(res.get_json()["success"])
        with self.app.app_context():
            self.assertFalse(User.query.get(uid_a).is_email_verified)
            self.assertFalse(User.query.get(uid_b).is_email_verified)
            self.assertFalse(EmailVerificationToken.query.filter_by(token_hash=token_hash_a).first().used)

    def test_instant_verify_valid_then_reused_token_rejected(self):
        email = f"b1_iv_reuse_{uuid.uuid4().hex[:8]}@spaceloop.in"
        uid, _ = self._create_user(email, is_email_verified=False)
        with self.app.app_context():
            raw_token, _ = AuthService.create_email_verification_token(uid)

        with patch.dict("os.environ", {"FLASK_ENV": "development", "ENV": "development", "RENDER": "", "VERCEL": ""}, clear=False):
            res_ok = self.client.post("/api/v1/auth/instant-verify", json={"email": email, "token": raw_token})
            self.assertEqual(res_ok.status_code, 200)
            self.assertTrue(res_ok.get_json()["success"])
            self.assertTrue(res_ok.get_json().get("session_token"))

            res_reuse = self.client.post("/api/v1/auth/instant-verify", json={"email": email, "token": raw_token})
            self.assertEqual(res_reuse.status_code, 400)
            self.assertFalse(res_reuse.get_json()["success"])

    def test_instant_verify_disabled_in_production(self):
        email = f"b1_iv_prod_{uuid.uuid4().hex[:8]}@spaceloop.in"
        uid, _ = self._create_user(email, is_email_verified=False)
        with self.app.app_context():
            raw_token, _ = AuthService.create_email_verification_token(uid)

        with patch.dict("os.environ", {"FLASK_ENV": "production"}, clear=False):
            res = self.client.post("/api/v1/auth/instant-verify", json={"email": email, "token": raw_token})
            self.assertEqual(res.status_code, 403)
            self.assertFalse(res.get_json()["success"])
        with self.app.app_context():
            self.assertFalse(User.query.get(uid).is_email_verified)

    # =========================================================================
    # 2. POST /api/v1/auth/student-sso
    # =========================================================================
    def test_student_sso_existing_account_without_and_wrong_password(self):
        email = f"b1_sso_exist_{uuid.uuid4().hex[:8]}@iitd.ac.in"
        self._create_user(email, password="RealStudentPassword123!")

        res_missing = self.client.post("/api/v1/auth/student-sso", json={
            "college_email": email, "name": "Attacker", "college_name": "IIT Delhi", "student_id": "2024CS01"
        })
        self.assertEqual(res_missing.status_code, 401)

        res_wrong = self.client.post("/api/v1/auth/student-sso", json={
            "college_email": email, "name": "Attacker", "college_name": "IIT Delhi",
            "student_id": "2024CS01", "password": "WrongPassword!"
        })
        self.assertEqual(res_wrong.status_code, 401)
        # Consistent generic error message (prevents account enumeration / state leakage)
        self.assertEqual(res_missing.get_json()["error"], res_wrong.get_json()["error"])

    def test_student_sso_existing_account_with_correct_password(self):
        email = f"b1_sso_ok_{uuid.uuid4().hex[:8]}@iitd.ac.in"
        self._create_user(email, password="RealStudentPassword123!")

        res = self.client.post("/api/v1/auth/student-sso", json={
            "college_email": email, "name": "Legit Student", "college_name": "IIT Delhi",
            "student_id": "2024CS01", "password": "RealStudentPassword123!"
        })
        self.assertEqual(res.status_code, 200)
        self.assertTrue(res.get_json()["success"])
        self.assertTrue(res.get_json().get("session_token"))

    def test_student_sso_new_student_registration(self):
        email = f"b1_sso_new_{uuid.uuid4().hex[:8]}@bits-pilani.ac.in"
        self._created_emails.append(email)

        res = self.client.post("/api/v1/auth/student-sso", json={
            "college_email": email, "name": "New Student", "college_name": "BITS Pilani", "student_id": "2026A7PS"
        })
        self.assertEqual(res.status_code, 200)
        data = res.get_json()
        self.assertTrue(data["success"])
        self.assertTrue(data.get("session_token"))
        self.assertEqual(data["user"]["email"], email)

    def test_student_sso_invalid_assertion_rejected(self):
        email = f"b1_sso_assert_{uuid.uuid4().hex[:8]}@iitb.ac.in"
        self._created_emails.append(email)

        res = self.client.post("/api/v1/auth/student-sso", json={
            "college_email": email, "name": "Forged SSO", "college_name": "IIT Bombay",
            "student_id": "2024EE01", "sso_assertion": "forged.jwt.assertion"
        })
        self.assertEqual(res.status_code, 401)
        self.assertFalse(res.get_json()["success"])

    # =========================================================================
    # 3. /fraud/* Flask Blueprint RBAC
    # =========================================================================
    def test_fraud_health_is_public(self):
        res = self.client.get("/fraud/health")
        self.assertEqual(res.status_code, 200)
        self.assertEqual(res.get_json()["status"], "healthy")

    def test_fraud_endpoints_require_auth_and_admin(self):
        user_id, user_token = self._create_user(f"b1_user_{uuid.uuid4().hex[:8]}@spaceloop.in", is_admin=False)
        _, admin_token = self._create_user(f"b1_admin_{uuid.uuid4().hex[:8]}@spaceloop.in", is_admin=True)

        event_payload = {
            "event_type": "account_created",
            "user_id": user_id,
            "email": "check@iitd.ac.in",
            "ip_address": "127.0.0.1"
        }
        score_payload = {"event_type": "booking_created", "user_id": user_id, "amount": 250.0}

        # Unauthenticated -> 401 JSON
        self.assertEqual(self.client.post("/fraud/events", json=event_payload).status_code, 401)
        self.assertEqual(self.client.post("/fraud/score", json=score_payload).status_code, 401)
        self.assertEqual(self.client.get("/fraud/alerts").status_code, 401)
        self.assertEqual(self.client.get("/fraud/alerts/nonexistent-id").status_code, 401)

        # Authenticated normal user -> 403 JSON
        user_hdrs = {"Authorization": f"Bearer {user_token}"}
        self.assertEqual(self.client.post("/fraud/events", json=event_payload, headers=user_hdrs).status_code, 403)
        self.assertEqual(self.client.post("/fraud/score", json=score_payload, headers=user_hdrs).status_code, 403)
        self.assertEqual(self.client.get("/fraud/alerts", headers=user_hdrs).status_code, 403)
        self.assertEqual(self.client.get("/fraud/alerts/nonexistent-id", headers=user_hdrs).status_code, 403)

        # Administrator -> authorized
        admin_hdrs = {"Authorization": f"Bearer {admin_token}"}
        res_ev = self.client.post("/fraud/events", json=event_payload, headers=admin_hdrs)
        self.assertEqual(res_ev.status_code, 201)
        ev_id = res_ev.get_json().get("event_id")
        if ev_id:
            self._created_event_ids.append(ev_id)

        self.assertEqual(self.client.post("/fraud/score", json=score_payload, headers=admin_hdrs).status_code, 200)
        self.assertEqual(self.client.get("/fraud/alerts", headers=admin_hdrs).status_code, 200)
        self.assertEqual(self.client.get("/fraud/alerts/nonexistent-id", headers=admin_hdrs).status_code, 404)

    # =========================================================================
    # 4. POST /api/v1/auth/test-email
    # =========================================================================
    def test_test_email_rbac_and_validation(self):
        _, user_token = self._create_user(f"b1_te_user_{uuid.uuid4().hex[:8]}@spaceloop.in", is_admin=False)
        _, admin_token = self._create_user(f"b1_te_admin_{uuid.uuid4().hex[:8]}@spaceloop.in", is_admin=True)

        # Unauthenticated -> 401
        res_unauth = self.client.post("/api/v1/auth/test-email", json={"to_email": "ok@example.com"})
        self.assertEqual(res_unauth.status_code, 401)

        # Non-admin -> 403
        res_user = self.client.post(
            "/api/v1/auth/test-email",
            json={"to_email": "ok@example.com"},
            headers={"Authorization": f"Bearer {user_token}"}
        )
        self.assertEqual(res_user.status_code, 403)

        # Admin with invalid recipient -> 400
        admin_hdrs = {"Authorization": f"Bearer {admin_token}"}
        res_bad = self.client.post("/api/v1/auth/test-email", json={"to_email": "not-an-email"}, headers=admin_hdrs)
        self.assertEqual(res_bad.status_code, 400)
        res_empty = self.client.post("/api/v1/auth/test-email", json={}, headers=admin_hdrs)
        self.assertEqual(res_empty.status_code, 400)

        # Admin with valid recipient (isolated to DevelopmentEmailAdapter) -> 200
        clean_env = {"EMAIL_PROVIDER": "", "BREVO_API_KEY": "", "RESEND_API_KEY": "", "SMTP_HOST": "", "SMTP_USER": ""}
        DevelopmentEmailAdapter.last_sent = None
        with patch.dict("os.environ", clean_env, clear=False), \
             patch.object(Config, "EMAIL_PROVIDER", ""), \
             patch.object(Config, "BREVO_API_KEY", ""), \
             patch.object(Config, "RESEND_API_KEY", ""), \
             patch.object(Config, "SMTP_HOST", ""), \
             patch.object(Config, "SMTP_USER", ""):
            EmailService.set_adapter(DevelopmentEmailAdapter())
            res_ok = self.client.post(
                "/api/v1/auth/test-email",
                json={"to_email": "verify@example.com"},
                headers=admin_hdrs
            )
        self.assertEqual(res_ok.status_code, 200)
        self.assertTrue(res_ok.get_json()["success"])
        self.assertEqual(DevelopmentEmailAdapter.last_sent["to"], "verify@example.com")


if __name__ == "__main__":
    unittest.main()
