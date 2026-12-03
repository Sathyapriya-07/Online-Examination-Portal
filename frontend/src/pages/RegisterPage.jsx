import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { UserPlus } from 'lucide-react';
import { apiRequest } from '../api/client';
import { useAuth } from '../context/AuthContext';

export default function RegisterPage() {
  const navigate = useNavigate();
  const { setSession } = useAuth();
  const [form, setForm] = useState({
    fullName: '',
    rollNumber: '',
    email: '',
    password: '',
  });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (e) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.fullName.trim() || !form.rollNumber.trim() || !form.email.trim() || form.password.length < 6) {
      setError('Please fill all fields and choose a password of at least 6 characters.');
      return;
    }

    setError('');
    setSubmitting(true);
    try {
      const data = await apiRequest('/auth/register', {
        method: 'POST',
        body: {
          fullName: form.fullName.trim(),
          rollNumber: form.rollNumber.trim(),
          email: form.email.trim(),
          password: form.password,
        },
      });
      setSession(data.token, data.user);
      navigate('/student/dashboard');
    } catch (err) {
      setError(err.message || 'Registration failed. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-wrapper">
      <div className="auth-card">
        <span className="badge badge-primary" style={{ marginBottom: '12px' }}>
          Student Registration
        </span>
        <h1 style={{ margin: '0 0 6px', fontSize: '1.5rem' }}>Create Student Account</h1>
        <p style={{ margin: '0 0 22px', color: 'var(--text-secondary)', fontSize: '0.92rem' }}>
          Register to attend proctored online examinations.
        </p>

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label" htmlFor="fullName">
              Full Name
            </label>
            <input
              id="fullName"
              name="fullName"
              type="text"
              className="form-input"
              placeholder="e.g., Ananya Rao"
              value={form.fullName}
              onChange={handleChange}
            />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="rollNumber">
              Student ID / Roll Number
            </label>
            <input
              id="rollNumber"
              name="rollNumber"
              type="text"
              className="form-input"
              placeholder="e.g., CS2026-042"
              value={form.rollNumber}
              onChange={handleChange}
            />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="reg-email">
              Email Address
            </label>
            <input
              id="reg-email"
              name="email"
              type="email"
              className="form-input"
              placeholder="student@university.edu"
              value={form.email}
              onChange={handleChange}
            />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="reg-password">
              Password
            </label>
            <input
              id="reg-password"
              name="password"
              type="password"
              className="form-input"
              placeholder="Minimum 6 characters"
              value={form.password}
              onChange={handleChange}
            />
          </div>

          {error && <p className="form-error">{error}</p>}

          <button
            type="submit"
            disabled={submitting}
            className="btn btn-primary"
            style={{ width: '100%', marginTop: '8px' }}
          >
            <UserPlus size={17} />
            {submitting ? 'Creating Account...' : 'Register & Continue'}
          </button>
        </form>

        <p style={{ marginTop: '18px', fontSize: '0.88rem', color: 'var(--text-secondary)', textAlign: 'center' }}>
          Already registered?{' '}
          <Link to="/login" style={{ color: 'var(--primary)', fontWeight: 600 }}>
            Sign in here
          </Link>
        </p>
      </div>
    </div>
  );
}
