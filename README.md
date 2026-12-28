# StudySync — AI-Powered Personal Learning Assistant

## Judge quick start

Open the demo and select **Launch judge walkthrough**. It loads the sample chapter and guides you through a real summary, practice quiz, topic results, focused re-quiz, progress, and study plan. Use **Coach & Cards** for concept explanations and scheduled flashcard reviews.

The summary includes an interactive concept map built from section terms or key takeaways. The study planner includes an illustrated header, a priority-colored timeline, and session completion checkboxes saved in the current browser.

### The pitch

Students often finish a chapter without knowing which concepts they missed. StudySync turns their notes into a feedback loop. It extracts concepts, checks understanding, identifies gaps, and directs the next revision session toward those gaps. Source excerpts link back to matching page text when a match is available.

### Architecture at a glance

```mermaid
flowchart LR
  A[Study PDF] --> B[Text extraction]
  B --> C[Grounded summary and quiz]
  C --> D[Deterministic scoring]
  D --> E[Topic mastery map]
  E --> F[Focused quiz and study plan]
  C --> G[Coach and flashcards]
  D --> G
  F --> D
```

The GitHub Pages build runs extraction and learning tools in the browser. The local FastAPI deployment adds SQLite persistence and optional Gemini generation. The coach uses Gemini when the backend is configured for it and falls back to matching explanations from the summary and reviewed answers. Flashcard schedules are stored in the current browser. Page references appear only when the excerpt matches extracted page text.

### Verification

```powershell
cd frontend
npm test
npm run build
cd ..
backend\.venv\Scripts\python.exe -m pytest backend\tests -v
```

The static demo stores study material in browser storage. If storage is unavailable or full, the app warns that changes may last only for the current session. Gemini mode sends relevant study passages and missed answers to the configured Google service. Use material you have permission to share.

> **Live Interactive Demo (GitHub Pages):** https://sanketraj-dev.github.io/studysync-hackathon/  
> **Turn study material into a personalized learning loop:**  
> `Upload PDF → Understand Summary → Practice Quiz → Identify Gaps → Focused Re-Quiz & Plan`

