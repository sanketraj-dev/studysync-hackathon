"""PDF validation and text extraction powered by PyMuPDF (fitz)."""
from __future__ import annotations

import re
import statistics
from pathlib import Path
from typing import Any

import pymupdf as fitz  # PyMuPDF

from .config import settings


class PDFValidationError(Exception):
    """Raised when an uploaded file fails validation or cannot yield usable text."""

    def __init__(self, code: str, message: str, status_code: int = 400) -> None:
        super().__init__(message)
        self.code = code
        self.message = message
        self.status_code = status_code


_NUMBERED_HEADING_RE = re.compile(
    r"^(?:chapter\s+\d+[:.\-\s]*|\d+(?:\.\d+){0,2}[.)\s]+)?([A-Z][A-Za-z0-9\s,&/\-()]{2,65})$"
)
_IGNORED_HEADINGS = {
    "page",
    "table of contents",
    "contents",
    "references",
    "bibliography",
    "index",
    "appendix",
    "notes",
    "summary",
    "conclusion",
}


def _clean_text(raw: str) -> str:
    text = raw.replace("\r\n", "\n").replace("\r", "\n").replace("\x00", "")
    # Rejoin hyphenated line breaks like "compu-\nter"
    text = re.sub(r"([A-Za-z])-\n([a-z])", r"\1\2", text)
    # Collapse excessive spaces while preserving paragraph breaks
    text = re.sub(r"[ \t]+", " ", text)
    text = re.sub(r"\n{3,}", "\n\n", text)
    return text.strip()


def _clean_title_from_filename(filename: str) -> str:
    stem = Path(filename).stem
    stem = re.sub(r"[_\-]+", " ", stem).strip()
    return stem.title() if stem else "Untitled Study Material"


def _normalize_heading(line: str) -> str:
    cleaned = re.sub(r"\s+", " ", line).strip(" .:-–—\t")
    cleaned = re.sub(r"^(?:section|unit|chapter|module)\s+\d+[:.\-\s]*", "", cleaned, flags=re.I).strip()
    cleaned = re.sub(r"^\d+(?:\.\d+){0,2}[.)]?\s+", "", cleaned).strip()
    return cleaned


def _extract_headings_from_doc(doc: fitz.Document) -> list[str]:
    """Detect section headings using font size/weight cues and fallback regex."""
    font_sizes: list[float] = []
    candidates: list[tuple[str, float, bool]] = []

    for page in doc:
        page_dict = page.get_text("dict")
        for block in page_dict.get("blocks", []):
            if block.get("type") != 0:
                continue
            for line in block.get("lines", []):
                spans = line.get("spans", [])
                if not spans:
                    continue
                line_text = "".join(span.get("text", "") for span in spans).strip()
                if not line_text or len(line_text) < 4 or len(line_text) > 85:
                    continue
                avg_size = sum(float(s.get("size", 11)) for s in spans) / len(spans)
                is_bold = any(
                    bool(s.get("flags", 0) & 16) or "bold" in str(s.get("font", "")).lower()
                    for s in spans
                )
                font_sizes.append(avg_size)
                candidates.append((line_text, avg_size, is_bold))

    body_size = statistics.median(font_sizes) if font_sizes else 11.0
    headings: list[str] = []
    seen: set[str] = set()

    for line_text, size, is_bold in candidates:
        # Exclude sentences ending with periods (unless numbered short heading)
        if line_text.endswith(".") and not re.match(r"^\d+\.", line_text):
            continue
        if line_text.endswith(("?", "!", ";", ",")):
            continue
        if sum(c.isalpha() for c in line_text) < 4:
            continue

        is_prominent = size >= body_size + 1.1 or (is_bold and size >= body_size - 0.1 and len(line_text.split()) <= 9)
        is_numbered = bool(re.match(r"^(?:chapter|unit|module|section|\d+(?:\.\d+)?[.)])\s+[A-Z]", line_text, re.I))
        if not (is_prominent or is_numbered):
            continue

        normalized = _normalize_heading(line_text)
        if not normalized or len(normalized) < 3 or len(normalized) > 65:
            continue
        if normalized.lower() in _IGNORED_HEADINGS:
            continue
        if re.match(r"^page\s*\d+", normalized, re.I):
            continue
        if normalized.lower().startswith(("http://", "https://", "figure ", "table ", "fig.")):
            continue
        if normalized.lower() not in seen:
            seen.add(normalized.lower())
            headings.append(normalized)

    return headings[:12]


def _extract_headings_from_text(text: str) -> list[str]:
    headings: list[str] = []
    seen: set[str] = set()
    for raw_line in text.splitlines():
        line = raw_line.strip()
        if not line or len(line) < 4 or len(line) > 70:
            continue
        if line.endswith((".", "?", "!", ",", ";")):
            continue
        if re.match(r"^(?:chapter|unit|section|module|\d+(?:\.\d+)?[.)])\s+", line, re.I):
            normalized = _normalize_heading(line)
            if normalized and normalized.lower() not in _IGNORED_HEADINGS and normalized.lower() not in seen:
                seen.add(normalized.lower())
                headings.append(normalized)
    return headings[:12]


