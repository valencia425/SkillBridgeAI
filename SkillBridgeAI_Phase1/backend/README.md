# SkillBridge AI backend

Flask API for resume analysis and account authentication.

## Setup

```powershell
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
Copy-Item .env.example .env
python app.py
```

The SQLite database is created automatically at `skillbridge.db`. Passwords are
stored as Werkzeug scrypt hashes; bearer session tokens are stored as SHA-256
hashes. Keep `.env` and the database file private.

Google sign-in requires the same Google OAuth web client ID in `GOOGLE_CLIENT_ID`
here and `VITE_GOOGLE_CLIENT_ID` in the frontend. Password reset emails require
the SMTP settings in `.env`; without them, recovery requests report that the
service is not configured rather than pretending an email was sent.

Authentication endpoints are under `/api/auth`: `register`, `login`, `google`,
`me`, `logout`, `forgot-password`, and `reset-password`.
