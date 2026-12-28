import React, { useMemo, useState } from 'react';
import SourceExcerpt from './SourceExcerpt';
import ConceptDiagram from './ConceptDiagram';
import {
  AlertTriangle,
  ArrowRight,
  BookOpenCheck,
  ChevronDown,
  ChevronUp,
  FileText,
  Info,
  Loader2,
  RefreshCw,
  Search,
  Sparkles,
} from 'lucide-react';

export default function SummaryView({
  document,
  summary,
  busySummary,
  busyQuiz,
  onRegenerateSummary,
  onStartQuiz,
  numQuestions,
  onChangeNumQuestions,
}) {
  const [termQuery, setTermQuery] = useState('');
  const [showRawText, setShowRawText] = useState(false);

  const filteredTerms = useMemo(() => {
    const terms = summary?.key_terms || [];
    if (!termQuery.trim()) return terms;
    const q = termQuery.toLowerCase();
    return terms.filter(
      (t) =>
        t.term.toLowerCase().includes(q) ||
        t.definition.toLowerCase().includes(q) ||
        t.topic.toLowerCase().includes(q),
    );
  }, [summary, termQuery]);

  if (busySummary && !summary) {
    return (
      <div className="card loading-box">
        <Loader2 size={32} className="spin" color="#2563eb" />
        <h3>Generating structured summary...</h3>
        <p className="muted">
          Extracting section headings, key concepts, and grounded glossary definitions from your PDF.
        </p>
      </div>
    );
  }

  return (
    <div className="stack-md">
      {/* Document Stats */}
      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-label">Pages Extracted</div>
          <div className="stat-value">{document.page_count}</div>
          <div className="stat-sub" title={document.filename}>{document.filename}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Readable Words</div>
          <div className="stat-value">{document.word_count.toLocaleString()}</div>
          <div className="stat-sub">{document.char_count.toLocaleString()} characters</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Topics Identified</div>
          <div className="stat-value">{summary?.topics?.length || document.topics_detected?.length || 1}</div>
          <div className="stat-sub">Mapped to quiz tags</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Key Terms</div>
          <div className="stat-value">{summary?.key_terms?.length || 0}</div>
          <div className="stat-sub">Grounded definitions</div>
        </div>
      </div>

      {/* Extraction Warnings */}
      {document.warnings?.length > 0 &&
        document.warnings.map((w, idx) => (
          <div key={idx} className="alert alert-warning">
            <AlertTriangle size={18} />
            <div>{w}</div>
          </div>
        ))}

      {/* Fallback Notice */}
      {summary?.fallback_note && (
        <div className="alert alert-warning">
          <Info size={18} />
          <div>
            <strong>Fallback mode active:</strong> {summary.fallback_note}
          </div>
        </div>
      )}

      {/* Executive Summary Header Card */}
      <section className="card">
        <div className="card-header">
          <div style={{ flex: 1, minWidth: 240 }}>
            <div className="row" style={{ marginBottom: 8 }}>
              <span className="badge badge-primary">
                <Sparkles size={12} />
                {summary?.engine_mode === 'gemini' ? 'Gemini AI Summary' : 'Grounded Local Summary'}
              </span>
              {document.is_sample && <span className="badge badge-neutral">Demo Sample PDF</span>}
            </div>
            <h2 style={{ fontSize: '1.45rem' }}>{summary?.title || document.title}</h2>
          </div>

          <div className="row">
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              disabled={busySummary}
              onClick={onRegenerateSummary}
            >
              {busySummary ? <Loader2 size={14} className="spin" /> : <RefreshCw size={14} />}
              Refresh Summary
            </button>
          </div>
        </div>

        <div className="small muted" style={{ fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 6 }}>
          Executive Summary
        </div>
        <p style={{ fontSize: '0.97rem', color: '#1e293b', lineHeight: 1.65 }}>
          {summary?.executive_summary}
        </p>

        {summary?.topics?.length > 0 && (
          <div className="row" style={{ marginTop: 16 }}>
            <span className="small muted" style={{ fontWeight: 600 }}>
              Detected Topics:
            </span>
            {summary.topics.map((topic) => (
              <span key={topic} className="badge badge-neutral">
                {topic}
              </span>
            ))}
          </div>
        )}
      </section>

      {/* CTA Banner to Start Practice Quiz */}
      <section
        className="card card-compact"
        style={{
          background: 'linear-gradient(135deg, #eff6ff 0%, #f8fafc 100%)',
          borderColor: '#bfdbfe',
        }}
      >
        <div className="row" style={{ justifyContent: 'space-between' }}>
          <div>
            <h3 style={{ fontSize: '1.05rem', color: '#0f1e36' }}>Ready to test what you understood?</h3>
            <p className="muted small">
              StudySync generates validated MCQs tagged by topic so we can pinpoint where to revise next.
            </p>
          </div>
          <div className="row">
            <label className="row small muted" style={{ fontWeight: 600, gap: 6 }}>
              Questions:
              <select
                className="input-field"
                style={{ width: 76, padding: '6px 8px' }}
                value={numQuestions}
                onChange={(e) => onChangeNumQuestions(Number(e.target.value))}
              >
                <option value={5}>5</option>
                <option value={8}>8</option>
                <option value={10}>10</option>
                <option value={12}>12</option>
              </select>
            </label>
            <button
              type="button"
              className="btn btn-primary"
              disabled={busyQuiz}
              onClick={() => onStartQuiz(false)}
            >
              {busyQuiz ? <Loader2 size={16} className="spin" /> : <BookOpenCheck size={16} />}
              {busyQuiz ? 'Building Quiz...' : 'Generate & Start Quiz'}
              {!busyQuiz && <ArrowRight size={16} />}
            </button>
          </div>
        </div>
      </section>

      <ConceptDiagram key={document.id + ':' + (summary?.created_at || '')} summary={summary} pages={document.source_pages} />

      {/* Structured Sections */}
      {summary?.sections?.length > 0 && (
        <section className="stack-sm">
          <h3 style={{ fontSize: '1.08rem' }}>Structured Chapter Breakdown</h3>
          <div className="summary-grid">
            {summary.sections.map((sec, idx) => (
              <article key={`${sec.heading}-${idx}`} className="section-card">
                <h3>
                  <span
                    style={{
                      width: 24,
                      height: 24,
                      borderRadius: 6,
                      background: '#eff6ff',
                      color: '#2563eb',
                      display: 'grid',
                      placeItems: 'center',
                      fontSize: '0.78rem',
                      fontWeight: 700,
                      flexShrink: 0,
                    }}
                  >
                    {idx + 1}
                  </span>
                  {sec.heading}
                </h3>
                <p className="section-overview">{sec.overview}</p>
                <ul className="bullet-list">
                  {sec.key_points.map((pt, pIdx) => (
                    <li key={pIdx}>{pt}</li>
                  ))}
                </ul>
                <SourceExcerpt excerpt={sec.source_excerpt} pages={document.source_pages} />
              </article>
            ))}
          </div>
        </section>
      )}

      {/* Key Terms Glossary */}
      {summary?.key_terms?.length > 0 && (
        <section className="card">
          <div className="card-header">
            <div>
              <h3 style={{ fontSize: '1.08rem' }}>Key Terms &amp; Definitions</h3>
              <p className="muted small">Extracted directly from your uploaded document.</p>
            </div>
            <div style={{ position: 'relative', minWidth: 220 }}>
              <Search
                size={15}
                style={{
                  position: 'absolute',
                  left: 10,
                  top: '50%',
                  transform: 'translateY(-50%)',
                  color: '#64748b',
                }}
              />
              <input
                type="text"
                className="input-field"
                style={{ paddingLeft: 32, paddingTop: 7, paddingBottom: 7 }}
                placeholder="Filter terms..."
                value={termQuery}
                onChange={(e) => setTermQuery(e.target.value)}
              />
            </div>
          </div>
          {filteredTerms.length > 0 ? (
            <div className="glossary-grid">
              {filteredTerms.map((kt, idx) => (
                <div key={`${kt.term}-${idx}`} className="glossary-card">
                  <div className="glossary-term">
                    <span>{kt.term}</span>
                    <span className="badge badge-neutral" style={{ fontSize: '0.68rem', padding: '2px 7px' }}>
                      {kt.topic}
                    </span>
                  </div>
                  <p className="glossary-def">{kt.definition}</p>
                </div>
              ))}
            </div>
          ) : (
            <p className="muted small">No terms match &ldquo;{termQuery}&rdquo;.</p>
          )}
        </section>
      )}

      {/* Raw Extracted Text Preview Toggle */}
      <section className="card card-compact">
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          style={{ width: '100%', justifyContent: 'space-between' }}
          onClick={() => setShowRawText((v) => !v)}
        >
          <span className="row" style={{ gap: 8 }}>
            <FileText size={15} />
            Inspect Extracted PDF Text Preview
          </span>
          {showRawText ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
        </button>
        {showRawText && <pre className="mono-preview" style={{ marginTop: 12 }}>{document.extracted_preview}</pre>}
      </section>

      {/* Responsible AI Disclaimer */}
      <div className="alert alert-info">
        <Info size={16} />
        <span className="small">{summary?.disclaimer}</span>
      </div>
    </div>
  );
}
