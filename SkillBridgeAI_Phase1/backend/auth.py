import hashlib
import re
import secrets
import smtplib
import sqlite3
import ssl
from contextlib import contextmanager
from datetime import datetime, timedelta, timezone
from email.message import EmailMessage
from pathlib import Path
from urllib.parse import quote

from flask import Blueprint, current_app, jsonify, request
from google.auth.exceptions import TransportError
from google.auth.transport.requests import Request as GoogleRequest
from google.oauth2 import id_token
from werkzeug.security import check_password_hash, generate_password_hash

auth_api = Blueprint("auth_api", __name__)
EMAIL_PATTERN = re.compile(r"^[^\s@]+@[^\s@]+\.[^\s@]+$")
PASSWORD_MIN_LENGTH = 8
PASSWORD_MAX_LENGTH = 128


def init_auth_db(database_path):
    path = Path(database_path)
    path.parent.mkdir(parents=True, exist_ok=True)
    with open_database(path) as connection:
        connection.execute("PRAGMA foreign_keys = ON")
        connection.executescript("""
            CREATE TABLE IF NOT EXISTS users (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                name TEXT NOT NULL,
                email TEXT NOT NULL COLLATE NOCASE UNIQUE,
                password_hash TEXT,
                google_sub TEXT UNIQUE,
                created_at TEXT NOT NULL
            );
            CREATE TABLE IF NOT EXISTS auth_sessions (
                token_hash TEXT PRIMARY KEY,
                user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
                created_at TEXT NOT NULL,
                expires_at TEXT NOT NULL,
                last_used_at TEXT NOT NULL
            );
            CREATE INDEX IF NOT EXISTS idx_auth_sessions_expiry ON auth_sessions(expires_at);
            CREATE TABLE IF NOT EXISTS password_reset_tokens (
                token_hash TEXT PRIMARY KEY,
                user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
                created_at TEXT NOT NULL,
                expires_at TEXT NOT NULL
            );
            CREATE INDEX IF NOT EXISTS idx_password_reset_expiry ON password_reset_tokens(expires_at);
        """)


@contextmanager
def open_database(path):
    connection = sqlite3.connect(path)
    connection.row_factory = sqlite3.Row
    connection.execute("PRAGMA foreign_keys = ON")
    connection.execute("PRAGMA busy_timeout = 5000")
    try:
        yield connection
        connection.commit()
    except Exception:
        connection.rollback()
        raise
    finally:
        connection.close()


def database():
    return open_database(current_app.config["AUTH_DATABASE_PATH"])


def now_utc():
    return datetime.now(timezone.utc)


def timestamp(value=None):
    return (value or now_utc()).isoformat(timespec="seconds")


def token_digest(token):
    return hashlib.sha256(token.encode("utf-8")).hexdigest()


def payload():
    value = request.get_json(silent=True)
    return value if isinstance(value, dict) else {}


def normalized_email(value):
    return value.strip().lower() if isinstance(value, str) else ""


def valid_email(value):
    return len(value) <= 254 and EMAIL_PATTERN.fullmatch(value) is not None


def password_error(value):
    if not isinstance(value, str):
        return "Enter a password."
    if len(value) < PASSWORD_MIN_LENGTH:
        return f"Password must be at least {PASSWORD_MIN_LENGTH} characters."
    if len(value) > PASSWORD_MAX_LENGTH or "\x00" in value:
        return f"Password must be no more than {PASSWORD_MAX_LENGTH} characters."
    return None


def public_user(row):
    return {"id": row["id"], "name": row["name"], "email": row["email"]}


def create_session(user_id, remember_me):
    token = secrets.token_urlsafe(32)
    current_time = now_utc()
    lifetime = timedelta(days=30) if remember_me else timedelta(hours=12)
    with database() as connection:
        connection.execute("DELETE FROM auth_sessions WHERE expires_at <= ?", (timestamp(current_time),))
        connection.execute(
            "INSERT INTO auth_sessions (token_hash, user_id, created_at, expires_at, last_used_at) VALUES (?, ?, ?, ?, ?)",
            (token_digest(token), user_id, timestamp(current_time), timestamp(current_time + lifetime), timestamp(current_time))
        )
    return token, timestamp(current_time + lifetime)


def auth_response(user, remember_me=True, status=200):
    token, expires_at = create_session(user["id"], remember_me)
    return jsonify({
        "access_token": token,
        "token_type": "Bearer",
        "expires_at": expires_at,
        "user": public_user(user)
    }), status


