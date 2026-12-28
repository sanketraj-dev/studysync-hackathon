import React, { useRef, useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  FileWarning,
  Loader2,
  ShieldCheck,
  Sparkles,
  Target,
  UploadCloud,
} from 'lucide-react';

export default function UploadView({
  onUploadFile,
  onLoadSample,
  onStartDemo,
  busy,
  error,
  onClearError,
  samplesAvailable = [],
}) {
  const fileInputRef = useRef(null);
  const [dragging, setDragging] = useState(false);

  const handleFiles = (files) => {
    if (!files || !files.length || busy) return;
    onUploadFile(files[0]);
  };

  const onDrop = (e) => {
    e.preventDefault();
    setDragging(false);
    handleFiles(e.dataTransfer.files);
  };

  return (
    <div className="stack-md">
      <section className="hero-banner showcase-hero">
        <div className="hero-content">
        <div className="hero-kicker">
          <Sparkles size={13} />
          AI &amp; Intelligent Systems Track
        </div>
        <h1>Turn your PDF notes into a personalized learning loop.</h1>
        <p>
          Upload any text-based chapter or handout. StudySync extracts structured concepts,
          generates a grounded summary and practice quiz, pinpoints weaker topics from your
          results, and builds a targeted re-quiz and revision plan.
        </p>
        <div className="hero-loop" aria-label="StudySync learning loop">
          <span className="hero-loop-pill">1. Upload PDF</span>
          <span className="hero-loop-pill">2. Understand Summary</span>
          <span className="hero-loop-pill">3. Practice Quiz</span>
          <span className="hero-loop-pill">4. Identify Gaps</span>
          <span className="hero-loop-pill">5. Focused Re-Quiz</span>
        </div>
        <button className="btn demo-cta" disabled={busy} onClick={onStartDemo}>Launch judge walkthrough <span aria-hidden="true">→</span></button>
        </div>
        <div className="hero-visual" aria-hidden="true">
          <div className="visual-window"><div className="visual-top"><i/><i/><i/><span>Learning overview</span></div>
            <div className="visual-body"><div className="visual-label">Topic mastery</div>
              <div className="visual-bars"><span/><span/><span/><span/><span/><span/><span/></div>
              <div className="visual-line"/><div className="visual-line short"/>
            </div>
          </div>
          <div className="visual-float"><Target size={18}/> Adaptive practice</div>
        </div>
      </section>

      {error && (
        <div className="alert alert-danger" role="alert">
          <AlertCircle size={18} />
          <div style={{ flex: 1 }}>
            <strong>{error.code === 'SCANNED_PDF' ? 'Scanned / Image-Only PDF Detected' : 'Could not process PDF'}</strong>
            <div style={{ marginTop: 4 }}>{error.message}</div>
          </div>
          {onClearError && (
            <button type="button" className="btn btn-secondary btn-sm" onClick={onClearError}>
              Dismiss
            </button>
          )}
        </div>
      )}

      <section className="card">
        <input
          ref={fileInputRef}
          type="file"
          accept=".pdf,application/pdf"
          style={{ display: 'none' }}
          onChange={(e) => {
            handleFiles(e.target.files);
            e.target.value = '';
          }}
        />
        <div
          className={`dropzone ${dragging ? 'dragging' : ''}`}
          role="button"
          tabIndex={0}
          aria-label="Upload a PDF study document"
          onClick={() => !busy && fileInputRef.current?.click()}
          onKeyDown={(e) => {
            if ((e.key === 'Enter' || e.key === ' ') && !busy) {
              e.preventDefault();
              fileInputRef.current?.click();
            }
          }}
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={onDrop}
        >
          <div className="dropzone-icon">
            {busy ? <Loader2 size={28} className="spin" /> : <UploadCloud size={28} />}
          </div>
          <h3>{busy ? 'Extracting & validating PDF text...' : 'Drop your PDF notes here'}</h3>
          <p>
            Text-based PDFs up to 15 MB. We validate file signatures, page count, and selectable
            text automatically.
          </p>
          <button
            type="button"
            className="btn btn-primary"
            disabled={busy}
            onClick={(e) => {
              e.stopPropagation();
              fileInputRef.current?.click();
            }}
          >
            {busy ? <Loader2 size={16} className="spin" /> : <UploadCloud size={16} />}
            {busy ? 'Processing...' : 'Choose PDF File'}
          </button>
        </div>

        {(samplesAvailable.length > 0 || true) && (
          <div className="sample-bar">
            <div>
              <strong style={{ fontSize: '0.9rem' }}>Quick Demo Material</strong>
              <p className="muted small">
                Try the complete workflow instantly with our prepared Computer Networks chapter, or
                test StudySync&apos;s scanned-PDF warning.
              </p>
            </div>
            <div className="row">
              <button
                type="button"
                className="btn btn-navy btn-sm"
                disabled={busy}
                onClick={() => onLoadSample('computer-networks')}
              >
                <BookOpen size={15} />
                Load Sample Chapter
              </button>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                disabled={busy}
                onClick={() => onLoadSample('scanned-demo')}
              >
                <FileWarning size={15} />
                Test Scanned PDF Warning
              </button>
            </div>
          </div>
        )}
      </section>

      <section className="feature-grid">
        <div className="feature-card">
          <div className="feature-icon">
            <BookOpen size={20} />
          </div>
          <h4>Grounded Summaries</h4>
          <p>
            Structured headings, bullet takeaways, key terms, and verbatim source excerpts drawn
            directly from your uploaded PDF.
          </p>
        </div>
        <div className="feature-card">
          <div className="feature-icon" style={{ background: '#ecfdf5', color: '#059669' }}>
            <Target size={20} />
          </div>
          <h4>Deterministic Scoring</h4>
          <p>
            Every quiz uses four unique options and deterministic scoring in the active learning engine.
          </p>
        </div>
        <div className="feature-card">
          <div className="feature-icon" style={{ background: '#fffbeb', color: '#d97706' }}>
            <Sparkles size={20} />
          </div>
          <h4>Weakness-Based Re-Quiz</h4>
          <p>
            Identifies lower-accuracy topics, generates a focused follow-up quiz, compares progress
            over time, and builds a study plan.
          </p>
        </div>
      </section>

      <div className="alert alert-info">
        <ShieldCheck size={18} />
        <div>
          <strong>Privacy &amp; Responsible AI:</strong> API keys remain strictly on the backend.
          Do not upload confidential or copyrighted material without permission. You can permanently
          delete any uploaded document and its quiz history at any time.
        </div>
      </div>
    </div>
  );
}
