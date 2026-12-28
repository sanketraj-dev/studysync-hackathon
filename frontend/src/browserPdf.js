/**
 * Client-side PDF validation & text extraction powered by Mozilla pdf.js (pdfjs-dist).
 * Runs 100% inside the browser so GitHub Pages can process ANY real text-based PDF
 * without requiring a Python backend server!
 */

import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

const MAX_UPLOAD_MB = 15;
const MAX_UPLOAD_BYTES = MAX_UPLOAD_MB * 1024 * 1024;
const MIN_EXTRACTED_CHARS = 200;
const MAX_LLM_CHARS = 40000;

const IGNORED_HEADINGS = new Set([
  'page', 'table of contents', 'contents', 'references',
  'bibliography', 'index', 'appendix', 'notes', 'summary', 'conclusion',
]);

function makePdfError(code, message, status = 400) {
  const err = new Error(message);
  err.code = code;
  err.status = status;
  return err;
}

function cleanText(raw) {
  return raw
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .replace(/\0/g, '')
    .replace(/([A-Za-z])-\n([a-z])/g, '$1$2')
    .replace(/[ \t]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function normalizeHeading(line) {
  return line
    .replace(/\s+/g, ' ')
    .replace(/^[ .:\-–—\t]+|[ .:\-–—\t]+$/g, '')
    .replace(/^(?:section|unit|chapter|module)\s+\d+[:.\-\s]*/i, '')
    .replace(/^\d+(?:\.\d+){0,2}[.)]?\s+/, '')
    .trim();
}

function cleanTitleFromFilename(filename) {
  const stem = String(filename || 'document.pdf')
    .replace(/\.pdf$/i, '')
    .replace(/[_\-]+/g, ' ')
    .trim();
  if (!stem) return 'Untitled Study Material';
  return stem.replace(/\b\w/g, (c) => c.toUpperCase());
}

function median(values) {
  if (!values.length) return 11;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

function formatCleanPreview(rawText, limit = 2400) {
  const paragraphs = rawText
    .split('\n\n')
    .map((block) =>
      block
        .split('\n')
        .map((ln) => ln.trim())
        .filter(Boolean)
        .join(' '),
    )
    .filter(Boolean);
  const merged = paragraphs.join('\n\n');
  if (merged.length > limit) {
    const cut = merged.slice(0, limit);
    const sp = cut.lastIndexOf(' ');
    return (
      (sp > 200 ? cut.slice(0, sp) : cut) +
      '\n\n... [preview truncated — full extracted text is used for summaries and quizzes]'
    );
  }
  return merged;
}

function groupItemsIntoLines(items) {
  // pdf.js returns positioned text spans with transform [scaleX, skewY, skewX, scaleY, x, y]
  const rows = [];
  for (const item of items) {
    const str = String(item.str || '');
    if (!str.trim() && !item.hasEOL) continue;
    const x = item.transform?.[4] ?? 0;
    const y = item.transform?.[5] ?? 0;
    const size = Math.abs(item.transform?.[3] || item.height || 11);
    const fontName = String(item.fontName || '');

    let row = rows.find((r) => Math.abs(r.y - y) <= Math.max(2.5, size * 0.35));
    if (!row) {
      row = { y, sizeSum: 0, count: 0, spans: [] };
      rows.push(row);
    }
    row.spans.push({ x, str, size, fontName });
    row.sizeSum += size;
    row.count += 1;
  }

  // Sort top-to-bottom (descending PDF y), spans left-to-right (ascending x)
  rows.sort((a, b) => b.y - a.y);
  return rows.map((row) => {
    row.spans.sort((a, b) => a.x - b.x);
    const text = row.spans
      .map((s) => s.str)
      .join(' ')
      .replace(/[ \t]+/g, ' ')
      .trim();
    const avgSize = row.count ? row.sizeSum / row.count : 11;
    const isBold = row.spans.some((s) => /bold|black|heavy|semibold/i.test(s.fontName));
    return { y: row.y, text, size: avgSize, isBold };
  });
}

function extractHeadingsFromLines(allLines) {
  const sizes = allLines.filter((l) => l.text.length >= 4 && l.text.length <= 85).map((l) => l.size);
  const bodySize = median(sizes);
  const headings = [];
  const seen = new Set();

  for (const line of allLines) {
    const t = line.text.trim();
    if (!t || t.length < 4 || t.length > 85) continue;
    if (t.endsWith('.') && !/^\d+\./.test(t)) continue;
    if (/[?!;,]$/.test(t)) continue;
    if ((t.match(/[A-Za-z]/g) || []).length < 4) continue;

    const isProminent =
      line.size >= bodySize + 1.1 || (line.isBold && line.size >= bodySize - 0.1 && t.split(/\s+/).length <= 9);
    const isNumbered = /^(?:chapter|unit|module|section|\d+(?:\.\d+)?[.)])\s+[A-Z]/i.test(t);
    if (!isProminent && !isNumbered) continue;

    const norm = normalizeHeading(t);
    if (!norm || norm.length < 3 || norm.length > 65) continue;
    const low = norm.toLowerCase();
    if (IGNORED_HEADINGS.has(low)) continue;
    if (/^page\s*\d+/i.test(norm)) continue;
    if (/^(https?:\/\/|figure |table |fig\.)/i.test(low)) continue;
    if (!seen.has(low)) {
      seen.add(low);
      headings.push(norm);
    }
  }
  return headings.slice(0, 12);
}

function extractHeadingsFallback(text) {
  const headings = [];
  const seen = new Set();
  for (const raw of text.split('\n')) {
    const line = raw.trim();
    if (!line || line.length < 4 || line.length > 70) continue;
    if (/[.?!,;]$/.test(line)) continue;
    if (/^(?:chapter|unit|section|module|\d+(?:\.\d+)?[.)])\s+/i.test(line)) {
      const norm = normalizeHeading(line);
      const low = norm.toLowerCase();
      if (norm && !IGNORED_HEADINGS.has(low) && !seen.has(low)) {
        seen.add(low);
        headings.push(norm);
      }
    }
  }
  return headings.slice(0, 12);
}