def current_user():
    authorization = request.headers.get("Authorization", "")
    scheme, _, token = authorization.partition(" ")
    if scheme.lower() != "bearer" or not token or len(token) > 256:
        return None

    current_time = timestamp()
    with database() as connection:
        row = connection.execute(
            """SELECT users.id, users.name, users.email
               FROM auth_sessions
               JOIN users ON users.id = auth_sessions.user_id
               WHERE auth_sessions.token_hash = ? AND auth_sessions.expires_at > ?""",
            (token_digest(token), current_time)
        ).fetchone()
        if row:
            connection.execute(
                "UPDATE auth_sessions SET last_used_at = ? WHERE token_hash = ?",
                (current_time, token_digest(token))
            )
    return row


def send_password_reset_email(user, reset_token):
    host = current_app.config.get("SMTP_HOST")
    sender = current_app.config.get("MAIL_FROM")
    if not host or not sender:
        raise RuntimeError("Password recovery email is not configured.")

    frontend_url = current_app.config.get("FRONTEND_BASE_URL", "http://127.0.0.1:5173").rstrip("/")
    reset_link = f"{frontend_url}/reset-password?token={quote(reset_token)}"
    message = EmailMessage()
    message["Subject"] = "Reset your SkillBridge AI password"
    message["From"] = sender
    message["To"] = user["email"]
    message.set_content(
        f"Hi {user['name']},\n\n"
        f"Use the following link to reset your SkillBridge AI password. "
        f"This link expires in one hour:\n\n{reset_link}\n\n"
        "If you did not request this, you can ignore this email."
    )

    port = int(current_app.config.get("SMTP_PORT", 587))
    username = current_app.config.get("SMTP_USERNAME")
    password = current_app.config.get("SMTP_PASSWORD")
    use_tls = current_app.config.get("SMTP_STARTTLS", True)
    context = ssl.create_default_context()

    if port == 465:
        with smtplib.SMTP_SSL(host, port, timeout=15, context=context) as server:
            if username:
                server.login(username, password or "")
            server.send_message(message)
    else:
        with smtplib.SMTP(host, port, timeout=15) as server:
            if use_tls:
                server.starttls(context=context)
            if username:
                server.login(username, password or "")
            server.send_message(message)


@auth_api.post("/register")
def register():
    data = payload()
    name = data.get("name", "").strip() if isinstance(data.get("name"), str) else ""
    email = normalized_email(data.get("email"))
    password = data.get("password")

    if not name or len(name) > 80:
        return jsonify({"error": "Enter a name between 1 and 80 characters."}), 400
    if not valid_email(email):
        return jsonify({"error": "Enter a valid email address."}), 400
    validation_error = password_error(password)
    if validation_error:
        return jsonify({"error": validation_error}), 400

    try:
        with database() as connection:
            cursor = connection.execute(
                "INSERT INTO users (name, email, password_hash, created_at) VALUES (?, ?, ?, ?)",
                (name, email, generate_password_hash(password, method="scrypt"), timestamp())
            )
            user = connection.execute(
                "SELECT id, name, email FROM users WHERE id = ?", (cursor.lastrowid,)
            ).fetchone()
    except sqlite3.IntegrityError:
        return jsonify({"error": "An account with this email already exists."}), 409
    return auth_response(user, bool(data.get("remember_me")), 201)


@auth_api.post("/login")
def login():
    data = payload()
    email = normalized_email(data.get("email"))
    password = data.get("password")
    if not valid_email(email) or not isinstance(password, str) or len(password) > PASSWORD_MAX_LENGTH:
        return jsonify({"error": "Invalid email or password."}), 401

    with database() as connection:
        user = connection.execute(
            "SELECT id, name, email, password_hash FROM users WHERE email = ?", (email,)
        ).fetchone()
    if not user or not user["password_hash"] or not check_password_hash(user["password_hash"], password):
        return jsonify({"error": "Invalid email or password."}), 401

    return auth_response(user, bool(data.get("remember_me")))


