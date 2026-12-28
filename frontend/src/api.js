/**
 * StudySync API Client
 * Communicates strictly with our FastAPI backend (/api/*).
 * Zero AI API keys or secrets ever exist in frontend code.
 */

const API_BASE = '/api';

async function request(path, options = {}) {
  const res = await fetch(`${API_BASE}${path}`, options);
  const contentType = res.headers.get('content-type') || '';
  const data = contentType.includes('application/json') ? await res.json() : await res.text();

  if (!res.ok) {
    const message =
      (data && typeof data === 'object' && (data.detail || data.message)) ||
      (typeof data === 'string' && data) ||
      `Request failed (${res.status})`;
    const error = new Error(message);
    error.status = res.status;
    error.code = data && typeof data === 'object' ? data.error : undefined;
    throw error;
  }
  return data;
}

export const api = {
  getHealth: () => request('/health'),

  listDocuments: () => request('/documents'),

  getDocument: (docId) => request(`/documents/${docId}`),

  uploadPdf: (file) => {
    const formData = new FormData();
    formData.append('file', file);
    return request('/documents/upload', {
      method: 'POST',
      body: formData,
    });
  },

  loadSample: (sampleId) =>
    request(`/documents/sample/${encodeURIComponent(sampleId)}`, {
      method: 'POST',
    }),

  deleteDocument: (docId) =>
    request(`/documents/${docId}`, {
      method: 'DELETE',
    }),

  generateSummary: (docId, forceRegenerate = false) =>
    request(`/documents/${docId}/summary?force_regenerate=${forceRegenerate}`, {
      method: 'POST',
    }),

  getSummary: (docId) => request(`/documents/${docId}/summary`),

  generateQuiz: (docId, { numQuestions = 8, forceRegenerate = false } = {}) =>
    request(`/documents/${docId}/quiz`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        num_questions: numQuestions,
        force_regenerate: forceRegenerate,
      }),
    }),

  generateFocusedQuiz: (docId, { topics = null, numQuestions = 6, attemptId = null } = {}) =>
    request(`/documents/${docId}/quiz/focused`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        topics,
        num_questions: numQuestions,
        attempt_id: attemptId,
      }),
    }),

  listQuizzes: (docId) => request(`/documents/${docId}/quizzes`),

  getQuiz: (quizId) => request(`/quizzes/${quizId}`),

  submitQuiz: (quizId, answers) =>
    request(`/quizzes/${quizId}/submit`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ answers }),
    }),

  getAttempt: (attemptId) => request(`/attempts/${attemptId}`),

  getProgress: (docId) => request(`/documents/${docId}/progress`),

  generateStudyPlan: (docId, { examDate, dailyMinutes }) =>
    request(`/documents/${docId}/study-plan`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        exam_date: examDate,
        daily_minutes: dailyMinutes,
      }),
    }),
};