export async function validateAndExtractPdfInBrowser(file) {
  const safeName = String(file?.name || 'upload.pdf').split(/[\\/]/).pop() || 'upload.pdf';
  if (!safeName.toLowerCase().endsWith('.pdf')) {
    throw makePdfError(
      'INVALID_FILE_TYPE',
      'Only PDF (.pdf) files are supported. Please upload a text-based PDF document.',
      400,
    );
  }
  if (!file || file.size === 0) {
    throw makePdfError('EMPTY_FILE', 'The uploaded file is empty (0 bytes). Please choose a valid PDF file.', 400);
  }
  if (file.size > MAX_UPLOAD_BYTES) {
    throw makePdfError(
      'FILE_TOO_LARGE',
      `File exceeds the ${MAX_UPLOAD_MB} MB limit. Please upload a smaller chapter or notes PDF.`,
      413,
    );
  }

  const buffer = await file.arrayBuffer();
  const headerSig = new TextDecoder('latin1').decode(new Uint8Array(buffer, 0, Math.min(1024, buffer.byteLength)));
  if (!headerSig.includes('%PDF-')) {
    throw makePdfError(
      'CORRUPT_PDF',
      'This file does not appear to be a valid PDF document (invalid file signature).',
      400,
    );
  }

  let loadingTask;
  let pdf;
  try {
    loadingTask = pdfjsLib.getDocument({ data: new Uint8Array(buffer) });
    pdf = await loadingTask.promise;
  } catch (err) {
    if (err?.name === 'PasswordException') {
      throw makePdfError(
        'ENCRYPTED_PDF',
        'This PDF is password-protected. Please upload an unlocked, text-based PDF.',
        400,
      );
    }
    throw makePdfError('CORRUPT_PDF', 'Could not open this PDF file. It may be corrupted or unsupported.', 400);
  }

  try {
    const pageCount = pdf.numPages;
    if (!pageCount) {
      throw makePdfError('EMPTY_PDF', 'This PDF contains zero pages.', 400);
    }

    const pageTexts = [];
    const sourcePages = [];
    const allLines = [];
    let imageOps = 0;

    for (let pageNum = 1; pageNum <= pageCount; pageNum++) {
      const page = await pdf.getPage(pageNum);
      const textContent = await page.getTextContent();
      const lines = groupItemsIntoLines(textContent.items || []);
      allLines.push(...lines);

      // Reconstruct paragraph breaks using vertical gaps
      const pageParts = [];
      let prevY = null;
      let prevSize = 11;
      for (const ln of lines) {
        if (!ln.text) continue;
        if (prevY !== null && Math.abs(prevY - ln.y) > Math.max(prevSize, ln.size) * 1.75) {
          pageParts.push('');
        }
        pageParts.push(ln.text);
        prevY = ln.y;
        prevSize = ln.size;
      }
      const cleanedPage = cleanText(pageParts.join('\n'));
      sourcePages.push({ page: pageNum, text: cleanedPage });
      if (cleanedPage) pageTexts.push(cleanedPage);

      // Best-effort check for embedded raster images (scanned PDF detection)
      try {
        const ops = await page.getOperatorList();
        const fnArray = ops?.fnArray || [];
        const paintImg = pdfjsLib.OPS?.paintImageXObject;
        const paintInline = pdfjsLib.OPS?.paintInlineImageXObject;
        for (const fn of fnArray) {
          if (fn === paintImg || fn === paintInline) imageOps++;
        }
      } catch {
        // Skip image op inspection if unsupported
      }
    }

    const fullText = pageTexts.join('\n\n').trim();
    const charCount = fullText.length;
    const wordCount = fullText ? fullText.split(/\s+/).filter(Boolean).length : 0;

    if (charCount < 40 && imageOps > 0) {
      throw makePdfError(
        'SCANNED_PDF',
        'This looks like a scanned or image-only PDF (no selectable text was found). StudySync MVP currently supports text-based PDFs. OCR for scanned notes is planned as a future enhancement.',
        422,
      );
    }

    if (charCount < MIN_EXTRACTED_CHARS) {
      throw makePdfError(
        'INSUFFICIENT_TEXT',
        `Only ${charCount} characters of readable text were extracted (minimum required: ${MIN_EXTRACTED_CHARS}). If this PDF is scanned, please upload a text-based PDF with selectable text.`,
        422,
      );
    }

    const headings = extractHeadingsFromLines(allLines);
    if (headings.length < 2) {
      for (const h of extractHeadingsFallback(fullText)) {
        if (!headings.some((x) => x.toLowerCase() === h.toLowerCase())) headings.push(h);
      }
    }

    let metaTitle = '';
    try {
      const meta = await pdf.getMetadata();
      const rawTitle = String(meta?.info?.Title || '').replace(/\s+/g, ' ').trim();
      if (rawTitle.length >= 4 && rawTitle.length <= 80 && !rawTitle.toLowerCase().startsWith('microsoft word')) {
        metaTitle = rawTitle;
      }
    } catch {
      // Ignore metadata failures
    }

    const title = metaTitle || headings[0] || cleanTitleFromFilename(safeName);
    const warnings = [];
    if (charCount / Math.max(1, pageCount) < 180 && imageOps > 0) {
      warnings.push(
        'Some pages appear image-heavy with little selectable text. Verify that important diagrams or scanned sections are reviewed directly.',
      );
    }
    if (charCount > MAX_LLM_CHARS) {
      warnings.push(
        `This document is quite long (${charCount.toLocaleString()} chars). Summary and quiz generation use the first ${MAX_LLM_CHARS.toLocaleString()} characters to stay fast in your browser.`,
      );
    }

    const trimmedText = charCount > MAX_LLM_CHARS ? fullText.slice(0, MAX_LLM_CHARS) : fullText;
    const topics =
      headings.length > 2 ? headings.filter((h) => h.toLowerCase() !== title.toLowerCase()) : [...headings];

    return {
      filename: safeName,
      title,
      file_size: file.size,
      page_count: pageCount,
      char_count: charCount,
      word_count: wordCount,
      extracted_text: trimmedText,
      source_pages: sourcePages,
      extracted_preview: formatCleanPreview(fullText),
      headings: headings.slice(0, 12),
      topics_detected: (topics.length ? topics : [title]).slice(0, 8),
      warnings,
      is_sample: false,
    };
  } finally {
    try {
      if (typeof loadingTask?.destroy === 'function') {
        await loadingTask.destroy();
      } else if (typeof pdf?.destroy === 'function') {
        await pdf.destroy();
      }
    } catch {
      // Ignore cleanup errors so extraction results or validation errors are never masked
    }
  }
}