@auth_api.post("/google")
def google_login():
    client_id = current_app.config.get("GOOGLE_CLIENT_ID")
    if not client_id:
        return jsonify({"error": "Google sign-in is not configured on the server."}), 503

    credential = payload().get("credential")
    if not isinstance(credential, str) or not credential or len(credential) > 8192:
        return jsonify({"error": "Google sign-in could not be verified."}), 400

    try:
        claims = id_token.verify_oauth2_token(credential, GoogleRequest(), client_id)
    except ValueError:
        return jsonify({"error": "Google sign-in could not be verified. Please try again."}), 401
    except TransportError:
        current_app.logger.exception("Google token verification service is unavailable")
        return jsonify({"error": "Google sign-in is temporarily unavailable."}), 503

    email = normalized_email(claims.get("email"))
    google_sub = claims.get("sub")
    email_verified = claims.get("email_verified") in (True, "true")
    if not valid_email(email) or not isinstance(google_sub, str) or not google_sub or not email_verified:
        return jsonify({"error": "Use a Google account with a verified email address."}), 401

    claimed_name = claims.get("name")
    name = (claimed_name.strip() if isinstance(claimed_name, str) else "")[:80]
    name = name or email.split("@", 1)[0]
    with database() as connection:
        user = connection.execute(
            "SELECT id, name, email, google_sub FROM users WHERE google_sub = ?", (google_sub,)
        ).fetchone()
        if not user:
            user = connection.execute(
                "SELECT id, name, email, google_sub FROM users WHERE email = ?", (email,)
            ).fetchone()
            if user and user["google_sub"] and user["google_sub"] != google_sub:
                return jsonify({"error": "This email is already connected to another Google account."}), 409
            if user:
                connection.execute("UPDATE users SET google_sub = ? WHERE id = ?", (google_sub, user["id"]))
            else:
                cursor = connection.execute(
                    "INSERT INTO users (name, email, google_sub, created_at) VALUES (?, ?, ?, ?)",
                    (name, email, google_sub, timestamp())
                )
                user = connection.execute(
                    "SELECT id, name, email FROM users WHERE id = ?", (cursor.lastrowid,)
                ).fetchone()
    return auth_response(user, bool(payload().get("remember_me")))


@auth_api.get("/me")
def me():
    user = current_user()
    if not user:
        return jsonify({"error": "Sign in to continue."}), 401
    return jsonify({"user": public_user(user)})


@auth_api.post("/logout")
def logout():
    authorization = request.headers.get("Authorization", "")
    scheme, _, token = authorization.partition(" ")
    if scheme.lower() == "bearer" and token and len(token) <= 256:
        with database() as connection:
            connection.execute("DELETE FROM auth_sessions WHERE token_hash = ?", (token_digest(token),))
    return jsonify({"message": "Signed out."})


@auth_api.post("/forgot-password")
def forgot_password():
    email = normalized_email(payload().get("email"))
    if not valid_email(email):
        return jsonify({"error": "Enter a valid email address."}), 400
    if not current_app.config.get("SMTP_HOST") or not current_app.config.get("MAIL_FROM"):
        return jsonify({"error": "Password recovery is not configured on the server."}), 503

    with database() as connection:
        user = connection.execute(
            "SELECT id, name, email FROM users WHERE email = ?", (email,)
        ).fetchone()
        if not user:
            return jsonify({"message": "If an account exists for that email, a reset link will be sent."})

        reset_token = secrets.token_urlsafe(32)
        current_time = now_utc()
        connection.execute("DELETE FROM password_reset_tokens WHERE user_id = ?", (user["id"],))
        connection.execute(
            "INSERT INTO password_reset_tokens (token_hash, user_id, created_at, expires_at) VALUES (?, ?, ?, ?)",
            (token_digest(reset_token), user["id"], timestamp(current_time), timestamp(current_time + timedelta(hours=1)))
        )

    try:
        send_password_reset_email(user, reset_token)
    except (RuntimeError, smtplib.SMTPException, OSError):
        current_app.logger.exception("Could not send password recovery email")
        with database() as connection:
            connection.execute("DELETE FROM password_reset_tokens WHERE token_hash = ?", (token_digest(reset_token),))
        return jsonify({"error": "Password recovery email could not be sent. Please try again later."}), 503

    return jsonify({"message": "If an account exists for that email, a reset link will be sent."})


@auth_api.post("/reset-password")
def reset_password():
    data = payload()
    reset_token = data.get("token")
    password = data.get("password")
    if not isinstance(reset_token, str) or not reset_token or len(reset_token) > 256:
        return jsonify({"error": "This password reset link is invalid or has expired."}), 400
    validation_error = password_error(password)
    if validation_error:
        return jsonify({"error": validation_error}), 400

    current_time = timestamp()
    with database() as connection:
        reset = connection.execute(
            "SELECT user_id FROM password_reset_tokens WHERE token_hash = ? AND expires_at > ?",
            (token_digest(reset_token), current_time)
        ).fetchone()
        if not reset:
            return jsonify({"error": "This password reset link is invalid or has expired."}), 400
        connection.execute(
            "UPDATE users SET password_hash = ? WHERE id = ?",
            (generate_password_hash(password, method="scrypt"), reset["user_id"])
        )
        connection.execute("DELETE FROM password_reset_tokens WHERE user_id = ?", (reset["user_id"],))
        connection.execute("DELETE FROM auth_sessions WHERE user_id = ?", (reset["user_id"],))

    return jsonify({"message": "Password reset successfully. You can now sign in."})
