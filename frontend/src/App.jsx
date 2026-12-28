import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  Calendar,
  Check,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  FolderOpen,
  GraduationCap,
  Plus,
  Trash2,
  TrendingUp,
} from 'lucide-react';
import { api } from './api';
import UploadView from './components/UploadView';
import SummaryView from './components/SummaryView';
import QuizView from './components/QuizView';
import ResultsView from './components/ResultsView';
import ProgressView from './components/ProgressView';
import StudyPlannerView from './components/StudyPlannerView';
import LearningLab from './components/LearningLab';
import DemoGuide from './components/DemoGuide';

const STEPS = [
  { id: 'upload', label: 'Upload PDF' },
  { id: 'summary', label: 'Summary' },
  { id: 'quiz', label: 'Practice Quiz' },
  { id: 'results', label: 'Weak Topics' },
  { id: 'progress', label: 'Progress' },
  { id: 'planner', label: 'Study Plan' },
  { id: 'lab', label: 'Coach & Cards' },
];

const VALID_VIEWS = new Set(STEPS.map((s) => s.id));

function readUrlState() {
  const params = new URLSearchParams(window.location.search);
  const docId = params.get('doc') || null;
  const rawTab = params.get('tab') || '';
  const tab = VALID_VIEWS.has(rawTab) ? rawTab : docId ? 'summary' : 'upload';
  return { docId, tab };
}

function pushUrlState(docId, tab, replace = false) {
  const params = new URLSearchParams();
  if (docId) params.set('doc', docId);
  if (tab && tab !== 'upload') params.set('tab', tab);
  const qs = params.toString();
  const nextUrl = qs ? `${window.location.pathname}?${qs}` : window.location.pathname;
  const currentUrl = `${window.location.pathname}${window.location.search}`;
  if (nextUrl === currentUrl) return;
  if (replace) window.history.replaceState({ docId, tab }, '', nextUrl);
  else window.history.pushState({ docId, tab }, '', nextUrl);
}

function scoreClass(pct) {
  if (pct >= 80) return 'strong';
  if (pct >= 60) return 'review';
  return 'needs_focus';
}

