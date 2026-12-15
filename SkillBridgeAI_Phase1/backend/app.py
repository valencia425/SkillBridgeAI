from flask import Flask, request, jsonify
from flask_cors import CORS
from werkzeug.utils import secure_filename
from pathlib import Path
from dotenv import load_dotenv
import os
import re, uuid

BASE_DIR = Path(__file__).resolve().parent
load_dotenv(BASE_DIR / ".env")

from auth import auth_api, init_auth_db

try:
    import pymupdf
except ImportError:
    pymupdf = None
try:
    from docx import Document
except ImportError:
    Document = None

app = Flask(__name__)
app.config["MAX_CONTENT_LENGTH"] = 10 * 1024 * 1024
database_path = Path(os.getenv("SKILLBRIDGE_DATABASE_PATH", "skillbridge.db"))
if not database_path.is_absolute():
    database_path = BASE_DIR / database_path
app.config["AUTH_DATABASE_PATH"] = str(database_path)
app.config["GOOGLE_CLIENT_ID"] = os.getenv("GOOGLE_CLIENT_ID", "")
app.config["FRONTEND_BASE_URL"] = os.getenv("FRONTEND_BASE_URL", "http://127.0.0.1:5173")
app.config["SMTP_HOST"] = os.getenv("SMTP_HOST", "")
app.config["SMTP_PORT"] = int(os.getenv("SMTP_PORT", "587"))
app.config["SMTP_USERNAME"] = os.getenv("SMTP_USERNAME", "")
app.config["SMTP_PASSWORD"] = os.getenv("SMTP_PASSWORD", "")
app.config["MAIL_FROM"] = os.getenv("MAIL_FROM", "")
app.config["SMTP_STARTTLS"] = os.getenv("SMTP_STARTTLS", "true").lower() in {"1", "true", "yes"}
CORS(app, resources={r"/api/*": {"origins": "*"}})
app.register_blueprint(auth_api, url_prefix="/api/auth")
init_auth_db(app.config["AUTH_DATABASE_PATH"])
UPLOAD_DIR = Path(__file__).resolve().parent / "uploads"
UPLOAD_DIR.mkdir(parents=True, exist_ok=True)

SKILLS = ["Python","Java","JavaScript","TypeScript","C++","C","SQL","HTML","CSS","React","Node.js","Flask","Django","FastAPI","Machine Learning","Deep Learning","Data Science","Data Analysis","Power BI","Excel","Tableau","Pandas","NumPy","Scikit-learn","TensorFlow","PyTorch","Git","GitHub","AWS","Azure","Docker","Kubernetes","Linux","MongoDB","MySQL","PostgreSQL","REST API","Figma","Communication","Problem Solving","Teamwork","NLP","Generative AI","Statistics"]
HEADINGS = {
 "summary":["summary","profile","career objective","objective","about me"],
 "skills":["skills","technical skills","key skills","core competencies"],
 "education":["education","academic qualification","academics","educational qualification"],
 "projects":["projects","academic projects","personal projects","project experience"],
 "experience":["experience","work experience","internship","internships","professional experience"],
 "certifications":["certifications","certificates","courses","licenses"]
}
ROLES = [
 {"id":"frontend","title":"Frontend Developer","category":"Development","skills":["HTML","CSS","JavaScript","React","Git"],"description":"Build responsive web interfaces."},
 {"id":"backend","title":"Backend Developer","category":"Development","skills":["Python","Java","SQL","REST API","Git"],"description":"Develop APIs and server-side systems."},
 {"id":"fullstack","title":"Full Stack Developer","category":"Development","skills":["HTML","CSS","JavaScript","React","Node.js","SQL"],"description":"Build complete web applications."},
 {"id":"python","title":"Python Developer","category":"Development","skills":["Python","Flask","Django","SQL","Git"],"description":"Build Python applications and services."},
 {"id":"java","title":"Java Developer","category":"Development","skills":["Java","SQL","REST API","Git"],"description":"Develop enterprise applications."},
 {"id":"analyst","title":"Data Analyst","category":"Data","skills":["SQL","Excel","Power BI","Statistics","Python"],"description":"Create reports and business insights."},
 {"id":"scientist","title":"Data Scientist","category":"Data","skills":["Python","Statistics","Pandas","NumPy","Machine Learning"],"description":"Apply statistics and machine learning."},
 {"id":"ml","title":"AI/ML Engineer","category":"AI","skills":["Python","Machine Learning","Deep Learning","Scikit-learn","TensorFlow"],"description":"Develop machine-learning solutions."},
 {"id":"dataeng","title":"Data Engineer","category":"Data","skills":["Python","SQL","AWS","Docker","Linux"],"description":"Build data pipelines."},
 {"id":"cloud","title":"Cloud Engineer","category":"Cloud","skills":["AWS","Azure","Linux","Docker","Kubernetes"],"description":"Manage cloud infrastructure."},
 {"id":"devops","title":"DevOps Engineer","category":"Cloud","skills":["Linux","Docker","Kubernetes","AWS","Git"],"description":"Automate software delivery."},
 {"id":"cyber","title":"Cybersecurity Analyst","category":"Security","skills":["Linux","Python","Problem Solving"],"description":"Monitor and assess security risks."},
 {"id":"uiux","title":"UI/UX Designer","category":"Design","skills":["Figma","Communication","Problem Solving"],"description":"Design intuitive digital experiences."},
 {"id":"qa","title":"QA Engineer","category":"Quality","skills":["Python","Java","SQL","Problem Solving","Git"],"description":"Test software quality."},
 {"id":"dba","title":"Database Administrator","category":"Data","skills":["SQL","MySQL","PostgreSQL","Linux"],"description":"Maintain reliable databases."}
]

