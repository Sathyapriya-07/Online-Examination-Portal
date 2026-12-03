import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  Clock,
  Camera,
  Flag,
  ChevronLeft,
  ChevronRight,
  Send,
  ShieldAlert,
  CheckCircle2,
  RefreshCw,
} from 'lucide-react';
import { apiRequest } from '../api/client';
import { useAuth } from '../context/AuthContext';

const PROCTOR_BASE = import.meta.env.VITE_PROCTOR_URL || '/proctor';

function formatTime(seconds) {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function getCameraErrorMessage(err) {
  if (!err) return 'Unable to access webcam.';
  if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
    return 'Camera permission was denied. Please allow webcam access in your browser and click Retry.';
  }
  if (err.name === 'NotFoundError' || err.name === 'DevicesNotFoundError') {
    return 'No webcam was detected on this device. Connect a camera and click Retry.';
  }
  if (err.name === 'NotReadableError' || err.name === 'TrackStartError') {
    return 'Your webcam is being used by another application. Close other camera apps and click Retry.';
  }
  return err.message || 'Unable to initialize webcam.';
}

export default function ExamRoomPage() {
  const { id } = useParams();
  const { token, user } = useAuth();

  const [exam, setExam] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [currentIdx, setCurrentIdx] = useState(0);
  const [answers, setAnswers] = useState({});
  const [flagged, setFlagged] = useState({});
  const [timeLeft, setTimeLeft] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [submittedResult, setSubmittedResult] = useState(null);
  const autoSubmittedRef = useRef(false);

  // Webcam & OpenCV proctoring state
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const streamRef = useRef(null);
  const [cameraStatus, setCameraStatus] = useState('requesting'); // requesting | active | error
  const [cameraError, setCameraError] = useState('');
  const [proctorStatus, setProctorStatus] = useState('waiting'); // waiting | face_detected | no_face | multiple_faces | offline
  const [faceCount, setFaceCount] = useState(null);
  const [sessionNotices, setSessionNotices] = useState([]);

  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  }, []);

  const startCamera = useCallback(async () => {
    stopCamera();
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setCameraStatus('error');
      setCameraError('Your browser does not support webcam access (getUserMedia).');
      return;
    }

    setCameraStatus('requesting');
    setCameraError('');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: 480, height: 360, facingMode: 'user' },
        audio: false,
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
      setCameraStatus('active');
    } catch (err) {
      setCameraStatus('error');
      setCameraError(getCameraErrorMessage(err));
    }
  }, [stopCamera]);

  useEffect(() => {
    if (!token) {
      setLoading(false);
      return;
    }

    let active = true;
    async function loadExam() {
      setLoading(true);
      setError('');
      try {
        const data = await apiRequest(`/exams/${id}`, { token });
        if (active && data.exam) {
          setExam(data.exam);
          setCurrentIdx(0);
          setAnswers({});
          setFlagged({});
          setSubmittedResult(null);
          setSessionNotices([]);
          autoSubmittedRef.current = false;
          setTimeLeft((data.exam.durationMinutes || 30) * 60);
        }
      } catch (err) {
        if (active) setError(err.message || 'Unable to load exam.');
      } finally {
        if (active) setLoading(false);
      }
    }

    loadExam();
    return () => {
      active = false;
    };
  }, [id, token]);

  // Start webcam when a proctored exam loads; clean up on exit/submit
  useEffect(() => {
    if (!exam || !exam.proctored || exam.questions.length === 0 || submittedResult) {
      stopCamera();
      return undefined;
    }
    startCamera();
    return () => {
      stopCamera();
    };
  }, [exam, submittedResult, startCamera, stopCamera]);

  // Attach stream if video element renders after stream is ready
  useEffect(() => {
    if (cameraStatus === 'active' && videoRef.current && streamRef.current) {
      videoRef.current.srcObject = streamRef.current;
    }
  }, [cameraStatus]);

  // Periodically send webcam frame to Python OpenCV proctoring service
  useEffect(() => {
    if (
      !exam ||
      !exam.proctored ||
      submittedResult ||
      cameraStatus !== 'active' ||
      !user?.id
    ) {
      return undefined;
    }

    const analyzeCurrentFrame = async () => {
      const video = videoRef.current;
      const canvas = canvasRef.current;
      if (!video || !canvas || video.readyState < 2) return;

      const width = video.videoWidth || 480;
      const height = video.videoHeight || 360;
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(video, 0, 0, width, height);

      const imageDataUrl = canvas.toDataURL('image/jpeg', 0.7);

      try {
        const resp = await fetch(`${PROCTOR_BASE}/analyze-frame`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            image: imageDataUrl,
            studentId: user.id,
            examId: exam.id,
          }),
        });

        if (!resp.ok) {
          setProctorStatus('offline');
          return;
        }

        const data = await resp.json();
        setFaceCount(data.faceCount);
        setProctorStatus(data.status || 'waiting');

        if (data.alertTriggered && data.alert) {
          setSessionNotices((prev) => [
            {
              id: `${Date.now()}-${Math.random()}`,
              message: data.alert.message,
              severity: data.alert.severity,
              time: new Date(data.alert.capturedAt).toLocaleTimeString(),
            },
            ...prev.slice(0, 4),
          ]);
        }
      } catch {
        setProctorStatus('offline');
      }
    };

    const interval = setInterval(analyzeCurrentFrame, 2000);
    return () => clearInterval(interval);
  }, [cameraStatus, exam, submittedResult, user]);

  const handleSubmitExam = useCallback(async () => {
    if (!exam || submitting || submittedResult) return;
    setSubmitting(true);
    setError('');
    try {
      const formattedAnswers = exam.questions.map((q) => ({
        questionId: q.id,
        selectedIndex: answers[q.id] !== undefined ? answers[q.id] : null,
      }));

      const data = await apiRequest('/results/submit', {
        method: 'POST',
        token,
        body: {
          examId: exam.id,
          answers: formattedAnswers,
        },
      });
      stopCamera();
      setSubmittedResult(data.result);
    } catch (err) {
      setError(err.message || 'Failed to submit exam.');
    } finally {
      setSubmitting(false);
    }
  }, [answers, exam, stopCamera, submittedResult, submitting, token]);

  useEffect(() => {
    if (!exam || submittedResult || exam.questions.length === 0) return undefined;
    const timer = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [exam, submittedResult]);

  useEffect(() => {
    if (
      exam &&
      exam.questions.length > 0 &&
      timeLeft === 0 &&
      !submittedResult &&
      !autoSubmittedRef.current
    ) {
      autoSubmittedRef.current = true;
      handleSubmitExam();
    }
  }, [exam, handleSubmitExam, submittedResult, timeLeft]);

  if (!token || user?.role !== 'student') {
    return (
      <div className="auth-wrapper">
        <div className="auth-card" style={{ textAlign: 'center' }}>
          <h1 style={{ margin: '0 0 8px', fontSize: '1.4rem' }}>Student Login Required</h1>
          <p style={{ margin: '0 0 20px', color: 'var(--text-secondary)' }}>
            Sign in as a student to attend this examination.
          </p>
          <Link to="/login" className="btn btn-primary">
            Go to Student Login
          </Link>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="container section">
        <div className="card">Loading exam room...</div>
      </div>
    );
  }

  if (error && !exam) {
    return (
      <div className="container section">
        <div className="card" style={{ color: 'var(--danger)' }}>
          {error}{' '}
          <Link to="/student/dashboard" style={{ color: 'var(--primary)', fontWeight: 600 }}>
            Back to Dashboard
          </Link>
        </div>
      </div>
    );
  }

  if (!exam || exam.questions.length === 0) {
    return (
      <div className="container section">
        <div className="card">
          <h2 style={{ marginTop: 0 }}>{exam?.title || 'Exam Unavailable'}</h2>
          <p style={{ color: 'var(--text-secondary)' }}>
            This exam does not have any questions yet.
          </p>
          <Link to="/student/dashboard" className="btn btn-primary">
            Return to Dashboard
          </Link>
        </div>
      </div>
    );
  }

  const currentQuestion = exam.questions[currentIdx];
  const optionLabels = ['A', 'B', 'C', 'D'];

  const handleSelectOption = (optionIndex) => {
    setAnswers((prev) => ({
      ...prev,
      [currentQuestion.id]: optionIndex,
    }));
  };

  const handleToggleFlag = () => {
    setFlagged((prev) => ({
      ...prev,
      [currentQuestion.id]: !prev[currentQuestion.id],
    }));
  };

  const handleClear = () => {
    setAnswers((prev) => {
      const updated = { ...prev };
      delete updated[currentQuestion.id];
      return updated;
    });
  };

  const renderProctorBadge = () => {
    if (cameraStatus === 'error') {
      return <span className="badge badge-danger">Camera Blocked</span>;
    }
    if (cameraStatus === 'requesting') {
      return <span className="badge badge-neutral">Requesting Camera</span>;
    }
    if (proctorStatus === 'face_detected') {
      return <span className="badge badge-success">Face Verified (1)</span>;
    }
    if (proctorStatus === 'no_face') {
      return <span className="badge badge-warning">No Face Visible</span>;
    }
    if (proctorStatus === 'multiple_faces') {
      return <span className="badge badge-danger">Multiple Faces ({faceCount})</span>;
    }
    if (proctorStatus === 'offline') {
      return <span className="badge badge-warning">Service Offline</span>;
    }
    return <span className="badge badge-primary">Monitoring...</span>;
  };

  return (
    <div>
      <div className="exam-topbar">
        <div className="container exam-topbar-inner">
          <div>
            <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', fontWeight: 600 }}>
              {exam.subject}
            </div>
            <h1 style={{ margin: 0, fontSize: '1.15rem' }}>{exam.title}</h1>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <div className={`timer-pill ${timeLeft < 120 ? 'warning' : ''}`}>
              <Clock size={17} />
              {formatTime(timeLeft)}
            </div>
            <button
              type="button"
              disabled={submitting}
              className="btn btn-primary"
              onClick={handleSubmitExam}
            >
              <Send size={15} />
              {submitting ? 'Submitting...' : 'Submit Exam'}
            </button>
          </div>
        </div>
      </div>

      <div className="container exam-layout">
        <div className="card">
          {error && <p className="form-error" style={{ marginTop: 0 }}>{error}</p>}

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              marginBottom: '18px',
            }}
          >
            <span className="badge badge-primary">
              Question {currentIdx + 1} of {exam.questions.length}
            </span>
            <span style={{ fontSize: '0.88rem', color: 'var(--text-muted)', fontWeight: 600 }}>
              {currentQuestion.marks} Marks
            </span>
          </div>

          <h2 style={{ margin: '0 0 22px', fontSize: '1.2rem', lineHeight: 1.45 }}>
            {currentQuestion.text}
          </h2>

          <div style={{ display: 'grid', gap: '12px', marginBottom: '26px' }}>
            {currentQuestion.options.map((option, idx) => {
              const isSelected = answers[currentQuestion.id] === idx;
              return (
                <button
                  key={`${currentQuestion.id}-${idx}`}
                  type="button"
                  onClick={() => handleSelectOption(idx)}
                  className={`option-item ${isSelected ? 'selected' : ''}`}
                >
                  <span className="option-letter">{optionLabels[idx]}</span>
                  <span>{option}</span>
                </button>
              );
            })}
          </div>

          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              justifyContent: 'space-between',
              gap: '12px',
              paddingTop: '16px',
              borderTop: '1px solid var(--border)',
            }}
          >
            <div style={{ display: 'flex', gap: '10px' }}>
              <button type="button" className="btn btn-secondary btn-sm" onClick={handleToggleFlag}>
                <Flag size={15} />
                {flagged[currentQuestion.id] ? 'Unflag' : 'Flag for Review'}
              </button>
              <button type="button" className="btn btn-ghost btn-sm" onClick={handleClear}>
                Clear Answer
              </button>
            </div>

            <div style={{ display: 'flex', gap: '10px' }}>
              <button
                type="button"
                className="btn btn-secondary"
                disabled={currentIdx === 0}
                onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
              >
                <ChevronLeft size={16} />
                Previous
              </button>
              <button
                type="button"
                className="btn btn-primary"
                disabled={currentIdx === exam.questions.length - 1}
                onClick={() => setCurrentIdx((i) => Math.min(exam.questions.length - 1, i + 1))}
              >
                Next
                <ChevronRight size={16} />
              </button>
            </div>
          </div>
        </div>

        <aside style={{ display: 'grid', gap: '20px' }}>
          <div className="card" style={{ padding: '20px' }}>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                marginBottom: '12px',
              }}
            >
              <strong style={{ fontSize: '0.95rem' }}>Webcam Proctoring</strong>
              {exam.proctored ? renderProctorBadge() : <span className="badge badge-neutral">Off</span>}
            </div>

            <div className="webcam-box" style={{ padding: cameraStatus === 'active' ? 0 : '16px' }}>
              {cameraStatus === 'active' ? (
                <>
                  <video
                    ref={videoRef}
                    autoPlay
                    playsInline
                    muted
                    style={{
                      width: '100%',
                      height: '100%',
                      objectFit: 'cover',
                      transform: 'scaleX(-1)',
                    }}
                  />
                  <div className="webcam-rec">
                    <span className="dot-pulse" />
                    Live OpenCV Check
                  </div>
                </>
              ) : (
                <>
                  <Camera size={30} style={{ marginBottom: '10px', opacity: 0.85 }} />
                  <div style={{ fontSize: '0.82rem', color: '#cbd5e1', marginBottom: '10px' }}>
                    {cameraStatus === 'error'
                      ? cameraError
                      : 'Requesting webcam permission...'}
                  </div>
                  {cameraStatus === 'error' && (
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={startCamera}
                    >
                      <RefreshCw size={14} />
                      Retry Camera
                    </button>
                  )}
                </>
              )}
            </div>

            <canvas ref={canvasRef} style={{ display: 'none' }} />

            <div
              style={{
                marginTop: '12px',
                padding: '10px 12px',
                borderRadius: '8px',
                background: 'var(--surface-muted)',
                fontSize: '0.82rem',
                color: 'var(--text-secondary)',
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
              }}
            >
              <ShieldAlert size={16} color="var(--primary)" />
              {proctorStatus === 'offline'
                ? 'Proctoring service offline (run python app.py on port 5001).'
                : 'Monitors face visibility & multiple faces. Flags are reviewed by an admin.'}
            </div>

            {sessionNotices.length > 0 && (
              <div style={{ marginTop: '12px', display: 'grid', gap: '6px' }}>
                {sessionNotices.map((notice) => (
                  <div
                    key={notice.id}
                    style={{
                      fontSize: '0.78rem',
                      padding: '8px 10px',
                      borderRadius: '8px',
                      background:
                        notice.severity === 'High'
                          ? 'var(--danger-soft)'
                          : 'var(--warning-soft)',
                      color: notice.severity === 'High' ? 'var(--danger)' : 'var(--warning)',
                    }}
                  >
                    <strong>{notice.time}:</strong> {notice.message}
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="card" style={{ padding: '20px' }}>
            <strong style={{ display: 'block', marginBottom: '14px', fontSize: '0.95rem' }}>
              Question Navigator
            </strong>
            <div className="question-grid">
              {exam.questions.map((q, idx) => {
                const isAnswered = answers[q.id] !== undefined;
                const isFlagged = Boolean(flagged[q.id]);
                const classes = [
                  'q-pill',
                  idx === currentIdx ? 'active' : '',
                  isFlagged ? 'flagged' : isAnswered ? 'answered' : '',
                ]
                  .filter(Boolean)
                  .join(' ');

                return (
                  <button
                    key={q.id}
                    type="button"
                    className={classes}
                    onClick={() => setCurrentIdx(idx)}
                  >
                    {idx + 1}
                  </button>
                );
              })}
            </div>
          </div>
        </aside>
      </div>

      {submittedResult && (
        <div className="modal-backdrop">
          <div className="modal-card">
            <span className="badge badge-success" style={{ marginBottom: '12px' }}>
              <CheckCircle2 size={14} />
              Exam Graded &amp; Saved to MongoDB
            </span>
            <h2 style={{ margin: '0 0 8px' }}>Exam Result</h2>
            <p style={{ margin: '0 0 20px', color: 'var(--text-secondary)', fontSize: '0.94rem' }}>
              Your answers were saved and scored automatically by the backend server.
            </p>

            <div
              style={{
                background: 'var(--surface-muted)',
                borderRadius: '12px',
                padding: '16px',
                marginBottom: '22px',
                display: 'grid',
                gap: '8px',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span>Correct Answers</span>
                <strong>
                  {submittedResult.correctCount} / {submittedResult.totalQuestions}
                </strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span>Total Score</span>
                <strong>
                  {submittedResult.score} / {submittedResult.totalMarks} ({submittedResult.percentage}
                  %)
                </strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span>Proctoring Flags Logged</span>
                <strong>{submittedResult.alertsCount ?? 0}</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span>Status</span>
                <span className={`badge ${submittedResult.passed ? 'badge-success' : 'badge-danger'}`}>
                  {submittedResult.passed ? 'Passed' : 'Failed'}
                </span>
              </div>
            </div>

            <Link to="/student/dashboard" className="btn btn-primary" style={{ width: '100%' }}>
              Return to Student Dashboard
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