export default function App() {
  const [health, setHealth] = useState(null);
  const [documents, setDocuments] = useState([]);
  const [activeDoc, setActiveDoc] = useState(null);
  const [summary, setSummary] = useState(null);
  const [activeQuiz, setActiveQuiz] = useState(null);
  const [activeAttempt, setActiveAttempt] = useState(null);
  const [progress, setProgress] = useState(null);
  const [studyPlansByDoc, setStudyPlansByDoc] = useState({});

  const [view, setView] = useState('upload');
  const [numQuestions, setNumQuestions] = useState(8);
  const [mobileLibOpen, setMobileLibOpen] = useState(false);

  const [busyUpload, setBusyUpload] = useState(false);
  const [busySummary, setBusySummary] = useState(false);
  const [busyQuiz, setBusyQuiz] = useState(false);
  const [busySubmit, setBusySubmit] = useState(false);
  const [busyPlan, setBusyPlan] = useState(false);

  const [uploadError, setUploadError] = useState(null);
  const [bannerError, setBannerError] = useState(null);
  const [plannerError, setPlannerError] = useState(null);
  const [deleteConfirm, setDeleteConfirm] = useState(false);
  const [demoDocId, setDemoDocId] = useState(null);
  const [storageWarning, setStorageWarning] = useState(false);

  useEffect(() => {
    const warn = () => setStorageWarning(true);
    window.addEventListener('studysync-storage-warning', warn);
    return () => window.removeEventListener('studysync-storage-warning', warn);
  }, []);

  const studyPlan = activeDoc ? studyPlansByDoc[activeDoc.id] || null : null;

  const refreshDocuments = useCallback(async () => {
    try {
      const list = await api.listDocuments();
      setDocuments(list);
      return list;
    } catch {
      return [];
    }
  }, []);

  const loadDocumentWorkspace = useCallback(
    async (docId, targetView = 'summary', { skipUrlPush = false, replaceUrl = false } = {}) => {
      setBannerError(null);
      setPlannerError(null);
      setActiveQuiz(null);
      setActiveAttempt(null);
      setSummary(null);
      setProgress(null);
      setDeleteConfirm(false);
      setMobileLibOpen(false);

      try {
        const doc = await api.getDocument(docId);
        setActiveDoc(doc);
        const safeView = targetView === 'upload' ? 'summary' : targetView;
        setView(safeView);
        if (!skipUrlPush) pushUrlState(docId, safeView, replaceUrl);

        setBusySummary(true);
        const [sumRes, progRes] = await Promise.allSettled([
          api.generateSummary(docId, false),
          api.getProgress(docId),
        ]);

        if (sumRes.status === 'fulfilled') {
          setSummary(sumRes.value);
        } else {
          setBannerError(sumRes.reason?.message || 'Could not load summary.');
        }

        if (progRes.status === 'fulfilled') {
          setProgress(progRes.value);
          if (safeView === 'lab' && progRes.value.attempts?.length > 0) {
            const latestAtt = await api.getAttempt(progRes.value.attempts[0].attempt_id).catch(() => null);
            if (latestAtt) setActiveAttempt(latestAtt);
          }
          if (progRes.value.attempts?.length > 0 && safeView === 'results') {
            const latestAtt = await api.getAttempt(progRes.value.attempts[0].attempt_id);
            setActiveAttempt(latestAtt);
          } else if (safeView === 'results') {
            setView('summary');
            pushUrlState(docId, 'summary', true);
          }
        } else {
          setProgress(null);
        }

        if (safeView === 'quiz') {
          try {
            const quiz = await api.generateQuiz(docId, { numQuestions: 8, forceRegenerate: false });
            setActiveQuiz(quiz);
          } catch {
            setView('summary');
            pushUrlState(docId, 'summary', true);
          }
        }
      } catch (err) {
        setActiveDoc(null);
        setView('upload');
        pushUrlState(null, 'upload', true);
        setBannerError(err.message || 'Failed to open document.');
      } finally {
        setBusySummary(false);
      }
    },
    [],
  );

  // Hydrate initial state from URL so page refreshes preserve document + active tab
  useEffect(() => {
    api.getHealth().then(setHealth).catch(() => {});
    refreshDocuments().then((list) => {
      const { docId, tab } = readUrlState();
      if (docId && list.some((d) => d.id === docId)) {
        loadDocumentWorkspace(docId, tab, { skipUrlPush: true });
      } else if (docId) {
        pushUrlState(null, 'upload', true);
      }
    });
  }, [refreshDocuments, loadDocumentWorkspace]);

  // Support browser Back / Forward navigation natively
  useEffect(() => {
    const onPopState = () => {
      const { docId, tab } = readUrlState();
      if (!docId || tab === 'upload') {
        setView('upload');
        return;
      }
      if (activeDoc?.id === docId) {
        setView(tab);
      } else {
        loadDocumentWorkspace(docId, tab, { skipUrlPush: true });
      }
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, [activeDoc?.id, loadDocumentWorkspace]);

  const navigateView = (docId, nextView) => {
    setView(nextView);
    pushUrlState(docId, nextView);
  };

  const handleUploadFile = async (file) => {
    setUploadError(null);
    setBannerError(null);
    setBusyUpload(true);
    try {
      const doc = await api.uploadPdf(file);
      await refreshDocuments();
      await loadDocumentWorkspace(doc.id, 'summary');
      await refreshDocuments();
    } catch (err) {
      setUploadError({ code: err.code, message: err.message });
    } finally {
      setBusyUpload(false);
    }
  };

  const handleLoadSample = async (sampleId) => {
    setUploadError(null);
    setBannerError(null);
    setBusyUpload(true);
    try {
      const doc = await api.loadSample(sampleId);
      await refreshDocuments();
      await loadDocumentWorkspace(doc.id, 'summary');
      await refreshDocuments();
      return doc;
    } catch (err) {
      setUploadError({ code: err.code, message: err.message });
    } finally {
      setBusyUpload(false);
    }
  };

  const startJudgeDemo = async () => {
    const doc = await handleLoadSample('computer-networks');
    if (doc) setDemoDocId(doc.id);
  };

  const handleRegenerateSummary = async () => {
    if (!activeDoc) return;
    setBannerError(null);
    setBusySummary(true);
    try {
      const fresh = await api.generateSummary(activeDoc.id, true);
      setSummary(fresh);
    } catch (err) {
      setBannerError(err.message || 'Failed to regenerate summary.');
    } finally {
      setBusySummary(false);
    }
  };

  const handleStartQuiz = async (forceRegenerate = false) => {
    if (!activeDoc) return;
    setBannerError(null);
    setBusyQuiz(true);
    try {
      const quiz = await api.generateQuiz(activeDoc.id, {
        numQuestions,
        forceRegenerate,
      });
      setActiveQuiz(quiz);
      navigateView(activeDoc.id, 'quiz');
      await refreshDocuments();
    } catch (err) {
      setBannerError(err.message || 'Could not generate quiz.');
    } finally {
      setBusyQuiz(false);
    }
  };

  const handleStartFocusedQuiz = async (topics, attemptId = null) => {
    if (!activeDoc) return;
    setBannerError(null);
    setBusyQuiz(true);
    try {
      const quiz = await api.generateFocusedQuiz(activeDoc.id, {
        topics: topics && topics.length > 0 ? topics : null,
        numQuestions: Math.min(8, Math.max(3, (topics?.length || 1) * 2)),
        attemptId,
      });
      setActiveQuiz(quiz);
      navigateView(activeDoc.id, 'quiz');
      await refreshDocuments();
    } catch (err) {
      setBannerError(err.message || 'Could not create focused re-quiz.');
    } finally {
      setBusyQuiz(false);
    }
  };

  const handleSubmitQuiz = async (quizId, answers) => {
    setBannerError(null);
    setBusySubmit(true);
    try {
      const result = await api.submitQuiz(quizId, answers);
      setActiveAttempt(result);
      const prog = await api.getProgress(result.document_id).catch(() => null);
      if (prog) setProgress(prog);
      navigateView(result.document_id, 'results');
      await refreshDocuments();
    } catch (err) {
      setBannerError(err.message || 'Failed to submit quiz.');
    } finally {
      setBusySubmit(false);
    }
  };

  const handleOpenAttempt = async (attemptId) => {
    setBannerError(null);
    try {
      const att = await api.getAttempt(attemptId);
      setActiveAttempt(att);
      navigateView(att.document_id, 'results');
    } catch (err) {
      setBannerError(err.message || 'Could not load quiz attempt.');
    }
  };

  const handleGeneratePlan = async ({ examDate, dailyMinutes }) => {
    if (!activeDoc) return;
    setPlannerError(null);
    setBusyPlan(true);
    try {
      const plan = await api.generateStudyPlan(activeDoc.id, { examDate, dailyMinutes });
      setStudyPlansByDoc((prev) => ({ ...prev, [activeDoc.id]: plan }));
    } catch (err) {
      setPlannerError(err.message || 'Could not generate study plan.');
    } finally {
      setBusyPlan(false);
    }
  };

  const handleDeleteActiveDoc = async () => {
    if (!activeDoc) return;
    const deletedId = activeDoc.id;
    try {
      await api.deleteDocument(deletedId);
      try { localStorage.removeItem('studysync_cards_' + deletedId); } catch { /* unavailable */ }
      try { localStorage.removeItem('studysync_plan_done_' + deletedId); } catch { /* unavailable */ }
      setDeleteConfirm(false);
      setActiveDoc(null);
      setSummary(null);
      setActiveQuiz(null);
      setActiveAttempt(null);
      setProgress(null);
      setStudyPlansByDoc((prev) => {
        const next = { ...prev };
        delete next[deletedId];
        return next;
      });
      navigateView(null, 'upload');
      await refreshDocuments();
    } catch (err) {
      setBannerError(err.message || 'Failed to delete document.');
    }
  };

  const handleStepClick = async (stepId) => {
    setBannerError(null);
    if (stepId === 'upload') {
      setUploadError(null);
      navigateView(activeDoc?.id || null, 'upload');
      return;
    }
    if (!activeDoc) return;
    if (stepId === 'summary') {
      navigateView(activeDoc.id, 'summary');
    } else if (stepId === 'quiz') {
      if (activeQuiz) navigateView(activeDoc.id, 'quiz');
      else await handleStartQuiz(false);
    } else if (stepId === 'results') {
      if (activeAttempt) {
        navigateView(activeDoc.id, 'results');
      } else if (progress?.attempts?.length > 0) {
        await handleOpenAttempt(progress.attempts[0].attempt_id);
      }
    } else if (stepId === 'progress') {
      const prog = await api.getProgress(activeDoc.id).catch(() => null);
      if (prog) setProgress(prog);
      navigateView(activeDoc.id, 'progress');
    } else if (stepId === 'planner') {
      navigateView(activeDoc.id, 'planner');
    } else if (stepId === 'lab') {
      if (!activeAttempt && progress?.attempts?.length) {
        const latest = await api.getAttempt(progress.attempts[0].attempt_id).catch(() => null);
        if (latest) setActiveAttempt(latest);
      }
      navigateView(activeDoc.id, 'lab');
    }
  };

  const isStepDisabled = (stepId) => {
    if (stepId === 'upload') return false;
    if (!activeDoc) return true;
    if (stepId === 'results') return !activeAttempt && !(progress?.attempts?.length > 0);
    return false;
  };

  const isStepDone = (stepId) => {
    if (stepId === 'upload') return Boolean(activeDoc);
    if (stepId === 'summary') return Boolean(summary);
    if (stepId === 'quiz') return Boolean(progress?.total_attempts > 0);
    if (stepId === 'results') return Boolean(progress?.total_attempts > 0);
    if (stepId === 'progress') return Boolean(progress?.total_attempts >= 2);
    if (stepId === 'planner') return Boolean(studyPlan);
    return false;
  };

  const showSidebar = documents.length > 0 || Boolean(activeDoc);

  return (
    <div className="app-shell">
      {/* Top Bar */}
      <header className="topbar">
        <div className="topbar-inner">
          <button
            type="button"
            className="brand"
            onClick={() => {
              setUploadError(null);
              navigateView(activeDoc?.id || null, 'upload');
            }}
          >
            <span className="brand-mark">
              <GraduationCap size={21} color="#ffffff" />
            </span>
            <div>
              <div className="brand-title">StudySync</div>
              <div className="brand-subtitle">AI-Powered Personal Learning Assistant</div>
            </div>
          </button>

          <div className="topbar-right">
            <span
              className="engine-badge"
              title={
                health?.ai_mode === 'gemini'
                  ? `Backend connected to ${health.gemini_model}`
                  : health?.ai_mode === 'browser'
                    ? 'Running PDF.js extraction and grounded quiz generation right in your browser (zero server required). Run the FastAPI backend locally to add Gemini AI.'
                    : 'Running offline grounded NLP engine (set GEMINI_API_KEY in backend/.env for live Gemini AI)'
              }
            >
              <span className={`engine-dot ${health?.ai_mode === 'gemini' ? '' : 'local'}`} />
              <span className="engine-badge-text">
                {health?.ai_mode === 'gemini'
                  ? `Gemini AI (${health.gemini_model})`
                  : health?.ai_mode === 'browser'
                    ? 'Browser Engine (PDF.js)'
                    : 'Local Grounded Engine'}
              </span>
            </span>

            {activeDoc && (
              <>
                <button
                  type="button"
                  className="topbar-btn"
                  onClick={() => {
                    setUploadError(null);
                    navigateView(activeDoc.id, 'upload');
                  }}
                >
                  <Plus size={14} />
                  New PDF
                </button>
                <button
                  type="button"
                  className="topbar-btn danger"
                  onClick={() => setDeleteConfirm(true)}
                  title="Permanently delete this document and all associated quiz history"
                >
                  <Trash2 size={14} />
                  Delete
                </button>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Learning Loop Stepper */}
      <nav className="stepper-bar" aria-label="Learning workflow">
        <div className="stepper-inner">
          {STEPS.map((step, idx) => {
            const active = view === step.id;
            const done = isStepDone(step.id);
            const disabled = isStepDisabled(step.id);
            return (
              <React.Fragment key={step.id}>
                <button
                  type="button"
                  className={`step-btn ${active ? 'active' : ''} ${done && !active ? 'done' : ''}`}
                  disabled={disabled}
                  onClick={() => handleStepClick(step.id)}
                >
                  <span className="step-index">
                    {done && !active ? <Check size={12} /> : idx + 1}
                  </span>
                  {step.label}
                </button>
                {idx < STEPS.length - 1 && <ChevronRight size={14} className="step-chevron" />}
              </React.Fragment>
            );
          })}
        </div>
      </nav>

      {/* Workspace Body */}
      <div className={`workspace-container ${showSidebar ? '' : 'no-sidebar'}`}>
        {showSidebar && (
          <aside className="sidebar" aria-label="Uploaded study documents">
            {/* Mobile collapsible toggle */}
            <button
              type="button"
              className="btn btn-secondary btn-sm mobile-library-toggle"
              onClick={() => setMobileLibOpen((v) => !v)}
              aria-expanded={mobileLibOpen}
            >
              <span className="row" style={{ gap: 7, flexWrap: 'nowrap', minWidth: 0 }}>
                <FolderOpen size={14} />
                <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {activeDoc ? activeDoc.title : `Study Library (${documents.length})`}
                </span>
              </span>
              {mobileLibOpen ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
            </button>

            <div className="sidebar-header sidebar-desktop-header">
              <span className="sidebar-title row" style={{ gap: 6 }}>
                <FolderOpen size={14} /> Study Library ({documents.length})
              </span>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                style={{ padding: '4px 8px', fontSize: '0.72rem' }}
                onClick={() => {
                  setUploadError(null);
                  navigateView(activeDoc?.id || null, 'upload');
                }}
              >
                <Plus size={12} /> Add
              </button>
            </div>

            <div className={`sidebar-body ${mobileLibOpen ? 'open' : ''}`}>
              <div className="sidebar-list">
                {documents.length === 0 ? (
                  <p className="sidebar-empty">No documents uploaded yet.</p>
                ) : (
                  documents.map((doc) => {
                    const isActive = activeDoc?.id === doc.id;
                    return (
                      <button
                        key={doc.id}
                        type="button"
                        className={`doc-item ${isActive ? 'active' : ''}`}
                        onClick={() => loadDocumentWorkspace(doc.id, 'summary')}
                      >
                        <div className="doc-item-title">{doc.title}</div>
                        <div className="doc-item-meta">
                          <span>
                            {doc.page_count}p · {doc.attempt_count} quiz{doc.attempt_count === 1 ? '' : 'zes'}
                          </span>
                          {doc.latest_percentage !== null && doc.latest_percentage !== undefined && (
                            <span className={`doc-item-score ${scoreClass(doc.latest_percentage)}`}>
                              {Number.isInteger(Number(doc.latest_percentage))
                                ? `${doc.latest_percentage}%`
                                : `${Number(doc.latest_percentage).toFixed(1)}%`}
                            </span>
                          )}
                        </div>
                      </button>
                    );
                  })
                )}
              </div>

              {activeDoc && (
                <div
                  style={{
                    marginTop: 14,
                    paddingTop: 12,
                    borderTop: '1px solid var(--border)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 6,
                  }}
                >
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    style={{ justifyContent: 'flex-start' }}
                    onClick={() => {
                      setMobileLibOpen(false);
                      handleStepClick('summary');
                    }}
                  >
                    <BookOpen size={14} /> Summary &amp; Terms
                  </button>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    style={{ justifyContent: 'flex-start' }}
                    onClick={() => {
                      setMobileLibOpen(false);
                      handleStepClick('progress');
                    }}
                  >
                    <TrendingUp size={14} /> Progress History
                  </button>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    style={{ justifyContent: 'flex-start' }}
                    onClick={() => {
                      setMobileLibOpen(false);
                      handleStepClick('planner');
                    }}
                  >
                    <Calendar size={14} /> Revision Planner
                  </button>
                </div>
              )}
            </div>
          </aside>
        )}

        <main className="main-content">
          {storageWarning && <div className="alert alert-warning" role="alert">
            Browser storage is full or unavailable. Some changes may not persist. Free space and retry.
            <button className="btn btn-secondary btn-sm" onClick={() => setStorageWarning(false)}>Dismiss</button>
          </div>}
          {(busyUpload || busySummary || busyQuiz || busySubmit || busyPlan) &&
            <div className="activity-status" role="status"><span className="activity-pulse" />
              {busySummary ? 'Preparing grounded summary' : busyUpload ? 'Reading and validating your PDF' :
                busyQuiz ? 'Preparing practice questions' : busySubmit ? 'Scoring your answers' : 'Building your study plan'}
            </div>}
          {demoDocId && activeDoc?.id === demoDocId && view !== 'upload' &&
            <DemoGuide view={view} attempt={activeAttempt} busy={busyQuiz}
              onNext={(step) => handleStepClick(step)}
              onFocus={() => handleStartFocusedQuiz(
                (activeAttempt?.weak_topics?.length ? activeAttempt.weak_topics : activeAttempt?.topic_breakdown || []).map((t) => t.topic),
                activeAttempt?.attempt_id)}
              onExit={() => setDemoDocId(null)} />}
          {deleteConfirm && activeDoc && (
            <div className="alert alert-danger" role="alertdialog" aria-label="Confirm deletion">
              <AlertCircle size={18} />
              <div style={{ flex: 1 }}>
                <strong>Delete &ldquo;{activeDoc.title}&rdquo;?</strong>
                <div className="small" style={{ marginTop: 2 }}>
                  This permanently removes the extracted text, summary, quizzes, and all attempt
                  history from StudySync&apos;s database.
                </div>
              </div>
              <div className="row">
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => setDeleteConfirm(false)}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  className="btn btn-danger btn-sm"
                  onClick={handleDeleteActiveDoc}
                >
                  <Trash2 size={14} />
                  Confirm Delete
                </button>
              </div>
            </div>
          )}

          {bannerError && (
            <div className="alert alert-danger" role="alert">
              <AlertCircle size={18} />
              <div style={{ flex: 1 }}>{bannerError}</div>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => setBannerError(null)}
              >
                Dismiss
              </button>
            </div>
          )}

          {view === 'upload' && (
            <UploadView
              onStartDemo={startJudgeDemo}
              onUploadFile={handleUploadFile}
              onLoadSample={handleLoadSample}
              busy={busyUpload}
              error={uploadError}
              onClearError={() => setUploadError(null)}
              samplesAvailable={health?.samples_available || []}
            />
          )}

          {view === 'summary' && activeDoc && (
            <SummaryView
              document={activeDoc}
              summary={summary}
              busySummary={busySummary}
              busyQuiz={busyQuiz}
              onRegenerateSummary={handleRegenerateSummary}
              onStartQuiz={handleStartQuiz}
              numQuestions={numQuestions}
              onChangeNumQuestions={setNumQuestions}
            />
          )}

          {view === 'quiz' && (
            <QuizView
              quiz={activeQuiz}
              busySubmit={busySubmit}
              busyRegenerate={busyQuiz}
              onSubmitQuiz={handleSubmitQuiz}
              onGenerateNewQuiz={() => handleStartQuiz(true)}
            />
          )}

          {view === 'results' && (
            <ResultsView
              attempt={activeAttempt}
              sourcePages={activeDoc?.source_pages}
              busyFocusedQuiz={busyQuiz}
              onStartFocusedQuiz={handleStartFocusedQuiz}
              onViewProgress={() => handleStepClick('progress')}
              onOpenPlanner={() => handleStepClick('planner')}
            />
          )}

          {view === 'progress' && (
            <ProgressView
              progress={progress}
              busyFocusedQuiz={busyQuiz}
              onOpenAttempt={handleOpenAttempt}
              onStartFocusedQuiz={(topics) => handleStartFocusedQuiz(topics)}
              onStartQuiz={() => handleStartQuiz(false)}
            />
          )}

          {view === 'planner' && (
            <StudyPlannerView
              key={activeDoc?.id || 'none'}
              documentId={activeDoc?.id}
              studyPlan={studyPlan}
              busyPlan={busyPlan}
              error={plannerError}
              onGeneratePlan={handleGeneratePlan}
            />
          )}
          {view === 'lab' && activeDoc && <LearningLab key={activeDoc.id}
            documentId={activeDoc.id} summary={summary} attempt={activeAttempt}
            useGemini={health?.ai_mode === 'gemini'} pages={activeDoc.source_pages} />}
        </main>
      </div>

      <footer className="footer">
        StudySync — Hackathon MVP · Upload → Understand → Practice → Identify Gaps → Revise ·
        Recommendations are study guidance, not formal diagnoses.
      </footer>
    </div>
  );
}