def read_resume(path, ext):
    if ext == "pdf":
        if pymupdf is None: raise RuntimeError("Install backend requirements before uploading PDF files.")
        doc = pymupdf.open(path)
        try: return "\n".join(page.get_text("text") for page in doc)
        finally: doc.close()
    if Document is None: raise RuntimeError("Install backend requirements before uploading DOCX files.")
    return "\n".join(p.text for p in Document(path).paragraphs if p.text.strip())

def lines_of(text):
    return [re.sub(r"\s+", " ", x).strip(" •\t|") for x in text.replace("\x00"," ").splitlines() if x.strip(" •\t|")]

def parse_resume(text):
    lines = lines_of(text)
    sections = {k: [] for k in HEADINGS}
    current = None
    for line in lines:
        heading = re.sub(r"[^a-z ]", "", line.lower()).strip()
        found = next((k for k, vals in HEADINGS.items() if heading in vals), None)
        if found: current = found
        elif current: sections[current].append(line)
    email = re.search(r"[\w.+-]+@[\w.-]+\.[A-Za-z]{2,}", text)
    phone = re.search(r"(?<!\d)(?:\+?\d{1,3}[ -]?)?[6-9]\d{9}(?!\d)", text)
    linkedin = re.search(r"(?:https?://)?(?:www\.)?linkedin\.com/in/[^\s|]+", text, re.I)
    github = re.search(r"(?:https?://)?(?:www\.)?github\.com/[^\s|]+", text, re.I)
    name = "Candidate"
    for line in lines[:8]:
        candidate = re.sub(r"[^A-Za-z .'-]", "", line).strip()
        if 1 < len(candidate.split()) <= 4 and not re.search(r"resume|email|phone|linkedin|github", candidate, re.I):
            name = candidate; break
    skills = [s for s in SKILLS if re.search(r"(?<![a-z0-9])"+re.escape(s.lower())+r"(?![a-z0-9])", text.lower())]
    contact = {"name":name,"email":email.group(0) if email else "","phone":phone.group(0) if phone else "",
               "linkedin":linkedin.group(0) if linkedin else "","github":github.group(0) if github else ""}
    checks = {"Contact details":bool(contact["email"] and contact["phone"]),"Education":bool(sections["education"]),
              "Skills":bool(skills),"Projects":bool(sections["projects"]),"Experience":bool(sections["experience"]),
              "Certifications":bool(sections["certifications"]),"Summary":bool(sections["summary"]),"Readable content":len(text.split()) >= 80}
    weights = {"Contact details":20,"Education":15,"Skills":15,"Projects":15,"Experience":10,"Certifications":5,"Summary":10,"Readable content":10}
    score = sum(weights[k] for k,v in checks.items() if v)
    ats = {"score":score,"label":"Strong completeness" if score>=80 else "Good completeness" if score>=60 else "Needs improvement","checks":checks}
    return {"contact":contact,"summary":" ".join(sections["summary"]),"skills":skills,
            "education":sections["education"],"projects":sections["projects"],
            "experience":sections["experience"],"certifications":sections["certifications"],"ats":ats}

@app.get("/api/health")
def health(): return jsonify({"status":"ok","service":"SkillBridge AI API"})

@app.get("/api/job-roles")
def job_roles(): return jsonify({"roles":ROLES})

@app.post("/api/upload-resume")
@app.post("/api/analyze-resume")
def analyze_upload():
    if "resume" not in request.files: return jsonify({"error":"Choose a PDF or DOCX resume."}),400
    uploaded = request.files["resume"]
    if not uploaded.filename: return jsonify({"error":"No file selected."}),400
    filename = secure_filename(uploaded.filename)
    ext = filename.rsplit(".",1)[-1].lower() if "." in filename else ""
    if ext not in {"pdf","docx"}: return jsonify({"error":"Only PDF and DOCX files are supported."}),400
    path = UPLOAD_DIR / (uuid.uuid4().hex+"."+ext)
    uploaded.save(path)
    try:
        text = read_resume(path,ext)
        if not text.strip(): return jsonify({"error":"No selectable text found. Scanned PDF files require OCR and are not supported."}),422
        structured = parse_resume(text)
        return jsonify({"file_name":filename,"extracted_text":text,"structured_data":structured,"ats_score":structured["ats"]})
    except Exception as exc: return jsonify({"error":str(exc)}),500
    finally:
        if path.exists(): path.unlink()

@app.errorhandler(413)
def too_large(_error): return jsonify({"error":"File exceeds the 10 MB limit."}),413

if __name__ == "__main__":
    app.run(host="127.0.0.1",port=5000,debug=True)
