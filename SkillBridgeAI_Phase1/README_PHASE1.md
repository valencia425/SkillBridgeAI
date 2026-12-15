# SkillBridge AI — Phase 1

A React + Vite frontend and Flask backend for resume parsing, candidate insights, career selection, skill-gap comparison and a learning checklist.

## Requirements
- Node.js 20.19+ or 22.12+
- Python 3.10+
- npm and pip

## Backend
```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
Copy-Item .env.example .env
python app.py
```
API health check: `http://127.0.0.1:5000/api/health`
The backend creates `backend/skillbridge.db` on first run for account and
session records. Passwords are scrypt-hashed and bearer tokens are stored only
as SHA-256 hashes.

## Frontend (new terminal)
```powershell
cd frontend
npm install
Copy-Item .env.example .env
npm run dev
```
Open the URL printed by Vite.

## Authentication setup
- Email/password registration and login work with the local SQLite database.
- Google sign-in is enabled when the same Google OAuth web client ID is set as
  `GOOGLE_CLIENT_ID` in `backend/.env` and `VITE_GOOGLE_CLIENT_ID` in
  `frontend/.env`.
- Password recovery requires an SMTP host and sender configured in
  `backend/.env`. Without SMTP configuration, the app clearly reports that
  recovery email is unavailable.
- Login, signup, forgot-password, and reset-password pages are available at
  `/login`, `/signup`, `/forgot-password`, and `/reset-password`.

## Features
- PDF/DOCX upload (10 MB limit) and selectable-text extraction
- Structured resume profile, skills, education, projects, experience and certifications
- Heuristic ATS completeness score
- 15 selectable IT career profiles
- Skill coverage comparison and locally saved learning checklist

## Limitations
This phase uses heading-based resume parsing and keyword matching. Scanned PDFs requiring OCR, complex multi-column layouts and semantic skill inference are not supported. The ATS indicator is a completeness heuristic, not a hiring prediction. Resume and learning data remain in browser localStorage for this prototype; account records and authentication sessions are stored in the backend SQLite database.
