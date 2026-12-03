import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, Clock, Award, Camera, Play, CheckCircle2, LogIn } from 'lucide-react';
import { apiRequest } from '../api/client';
import { useAuth } from '../context/AuthContext';

const PROCTOR_BASE = import.meta.env.VITE_PROCTOR_URL || '/proctor';

export default function StudentDashboard() {
  const { token, user, authReady } = useAuth();
  const [exams, setExams] = useState([]);
  const [results, setResults] = useState([]);
  const [proctorOnline, setProctorOnline] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!authReady) return;
    if (!token || user?.role !== 'student') {
      setLoading(false);
      return;
    }

    let active = true;
    async function loadDashboard() {
      setLoading(true);
      setError('');
      try {
        const [examsData, resultsData] = await Promise.all([
          apiRequest('/exams', { token }),
          apiRequest('/results/my', { token }),
        ]);
        if (active) {
          setExams(examsData.exams || []);
          setResults(resultsData.results || []);
        }
      } catch (err) {
        if (active) setError(err.message || 'Unable to load dashboard data.');
      } finally {
        if (active) setLoading(false);
      }

      try {
        const resp = await fetch(`${PROCTOR_BASE}/health`);
        if (active) setProctorOnline(resp.ok);
      } catch {
        if (active) setProctorOnline(false);
      }
    }

    loadDashboard();
    return () => {
      active = false;
    };
  }, [authReady, token, user]);

  if (!authReady) {
    return (
      <div className="container section">
        <div className="card">Checking session...</div>
      </div>
    );
  }

  if (!token || user?.role !== 'student') {
    return (
      <div className="auth-wrapper">
        <div className="auth-card" style={{ textAlign: 'center' }}>
          <span className="badge badge-primary" style={{ marginBottom: '12px' }}>
            Student Portal
          </span>
          <h1 style={{ margin: '0 0 8px', fontSize: '1.45rem' }}>Student Sign In Required</h1>
          <p style={{ margin: '0 0 22px', color: 'var(--text-secondary)', fontSize: '0.94rem' }}>
            Please sign in with a student account to view available exams and your saved results.
          </p>
          <div style={{ display: 'flex', gap: '10px', justifyContent: 'center' }}>
            <Link to="/login" className="btn btn-primary">
              <LogIn size={16} />
              Student Login
            </Link>
            <Link to="/register" className="btn btn-secondary">
              Register
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const averageScore =
    results.length > 0
      ? `${Math.round(results.reduce((sum, r) => sum + r.percentage, 0) / results.length)}%`
      : '—';

  return (
    <div className="container section">
      <div className="page-header">
        <div>
          <span className="badge badge-primary" style={{ marginBottom: '8px' }}>
            Student Dashboard
          </span>
          <h1 style={{ margin: 0, fontSize: '1.8rem' }}>Welcome back, {user.fullName}</h1>
          <p style={{ margin: '4px 0 0', color: 'var(--text-secondary)' }}>
            {user.rollNumber ? `ID: ${user.rollNumber} · ` : ''}
            Select an available exam below to start your timed assessment.
          </p>
        </div>
        <span className={`badge ${proctorOnline ? 'badge-success' : 'badge-warning'}`}>
          <Camera size={14} />
          {proctorOnline === null
            ? 'Checking Proctoring...'
            : proctorOnline
              ? 'OpenCV Proctoring Online'
              : 'Proctoring Service Offline'}
        </span>
      </div>

      {error && (
        <div className="card" style={{ marginBottom: '20px', color: 'var(--danger)' }}>
          {error}
        </div>
      )}

      <div className="grid-4" style={{ marginBottom: '32px' }}>
        <div className="stat-card">
          <div>
            <div className="stat-label">Available Exams</div>
            <div className="stat-value">{exams.length}</div>
          </div>
          <div className="feature-icon" style={{ margin: 0 }}>
            <BookOpen size={20} />
          </div>
        </div>

        <div className="stat-card">
          <div>
            <div className="stat-label">Completed Exams</div>
            <div className="stat-value">{results.length}</div>
          </div>
          <div className="feature-icon" style={{ margin: 0 }}>
            <CheckCircle2 size={20} />
          </div>
        </div>

        <div className="stat-card">
          <div>
            <div className="stat-label">Average Score</div>
            <div className="stat-value">{averageScore}</div>
          </div>
          <div className="feature-icon" style={{ margin: 0 }}>
            <Award size={20} />
          </div>
        </div>

        <div className="stat-card">
          <div>
            <div className="stat-label">Proctoring Status</div>
            <div className="stat-value" style={{ fontSize: '1.15rem' }}>
              {proctorOnline ? 'Ready' : 'Check Service'}
            </div>
          </div>
          <div className="feature-icon" style={{ margin: 0 }}>
            <Camera size={20} />
          </div>
        </div>
      </div>

      <div style={{ marginBottom: '36px' }}>
        <h2 style={{ margin: '0 0 16px', fontSize: '1.25rem' }}>Available Examinations</h2>
        {loading ? (
          <div className="card">Loading exams from database...</div>
        ) : exams.length === 0 ? (
          <div className="card" style={{ color: 'var(--text-secondary)' }}>
            No exams have been published yet. Ask your admin to create and publish an exam.
          </div>
        ) : (
          <div className="grid-2">
            {exams.map((exam) => (
              <div key={exam.id} className="card">
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    marginBottom: '12px',
                  }}
                >
                  <span className="badge badge-primary">{exam.subject}</span>
                  <span className="badge badge-success">
                    <Camera size={13} />
                    {exam.proctored ? 'Webcam Proctored' : 'Standard'}
                  </span>
                </div>

                <h3 style={{ margin: '0 0 8px', fontSize: '1.15rem' }}>{exam.title}</h3>
                <div
                  style={{
                    display: 'flex',
                    gap: '16px',
                    color: 'var(--text-secondary)',
                    fontSize: '0.88rem',
                    marginBottom: '18px',
                  }}
                >
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                    <Clock size={15} /> {exam.durationMinutes} mins
                  </span>
                  <span>{exam.questionCount} Questions</span>
                  <span>{exam.totalMarks} Marks</span>
                </div>

                {exam.questionCount > 0 ? (
                  <Link to={`/student/exam/${exam.id}`} className="btn btn-primary">
                    <Play size={16} />
                    Start Exam
                  </Link>
                ) : (
                  <span className="badge badge-neutral">No questions added yet</span>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="card">
        <h2 style={{ margin: '0 0 16px', fontSize: '1.2rem' }}>Your Exam Results</h2>
        {results.length === 0 ? (
          <p style={{ margin: 0, color: 'var(--text-secondary)' }}>
            You have not submitted any exams yet. Your automatically calculated scores will appear
            here.
          </p>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Exam Title</th>
                  <th>Date</th>
                  <th>Score</th>
                  <th>Percentage</th>
                  <th>Review Flags</th>
                  <th>Result</th>
                </tr>
              </thead>
              <tbody>
                {results.map((result) => (
                  <tr key={result.id}>
                    <td style={{ fontWeight: 600 }}>{result.examTitle}</td>
                    <td>{new Date(result.submittedAt).toLocaleDateString()}</td>
                    <td>
                      {result.score} / {result.totalMarks}
                    </td>
                    <td>{result.percentage}%</td>
                    <td>
                      {result.alertsCount > 0 ? (
                        <span className="badge badge-warning">{result.alertsCount} Flag(s)</span>
                      ) : (
                        <span className="badge badge-success">0 Flags</span>
                      )}
                    </td>
                    <td>
                      <span className={`badge ${result.passed ? 'badge-success' : 'badge-danger'}`}>
                        {result.passed ? 'Passed' : 'Failed'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
