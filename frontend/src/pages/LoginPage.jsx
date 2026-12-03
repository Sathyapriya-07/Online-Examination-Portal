import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { LogIn } from 'lucide-react';
import { apiRequest } from '../api/client';
import { useAuth } from '../context/AuthContext';

export default function LoginPage() {
  const navigate = useNavigate();
  const { setSession } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email.trim() || !password.trim()) {
      setError('Please enter both your student email and password.');
      return;
    }

    setError('');
    setSubmitting(true);
    try {
      const data = await apiRequest('/auth/login', {
        method: 'POST',
        body: { email: email.trim(), password },
      });
      setSession(data.token, data.user);
      navigate('/student/dashboard');
    } catch (err) {
      setError(err.message || 'Sign in failed. Please check your credentials.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-wrapper">
      <div className="auth-card">
        <span className="badge badge-primary" style={{ marginBottom: '12px' }}>
          Student Portal
        </span>
        <h1 style={{ margin: '0 0 6px', fontSize: '1.5rem' }}>Student Sign In</h1>
        <p style={{ margin: '0 0 22px', color: 'var(--text-secondary)', fontSize: '0.92rem' }}>
          Access your upcoming timed exams and view your results.
        </p>

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label" htmlFor="student-email">
              Email Address
            </label>
            <input
              id="student-email"
              type="email"
              className="form-input"
              placeholder="student@university.edu"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="student-password">
              Password
            </label>
            <input
              id="student-password"
              type="password"
              className="form-input"
              placeholder="Enter your password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>

          {error && <p className="form-error">{error}</p>}

          <button
            type="submit"
            disabled={submitting}
            className="btn btn-primary"
            style={{ width: '100%', marginTop: '8px' }}
          >
            <LogIn size={17} />
            {submitting ? 'Signing In...' : 'Sign In to Student Portal'}
          </button>
        </form>

        <p style={{ marginTop: '18px', fontSize: '0.88rem', color: 'var(--text-secondary)', textAlign: 'center' }}>
          New student?{' '}
          <Link to="/register" style={{ color: 'var(--primary)', fontWeight: 600 }}>
            Create an account
          </Link>
        </p>
      </div>
    </div>
  );
}