*(GitHub Pages runs the full interactive app directly in your browser using **PDF.js (`pdfjs-dist`)** + StudySync's grounded JS summarizer & quiz engine — **real PDF uploads work right on GitHub Pages!** Run locally below for PyMuPDF + SQLite + optional live Gemini AI.)*

Built from the StudySync Hackathon Project Proposal (**AI & Intelligent Systems Track**).

---

## Key Features Implemented

### Core MVP (Must-Have)
- **PDF Upload & Validation**: Drag-and-drop or file picker with extension check, file size cap (15 MB), empty-file rejection, and PDF signature (`%PDF-`) validation.
- **Text Extraction (PyMuPDF)**: Extracts selectable text, page counts, headings, and quality warnings. Automatically detects **scanned / image-only PDFs**, encrypted PDFs, corrupt files, and too-short documents with clear, actionable error messages.
- **Structured Grounded Summary**: Executive overview, section-by-section breakdown with bullet takeaways, verbatim source excerpts, searchable key-terms glossary, and raw extracted text preview.
- **Validated Quiz Generation**: The backend validates MCQs via Pydantic. Its public quiz responses omit answer keys until submission. The static demo grades locally and its answer keys are accessible in browser storage.
- **Deterministic Scoring**: Quiz grading runs in Python application logic on the backend or in JavaScript in the static demo.
- **Results & Review Page**: SVG score ring, topic performance bars, missed/correct filters, explanations, and source excerpts.

### Differentiating Features
- **Weakness-Based Adaptive Learning**: Flags lower-scoring topics (`< 60%` high priority, `60–79%` review) and explains recommendations clearly as *study guidance, not a formal diagnosis*.
- **Focused Re-Quiz**: One-click targeted follow-up quiz focused on weak topics (or any custom topic selection), avoiding previously asked questions whenever possible.
- **Progress History & Comparison**: Persistent SQLite storage comparing attempts over time, showing first-to-latest score trend and per-topic mastery deltas (`First → Latest`).
- **Adaptive Study Planner**: Takes your exam date and daily study time and generates a weakness-weighted day-by-day revision schedule prioritising lower-scoring topics first.

### Security, Privacy & Reliability
- **Backend-Only API Keys**: `GEMINI_API_KEY` stays strictly in `backend/.env` (never in frontend JavaScript or git).
- **Dual-Mode AI Engine**: Uses **Google Gemini API** (structured JSON output) when `GEMINI_API_KEY` is configured, and gracefully falls back to the built-in **StudySync Local Grounded Engine** (pure-Python TF-IDF summarizer + grounded MCQ generator) when offline, unconfigured, or if the API hits quota/network errors.
- **Data Deletion Control**: Permanently delete any document along with its summaries, quizzes, and attempt history (`ON DELETE CASCADE`).

---

## Architecture

```text
React + Vite Frontend (port 5173)
        │  (/api/* proxy, zero secret keys)
        ▼
Python + FastAPI Backend (port 8000)
  ├── pdf_service.py       → PyMuPDF validation, heading detection & scanned-PDF check
  ├── ai_service.py        → Gemini REST API (structured JSON) + Local Grounded fallback
  ├── learning_service.py  → Deterministic scoring, weak-topic analysis & study planner
  └── database.py          → SQLite (WAL mode, foreign-key cascading deletes)
```

---

## Quick Start (Windows PowerShell)

### 1. Start the Backend API
```powershell
cd d:\Hackathon\backend
.venv\Scripts\python.exe -m uvicorn app.main:app --reload --port 8000
```

*(Optional)* Copy `backend\.env.example` to `backend\.env` and add your `GEMINI_API_KEY` to enable live Gemini AI generation. Without a key, StudySync runs seamlessly in **Local Grounded Engine** mode.

### 2. Start the Frontend
In a second terminal:
```powershell
cd d:\Hackathon\frontend
npm run dev
```

Open **http://localhost:5173** in your browser.

### 3. Run Automated Tests
```powershell
cd d:\Hackathon
backend\.venv\Scripts\python.exe -m pytest backend\tests -v
```

### 4. Sample Demo PDFs
Pre-generated under `sample_docs/` (regenerate anytime via `backend\.venv\Scripts\python.exe scripts\generate_samples.py`):
- `computer_networks_chapter.pdf` — 5-section BCA study chapter for live end-to-end demos.
- `scanned_sample_demo.pdf` — Image-only PDF with no text layer to demonstrate graceful scanned-PDF detection.

---

## 4-Minute Judge Demo Script

1. **0:00–0:30 — Problem**: Students passively re-read PDFs without knowing what they actually missed. StudySync closes the loop.
2. **0:30–1:00 — Upload & Validation**: Click **Load Sample Chapter** (or upload `computer_networks_chapter.pdf`), then mention/show the **Test Scanned PDF Warning** error handling.
3. **1:00–1:45 — Grounded Summary**: Show structured sections, source excerpts, searchable glossary, and PyMuPDF text preview.
4. **1:45–2:30 — Practice Quiz**: Generate an 8-question quiz, intentionally miss a couple of questions on one topic, and submit for deterministic backend scoring.
5. **2:30–3:15 — Differentiator**: Highlight the **Weakness-Based Adaptive Learning** card, launch a **Focused Re-Quiz** on weak topics, score higher, and show **Progress** (`Before → After`) + **Study Plan**.
6. **3:15–3:45 — Reliability & Next Steps**: Explain dual-mode fallback (demo survives Wi-Fi/API outages), privacy delete control, and future OCR + flashcards roadmap.

---

## Limitations & Future Enhancements
- Scanned PDFs currently return a clear warning (OCR support planned next).
- Local Grounded Engine uses extractive NLP heuristics; adding a Gemini API key enables richer abstractive phrasing and nuanced distractors.
- SQLite is configured for zero-setup solo hackathon demos; the repository layer in `backend/app/database.py` can be swapped for Supabase/Postgres for multi-user cloud hosting.