def validate_and_extract_pdf(filename: str, content: bytes) -> dict[str, Any]:
    """Validate uploaded PDF bytes and extract structured text and metadata."""
    safe_name = Path(filename or "document.pdf").name
    if not safe_name.lower().endswith(".pdf"):
        raise PDFValidationError(
            code="INVALID_FILE_TYPE",
            message="Only PDF (.pdf) files are supported. Please upload a text-based PDF document.",
            status_code=400,
        )

    if not content or len(content) == 0:
        raise PDFValidationError(
            code="EMPTY_FILE",
            message="The uploaded file is empty (0 bytes). Please choose a valid PDF file.",
            status_code=400,
        )

    if len(content) > settings.max_upload_bytes:
        raise PDFValidationError(
            code="FILE_TOO_LARGE",
            message=f"File exceeds the {settings.max_upload_mb} MB limit. Please upload a smaller chapter or notes PDF.",
            status_code=413,
        )

    # Check PDF magic bytes to reject spoofed non-PDF files renamed to .pdf
    header_window = content[:1024]
    if b"%PDF-" not in header_window:
        raise PDFValidationError(
            code="CORRUPT_PDF",
            message="This file does not appear to be a valid PDF document (invalid file signature).",
            status_code=400,
        )

    try:
        doc = fitz.open(stream=content, filetype="pdf")
    except Exception as exc:
        raise PDFValidationError(
            code="CORRUPT_PDF",
            message="Could not open this PDF file. It may be corrupted or unsupported.",
            status_code=400,
        ) from exc

    try:
        if doc.is_encrypted:
            raise PDFValidationError(
                code="ENCRYPTED_PDF",
                message="This PDF is password-protected. Please upload an unlocked, text-based PDF.",
                status_code=400,
            )

        page_count = doc.page_count
        if page_count == 0:
            raise PDFValidationError(
                code="EMPTY_PDF",
                message="This PDF contains zero pages.",
                status_code=400,
            )

        pages: list[dict[str, Any]] = []
        total_images = 0
        combined_parts: list[str] = []

        for idx, page in enumerate(doc, start=1):
            page_text = _clean_text(page.get_text("text") or "")
            total_images += len(page.get_images(full=False))
            pages.append(
                {
                    "page": idx,
                    "char_count": len(page_text),
                    "text": page_text,
                }
            )
            if page_text:
                combined_parts.append(page_text)

        full_text = "\n\n".join(combined_parts).strip()
        char_count = len(full_text)
        word_count = len(full_text.split())

        if char_count < 40 and total_images > 0:
            raise PDFValidationError(
                code="SCANNED_PDF",
                message=(
                    "This looks like a scanned or image-only PDF (no selectable text was found). "
                    "StudySync MVP currently supports text-based PDFs. OCR for scanned notes is planned as a future enhancement."
                ),
                status_code=422,
            )

        if char_count < settings.min_extracted_chars:
            raise PDFValidationError(
                code="INSUFFICIENT_TEXT",
                message=(
                    f"Only {char_count} characters of readable text were extracted "
                    f"(minimum required: {settings.min_extracted_chars}). "
                    "If this PDF is scanned, please upload a text-based PDF with selectable text."
                ),
                status_code=422,
            )

        headings = _extract_headings_from_doc(doc)
        if len(headings) < 2:
            fallback_headings = _extract_headings_from_text(full_text)
            for h in fallback_headings:
                if h.lower() not in {x.lower() for x in headings}:
                    headings.append(h)

        # Clean document title: prefer PDF metadata title if meaningful, else filename
        meta_title = (doc.metadata or {}).get("title") or ""
        meta_title = re.sub(r"\s+", " ", meta_title).strip()
        if meta_title and 4 <= len(meta_title) <= 80 and not meta_title.lower().startswith("microsoft word"):
            title = meta_title
        elif headings:
            title = headings[0]
        else:
            title = _clean_title_from_filename(safe_name)

        # Build helpful quality warnings
        warnings: list[str] = []
        avg_chars_per_page = char_count / max(1, page_count)
        if avg_chars_per_page < 180 and total_images > 0:
            warnings.append(
                "Some pages appear image-heavy with little selectable text. Verify that important diagrams or scanned sections are reviewed directly."
            )
        if char_count > settings.max_llm_chars:
            warnings.append(
                f"This document is quite long ({char_count:,} chars). Summary and quiz generation use the first {settings.max_llm_chars:,} characters to stay fast and reliable."
            )

        # Topic list: skip document title if it duplicates the first heading when we have multiple
        topics = [h for h in headings if h.lower() != title.lower()] if len(headings) > 2 else list(headings)
        if not topics:
            topics = [title]

        return {
            "filename": safe_name,
            "title": title,
            "file_size": len(content),
            "page_count": page_count,
            "char_count": char_count,
            "word_count": word_count,
            "extracted_text": full_text,
            "pages": pages,
            "headings": headings[:12],
            "topics": topics[:8],
            "warnings": warnings,
        }
    finally:
        doc.close()
