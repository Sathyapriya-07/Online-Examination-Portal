import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  PlusCircle,
  FileText,
  ShieldAlert,
  CheckCircle2,
  ClipboardList,
  Trash2,
  Pencil,
  Award,
  Lock,
  RefreshCw,
} from 'lucide-react';
import { apiRequest } from '../api/client';
import { useAuth } from '../context/AuthContext';

const EMPTY_EXAM_FORM = {
  title: '',
  subject: '',
  durationMinutes: 30,
};

const EMPTY_QUESTION_FORM = {
  text: '',
  optionA: '',
  optionB: '',
  optionC: '',
  optionD: '',
  correctIndex: 0,
  marks: 5,
};

function formatEventLabel(eventType) {
  if (eventType === 'NO_FACE') return 'No Face Visible';
  if (eventType === 'MULTIPLE_FACES') return 'Multiple Faces Detected';
  return eventType;
}

export default function AdminDashboard() {
  const { token, user, authReady } = useAuth();
  const [activeTab, setActiveTab] = useState('exams');
  const [exams, setExams] = useState([]);
  const [results, setResults] = useState([]);
  const [alerts, setAlerts] = useState([]);
  const [selectedExamId, setSelectedExamId] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');

  const [examForm, setExamForm] = useState(EMPTY_EXAM_FORM);
  const [editingExamId, setEditingExamId] = useState(null);

  const [questionForm, setQuestionForm] = useState(EMPTY_QUESTION_FORM);
  const [editingQuestionId, setEditingQuestionId] = useState(null);

  const loadAdminData = useCallback(async () => {
    if (!token || user?.role !== 'admin') return;
    setLoading(true);
    setError('');
    try {
      const [examsRes, resultsRes, alertsRes] = await Promise.all([
        apiRequest('/exams/admin/all', { token }),
        apiRequest('/results', { token }),
        apiRequest('/proctoring/alerts', { token }),
      ]);
      const list = examsRes.exams || [];
      setExams(list);
      setResults(resultsRes.results || []);
      setAlerts(alertsRes.alerts || []);
      if (list.length > 0) {
        setSelectedExamId((prev) => prev || list[0].id);
      }
    } catch (err) {
      setError(err.message || 'Failed to load admin data.');
    } finally {
      setLoading(false);
    }
  }, [token, user]);

  useEffect(() => {
    if (!authReady) return;
    if (!token || user?.role !== 'admin') {
      setLoading(false);
      return;
    }
    loadAdminData();
  }, [authReady, loadAdminData, token, user]);

  if (!authReady) {
    return (
      <div className="container section">
        <div className="card">Checking session...</div>
      </div>
    );
  }

  if (!token || user?.role !== 'admin') {
    return (
      <div className="auth-wrapper">
        <div className="auth-card" style={{ textAlign: 'center' }}>
          <span className="badge badge-warning" style={{ marginBottom: '12px' }}>
            Administrator Access
          </span>
          <h1 style={{ margin: '0 0 8px', fontSize: '1.45rem' }}>Admin Sign In Required</h1>
          <p style={{ margin: '0 0 22px', color: 'var(--text-secondary)', fontSize: '0.94rem' }}>
            Please sign in with administrator credentials to create exams, manage questions, and
            review proctoring alerts.
          </p>
          <Link to="/admin/login" className="btn btn-primary">
            <Lock size={16} />
            Go to Admin Login
          </Link>
        </div>
      </div>
    );
  }

  const handleSaveExam = async (e) => {
    e.preventDefault();
    setError('');
    setFeedback('');

    try {
      if (editingExamId) {
        const data = await apiRequest(`/exams/${editingExamId}`, {
          method: 'PUT',
          token,
          body: {
            title: examForm.title.trim(),
            subject: examForm.subject.trim(),
            durationMinutes: Number(examForm.durationMinutes),
          },
        });
        setExams((prev) => prev.map((item) => (item.id === editingExamId ? data.exam : item)));
        setEditingExamId(null);
        setExamForm(EMPTY_EXAM_FORM);
        setFeedback(`Updated exam "${data.exam.title}".`);
      } else {
        const data = await apiRequest('/exams', {
          method: 'POST',
          token,
          body: {
            title: examForm.title.trim(),
            subject: examForm.subject.trim(),
            durationMinutes: Number(examForm.durationMinutes),
          },
        });
        setExams((prev) => [data.exam, ...prev]);
        setSelectedExamId(data.exam.id);
        setExamForm(EMPTY_EXAM_FORM);
        setFeedback(`Created exam "${data.exam.title}" in MongoDB.`);
      }
    } catch (err) {
      setError(err.message || 'Could not save exam.');
    }
  };

  const handleStartEditExam = (exam) => {
    setEditingExamId(exam.id);
    setExamForm({
      title: exam.title,
      subject: exam.subject,
      durationMinutes: exam.durationMinutes,
    });
  };

  const handleDeleteExam = async (examId, title) => {
    setError('');
    setFeedback('');
    try {
      await apiRequest(`/exams/${examId}`, { method: 'DELETE', token });
      const remaining = exams.filter((ex) => ex.id !== examId);
      setExams(remaining);
      if (selectedExamId === examId) {
        setSelectedExamId(remaining[0]?.id || '');
      }
      setFeedback(`Deleted exam "${title}".`);
    } catch (err) {
      setError(err.message || 'Could not delete exam.');
    }
  };

  const handleSaveQuestion = async (e) => {
    e.preventDefault();
    if (!selectedExamId) {
      setError('Please create or select an exam first.');
      return;
    }

    setError('');
    setFeedback('');
    const payload = {
      text: questionForm.text.trim(),
      options: [
        questionForm.optionA.trim(),
        questionForm.optionB.trim(),
        questionForm.optionC.trim(),
        questionForm.optionD.trim(),
      ],
      correctIndex: Number(questionForm.correctIndex),
      marks: Number(questionForm.marks) || 5,
    };

    try {
      const path = editingQuestionId
        ? `/exams/${selectedExamId}/questions/${editingQuestionId}`
        : `/exams/${selectedExamId}/questions`;
      const method = editingQuestionId ? 'PUT' : 'POST';

      const data = await apiRequest(path, { method, token, body: payload });
      setExams((prev) => prev.map((ex) => (ex.id === selectedExamId ? data.exam : ex)));
      setQuestionForm(EMPTY_QUESTION_FORM);
      setEditingQuestionId(null);
      setFeedback(
        editingQuestionId ? 'Question updated in MongoDB.' : 'Question added to exam in MongoDB.'
      );
    } catch (err) {
      setError(err.message || 'Could not save question.');
    }
  };

  const handleStartEditQuestion = (q) => {
    setEditingQuestionId(q.id);
    setQuestionForm({
      text: q.text,
      optionA: q.options[0] || '',
      optionB: q.options[1] || '',
      optionC: q.options[2] || '',
      optionD: q.options[3] || '',
      correctIndex: q.correctIndex,
      marks: q.marks,
    });
  };

  const handleDeleteQuestion = async (questionId) => {
    setError('');
    setFeedback('');
    try {
      const data = await apiRequest(`/exams/${selectedExamId}/questions/${questionId}`, {
        method: 'DELETE',
        token,
      });
      setExams((prev) => prev.map((ex) => (ex.id === selectedExamId ? data.exam : ex)));
      setFeedback('Question removed from exam.');
    } catch (err) {
      setError(err.message || 'Could not delete question.');
    }
  };

  const handleUpdateAlertReview = async (alertId, reviewStatus) => {
    setError('');
    try {
      const data = await apiRequest(`/proctoring/alerts/${alertId}/review`, {
        method: 'PATCH',
        token,
        body: { reviewStatus },
      });
      setAlerts((prev) => prev.map((a) => (a.id === alertId ? data.alert : a)));
    } catch (err) {
      setError(err.message || 'Failed to update alert status.');
    }
  };

  const totalQuestions = exams.reduce((acc, ex) => acc + ex.questions.length, 0);
  const selectedExam = exams.find((ex) => ex.id === selectedExamId) || null;
  const pendingReviewCount = alerts.filter((a) => a.reviewStatus === 'Needs Review').length;

  return (
    <div className="container section">
      <div className="page-header">
        <div>
          <span className="badge badge-warning" style={{ marginBottom: '8px' }}>
            Admin Console
          </span>
          <h1 style={{ margin: 0, fontSize: '1.8rem' }}>Examination &amp; Proctoring Control</h1>
          <p style={{ margin: '4px 0 0', color: 'var(--text-secondary)' }}>
            Create, update, and delete exams, manage questions, and review proctoring alerts.
          </p>
        </div>

        <div className="tabs">
          <button
            type="button"
            className={`tab-btn ${activeTab === 'exams' ? 'active' : ''}`}
            onClick={() => setActiveTab('exams')}
          >
            Exams &amp; Questions
          </button>
          <button
            type="button"
            className={`tab-btn ${activeTab === 'results' ? 'active' : ''}`}
            onClick={() => setActiveTab('results')}
          >
            Student Results ({results.length})
          </button>
          <button
            type="button"
            className={`tab-btn ${activeTab === 'alerts' ? 'active' : ''}`}
            onClick={() => setActiveTab('alerts')}
          >
            Proctoring Alerts ({alerts.length})
          </button>
        </div>
      </div>

      <div className="grid-4" style={{ marginBottom: '28px' }}>
        <div className="stat-card">
          <div>
            <div className="stat-label">Active Exams</div>
            <div className="stat-value">{exams.length}</div>
          </div>
          <div className="feature-icon" style={{ margin: 0 }}>
            <FileText size={20} />
          </div>
        </div>

        <div className="stat-card">
          <div>
            <div className="stat-label">Total Questions</div>
            <div className="stat-value">{totalQuestions}</div>
          </div>
          <div className="feature-icon" style={{ margin: 0 }}>
            <ClipboardList size={20} />
          </div>
        </div>

        <div className="stat-card">
          <div>
            <div className="stat-label">Submissions</div>
            <div className="stat-value">{results.length}</div>
          </div>
          <div className="feature-icon" style={{ margin: 0 }}>
            <Award size={20} />
          </div>
        </div>

        <div className="stat-card">
          <div>
            <div className="stat-label">Alerts Needing Review</div>
            <div className="stat-value">{pendingReviewCount}</div>
          </div>
          <div className="feature-icon" style={{ margin: 0 }}>
            <ShieldAlert size={20} />
          </div>
        </div>
      </div>

      {error && (
        <div
          className="card"
          style={{
            marginBottom: '20px',
            padding: '14px 18px',
            background: 'var(--danger-soft)',
            borderColor: '#fecaca',
            color: 'var(--danger)',
            fontWeight: 600,
          }}
        >
          {error}
        </div>
      )}

      {feedback && (
        <div
          className="card"
          style={{
            marginBottom: '20px',
            padding: '14px 18px',
            background: 'var(--success-soft)',
            borderColor: '#a7f3d0',
            display: 'flex',
            alignItems: 'center',
            gap: '10px',
            color: 'var(--success)',
            fontWeight: 600,
          }}
        >
          <CheckCircle2 size={18} />
          {feedback}
        </div>
      )}

      {loading ? (
        <div className="card">Loading admin console data...</div>
      ) : activeTab === 'exams' ? (
        <div style={{ display: 'grid', gap: '24px' }}>
          <div className="grid-2">
            <div className="card">
              <h2 style={{ margin: '0 0 16px', fontSize: '1.15rem' }}>
                {editingExamId ? 'Update Exam' : 'Create New Exam'}
              </h2>
              <form onSubmit={handleSaveExam}>
                <div className="form-group">
                  <label className="form-label" htmlFor="exam-title">
                    Exam Title
                  </label>
                  <input
                    id="exam-title"
                    className="form-input"
                    placeholder="e.g., Computer Networks Final"
                    value={examForm.title}
                    onChange={(e) => setExamForm((p) => ({ ...p, title: e.target.value }))}
                  />
                </div>
                <div className="grid-2">
                  <div className="form-group">
                    <label className="form-label" htmlFor="exam-subject">
                      Subject
                    </label>
                    <input
                      id="exam-subject"
                      className="form-input"
                      placeholder="e.g., Networking"
                      value={examForm.subject}
                      onChange={(e) => setExamForm((p) => ({ ...p, subject: e.target.value }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label" htmlFor="exam-duration">
                      Duration (minutes)
                    </label>
                    <input
                      id="exam-duration"
                      type="number"
                      min="1"
                      className="form-input"
                      value={examForm.durationMinutes}
                      onChange={(e) =>
                        setExamForm((p) => ({ ...p, durationMinutes: e.target.value }))
                      }
                    />
                  </div>
                </div>
                <div style={{ display: 'flex', gap: '10px' }}>
                  <button type="submit" className="btn btn-primary">
                    <PlusCircle size={16} />
                    {editingExamId ? 'Save Changes' : 'Create Exam'}
                  </button>
                  {editingExamId && (
                    <button
                      type="button"
                      className="btn btn-secondary"
                      onClick={() => {
                        setEditingExamId(null);
                        setExamForm(EMPTY_EXAM_FORM);
                      }}
                    >
                      Cancel
                    </button>
                  )}
                </div>
              </form>
            </div>

            <div className="card">
              <h2 style={{ margin: '0 0 16px', fontSize: '1.15rem' }}>
                {editingQuestionId ? 'Edit Question' : 'Add Question to Exam'}
              </h2>
              <form onSubmit={handleSaveQuestion}>
                <div className="form-group">
                  <label className="form-label" htmlFor="target-exam">
                    Select Exam
                  </label>
                  <select
                    id="target-exam"
                    className="form-select"
                    value={selectedExamId}
                    onChange={(e) => {
                      setSelectedExamId(e.target.value);
                      setEditingQuestionId(null);
                      setQuestionForm(EMPTY_QUESTION_FORM);
                    }}
                  >
                    {exams.length === 0 && <option value="">No exams available</option>}
                    {exams.map((ex) => (
                      <option key={ex.id} value={ex.id}>
                        {ex.title} ({ex.questions.length} Qs)
                      </option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="q-text">
                    Question Text
                  </label>
                  <input
                    id="q-text"
                    className="form-input"
                    placeholder="Enter question..."
                    value={questionForm.text}
                    onChange={(e) => setQuestionForm((p) => ({ ...p, text: e.target.value }))}
                  />
                </div>

                <div className="grid-2">
                  <div className="form-group">
                    <input
                      className="form-input"
                      placeholder="Option A"
                      value={questionForm.optionA}
                      onChange={(e) => setQuestionForm((p) => ({ ...p, optionA: e.target.value }))}
                    />
                  </div>
                  <div className="form-group">
                    <input
                      className="form-input"
                      placeholder="Option B"
                      value={questionForm.optionB}
                      onChange={(e) => setQuestionForm((p) => ({ ...p, optionB: e.target.value }))}
                    />
                  </div>
                  <div className="form-group">
                    <input
                      className="form-input"
                      placeholder="Option C"
                      value={questionForm.optionC}
                      onChange={(e) => setQuestionForm((p) => ({ ...p, optionC: e.target.value }))}
                    />
                  </div>
                  <div className="form-group">
                    <input
                      className="form-input"
                      placeholder="Option D"
                      value={questionForm.optionD}
                      onChange={(e) => setQuestionForm((p) => ({ ...p, optionD: e.target.value }))}
                    />
                  </div>
                </div>

                <div className="grid-2">
                  <div className="form-group">
                    <label className="form-label" htmlFor="correct-opt">
                      Correct Answer
                    </label>
                    <select
                      id="correct-opt"
                      className="form-select"
                      value={questionForm.correctIndex}
                      onChange={(e) =>
                        setQuestionForm((p) => ({ ...p, correctIndex: e.target.value }))
                      }
                    >
                      <option value={0}>Option A</option>
                      <option value={1}>Option B</option>
                      <option value={2}>Option C</option>
                      <option value={3}>Option D</option>
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label" htmlFor="q-marks">
                      Marks
                    </label>
                    <input
                      id="q-marks"
                      type="number"
                      min="1"
                      className="form-input"
                      value={questionForm.marks}
                      onChange={(e) => setQuestionForm((p) => ({ ...p, marks: e.target.value }))}
                    />
                  </div>
                </div>

                <div style={{ display: 'flex', gap: '10px' }}>
                  <button type="submit" className="btn btn-primary" disabled={!selectedExamId}>
                    <PlusCircle size={16} />
                    {editingQuestionId ? 'Update Question' : 'Add Question'}
                  </button>
                  {editingQuestionId && (
                    <button
                      type="button"
                      className="btn btn-secondary"
                      onClick={() => {
                        setEditingQuestionId(null);
                        setQuestionForm(EMPTY_QUESTION_FORM);
                      }}
                    >
                      Cancel
                    </button>
                  )}
                </div>
              </form>
            </div>
          </div>

          <div className="card">
            <h2 style={{ margin: '0 0 16px', fontSize: '1.15rem' }}>Configured Exams</h2>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Exam Title</th>
                    <th>Subject</th>
                    <th>Duration</th>
                    <th>Questions</th>
                    <th>Total Marks</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {exams.map((ex) => (
                    <tr key={ex.id}>
                      <td style={{ fontWeight: 600 }}>{ex.title}</td>
                      <td>{ex.subject}</td>
                      <td>{ex.durationMinutes} mins</td>
                      <td>{ex.questions.length}</td>
                      <td>{ex.totalMarks}</td>
                      <td>
                        <div style={{ display: 'flex', gap: '8px' }}>
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            onClick={() => setSelectedExamId(ex.id)}
                          >
                            Manage Qs
                          </button>
                          <button
                            type="button"
                            className="btn btn-ghost btn-sm"
                            onClick={() => handleStartEditExam(ex)}
                            title="Edit Exam"
                          >
                            <Pencil size={15} />
                          </button>
                          <button
                            type="button"
                            className="btn btn-ghost btn-sm"
                            onClick={() => handleDeleteExam(ex.id, ex.title)}
                            title="Delete Exam"
                            style={{ color: 'var(--danger)' }}
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {selectedExam && (
            <div className="card">
              <h2 style={{ margin: '0 0 16px', fontSize: '1.15rem' }}>
                Questions in &ldquo;{selectedExam.title}&rdquo; ({selectedExam.questions.length})
              </h2>
              {selectedExam.questions.length === 0 ? (
                <p style={{ margin: 0, color: 'var(--text-secondary)' }}>
                  No questions added to this exam yet. Use the form above to add questions.
                </p>
              ) : (
                <div className="table-wrap">
                  <table>
                    <thead>
                      <tr>
                        <th>#</th>
                        <th>Question</th>
                        <th>Correct Option</th>
                        <th>Marks</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {selectedExam.questions.map((q, index) => (
                        <tr key={q.id}>
                          <td>{index + 1}</td>
                          <td style={{ fontWeight: 500 }}>{q.text}</td>
                          <td>
                            <span className="badge badge-success">
                              {['A', 'B', 'C', 'D'][q.correctIndex]}: {q.options[q.correctIndex]}
                            </span>
                          </td>
                          <td>{q.marks}</td>
                          <td>
                            <div style={{ display: 'flex', gap: '8px' }}>
                              <button
                                type="button"
                                className="btn btn-ghost btn-sm"
                                onClick={() => handleStartEditQuestion(q)}
                                title="Edit Question"
                              >
                                <Pencil size={15} />
                              </button>
                              <button
                                type="button"
                                className="btn btn-ghost btn-sm"
                                onClick={() => handleDeleteQuestion(q.id)}
                                title="Delete Question"
                                style={{ color: 'var(--danger)' }}
                              >
                                <Trash2 size={15} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
        </div>
      ) : activeTab === 'results' ? (
        <div className="card">
          <h2 style={{ margin: '0 0 16px', fontSize: '1.15rem' }}>
            Student Exam Submissions (MongoDB)
          </h2>
          {results.length === 0 ? (
            <p style={{ margin: 0, color: 'var(--text-secondary)' }}>
              No students have submitted exams yet.
            </p>
          ) : (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Student</th>
                    <th>Roll No</th>
                    <th>Exam</th>
                    <th>Score</th>
                    <th>Percentage</th>
                    <th>Proctor Flags</th>
                    <th>Status</th>
                    <th>Submitted</th>
                  </tr>
                </thead>
                <tbody>
                  {results.map((r) => (
                    <tr key={r.id}>
                      <td style={{ fontWeight: 600 }}>{r.studentName}</td>
                      <td>{r.rollNumber || '—'}</td>
                      <td>{r.examTitle}</td>
                      <td>
                        {r.score} / {r.totalMarks}
                      </td>
                      <td>{r.percentage}%</td>
                      <td>{r.alertsCount ?? 0}</td>
                      <td>
                        <span className={`badge ${r.passed ? 'badge-success' : 'badge-danger'}`}>
                          {r.passed ? 'Passed' : 'Failed'}
                        </span>
                      </td>
                      <td>{new Date(r.submittedAt).toLocaleString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      ) : (
        <div className="card">
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '12px',
              marginBottom: '12px',
            }}
          >
            <div>
              <h2 style={{ margin: '0 0 4px', fontSize: '1.15rem' }}>
                Proctoring Activity Alerts (OpenCV + MongoDB)
              </h2>
              <p style={{ margin: 0, fontSize: '0.86rem', color: 'var(--text-secondary)' }}>
                Alerts indicate potential anomalies for human review — they are never treated as
                confirmed cheating automatically.
              </p>
            </div>
            <button type="button" className="btn btn-secondary btn-sm" onClick={loadAdminData}>
              <RefreshCw size={14} />
              Refresh Alerts
            </button>
          </div>

          {alerts.length === 0 ? (
            <p style={{ margin: '12px 0 0', color: 'var(--text-secondary)' }}>
              No proctoring alerts have been recorded yet.
            </p>
          ) : (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Student</th>
                    <th>Exam</th>
                    <th>Event</th>
                    <th>Severity</th>
                    <th>Timestamp</th>
                    <th>Review Status</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {alerts.map((alert) => (
                    <tr key={alert.id}>
                      <td>
                        <div style={{ fontWeight: 600 }}>{alert.studentName}</div>
                        {alert.rollNumber && (
                          <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                            {alert.rollNumber}
                          </div>
                        )}
                      </td>
                      <td>{alert.examTitle}</td>
                      <td>
                        <div>{formatEventLabel(alert.eventType)}</div>
                        <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                          Faces detected: {alert.faceCount}
                        </div>
                      </td>
                      <td>
                        <span
                          className={`badge ${
                            alert.severity === 'High' ? 'badge-danger' : 'badge-warning'
                          }`}
                        >
                          {alert.severity}
                        </span>
                      </td>
                      <td style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: '0.82rem' }}>
                        {new Date(alert.capturedAt).toLocaleString()}
                      </td>
                      <td>
                        <span
                          className={`badge ${
                            alert.reviewStatus === 'Reviewed - Cleared'
                              ? 'badge-success'
                              : alert.reviewStatus === 'Reviewed - Flagged'
                                ? 'badge-danger'
                                : 'badge-warning'
                          }`}
                        >
                          {alert.reviewStatus}
                        </span>
                      </td>
                      <td>
                        <div style={{ display: 'flex', gap: '6px' }}>
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            onClick={() => handleUpdateAlertReview(alert.id, 'Reviewed - Cleared')}
                          >
                            Clear
                          </button>
                          <button
                            type="button"
                            className="btn btn-danger btn-sm"
                            onClick={() => handleUpdateAlertReview(alert.id, 'Reviewed - Flagged')}
                          >
                            Flag
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
