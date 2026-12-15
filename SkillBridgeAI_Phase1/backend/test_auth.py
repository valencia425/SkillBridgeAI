import os
import sqlite3
import tempfile
import unittest
from contextlib import closing
from pathlib import Path
from unittest.mock import patch

TEST_DIRECTORY = tempfile.TemporaryDirectory()
DATABASE_PATH = Path(TEST_DIRECTORY.name) / "auth-tests.db"
os.environ["SKILLBRIDGE_DATABASE_PATH"] = str(DATABASE_PATH)

import auth
from app import app


class AuthTests(unittest.TestCase):
    def setUp(self):
        if DATABASE_PATH.exists():
            DATABASE_PATH.unlink()
        app.config.update(
            TESTING=True,
            AUTH_DATABASE_PATH=str(DATABASE_PATH),
            GOOGLE_CLIENT_ID="",
            SMTP_HOST="smtp.test",
            MAIL_FROM="no-reply@example.test"
        )
        auth.init_auth_db(DATABASE_PATH)
        self.client = app.test_client()

    def register(self, email="alex@example.com", password="secure-pass-123"):
        return self.client.post("/api/auth/register", json={
            "name": "Alex Rivera",
            "email": email,
            "password": password
        })

    def test_registration_hashes_password_and_creates_authenticated_session(self):
        response = self.register()
        self.assertEqual(response.status_code, 201)
        body = response.get_json()
        self.assertEqual(body["user"]["email"], "alex@example.com")
        self.assertNotEqual(body["access_token"], "")

        with closing(sqlite3.connect(DATABASE_PATH)) as connection:
            password_hash = connection.execute(
                "SELECT password_hash FROM users WHERE email = ?",
                ("alex@example.com",)
            ).fetchone()[0]
        self.assertNotEqual(password_hash, "secure-pass-123")
        self.assertTrue(auth.check_password_hash(password_hash, "secure-pass-123"))

        profile = self.client.get(
            "/api/auth/me",
            headers={"Authorization": f"Bearer {body['access_token']}"}
        )
        self.assertEqual(profile.status_code, 200)
        self.assertEqual(profile.get_json()["user"]["name"], "Alex Rivera")

    def test_duplicate_registration_and_invalid_login_are_rejected(self):
        self.assertEqual(self.register().status_code, 201)
        duplicate = self.register(email="ALEX@example.com")
        self.assertEqual(duplicate.status_code, 409)

        invalid_login = self.client.post("/api/auth/login", json={
            "email": "alex@example.com",
            "password": "wrong-password"
        })
        self.assertEqual(invalid_login.status_code, 401)

    def test_logout_revokes_the_bearer_session(self):
        token = self.register().get_json()["access_token"]
        headers = {"Authorization": f"Bearer {token}"}
        self.assertEqual(self.client.post("/api/auth/logout", headers=headers).status_code, 200)
        self.assertEqual(self.client.get("/api/auth/me", headers=headers).status_code, 401)

    def test_password_reset_changes_password_and_invalidates_sessions(self):
        token = self.register().get_json()["access_token"]
        with patch("auth.send_password_reset_email") as send_email:
            response = self.client.post("/api/auth/forgot-password", json={"email": "alex@example.com"})
        self.assertEqual(response.status_code, 200)
        reset_token = send_email.call_args.args[1]

        reset = self.client.post("/api/auth/reset-password", json={
            "token": reset_token,
            "password": "new-secure-pass-456"
        })
        self.assertEqual(reset.status_code, 200)
        self.assertEqual(
            self.client.get("/api/auth/me", headers={"Authorization": f"Bearer {token}"}).status_code,
            401
        )
        self.assertEqual(self.client.post("/api/auth/login", json={
            "email": "alex@example.com",
            "password": "secure-pass-123"
        }).status_code, 401)
        self.assertEqual(self.client.post("/api/auth/login", json={
            "email": "alex@example.com",
            "password": "new-secure-pass-456"
        }).status_code, 200)

    def test_google_login_reports_missing_provider_configuration(self):
        response = self.client.post("/api/auth/google", json={"credential": "not-a-token"})
        self.assertEqual(response.status_code, 503)


if __name__ == "__main__":
    unittest.main()
