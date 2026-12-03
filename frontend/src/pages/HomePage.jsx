import { Link } from 'react-router-dom';
import {
  Camera,
  Clock,
  CheckCircle2,
  ShieldAlert,
  Database,
  LayoutDashboard,
  ArrowRight,
  Sparkles,
} from 'lucide-react';

export default function HomePage() {
  return (
    <div>
      <section className="hero">
        <div className="container hero-grid">
          <div>
            <span className="badge badge-primary">
              <Sparkles size={14} />
              Online Examination Portal with AI Proctoring
            </span>
            <h1 className="hero-title">
              Secure, Timed Online Exams with Real-Time Webcam Proctoring
            </h1>
            <p className="hero-subtitle">
              A complete modern examination platform built with React, Node.js, MongoDB, and Python
              OpenCV. Manage exams effortlessly, auto-grade submissions, and detect suspicious
              activity automatically.
            </p>
            <div className="hero-cta">
              <Link to="/register" className="btn btn-primary btn-lg">
                Get Started as Student
                <ArrowRight size={18} />
              </Link>
              <Link to="/admin/login" className="btn btn-secondary btn-lg">
                Open Admin Console
              </Link>
            </div>
          </div>

          <div className="hero-preview" aria-label="Live System Architecture Preview">
            <div className="preview-header">
              <span>ProctorGuard System Modules</span>
              <span className="badge badge-success">All 3 Modules Active</span>
            </div>

            <div className="preview-item">
              <div>
                <strong>1. React Frontend Portal</strong>
                <div style={{ fontSize: '0.82rem', color: '#94a3b8' }}>
                  Student &amp; Admin dashboards, timed exam room
                </div>
              </div>
              <span className="badge badge-success">Ready</span>
            </div>

            <div className="preview-item">
              <div>
                <strong>2. Node.js + MongoDB API</strong>
                <div style={{ fontSize: '0.82rem', color: '#94a3b8' }}>
                  Auth, exam bank, automatic grading &amp; storage
                </div>
              </div>
              <span className="badge badge-success">Active</span>
            </div>

            <div className="preview-item">
              <div>
                <strong>3. Python + OpenCV Proctoring</strong>
                <div style={{ fontSize: '0.82rem', color: '#94a3b8' }}>
                  Face absence &amp; multiple-face alert detection
                </div>
              </div>
              <span className="badge badge-success">Active</span>
            </div>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="section-header">
            <h2 className="section-title">Core Platform Capabilities</h2>
            <p className="section-subtitle">
              Designed cleanly for students taking exams and administrators monitoring integrity.
            </p>
          </div>

          <div className="grid-3">
            <div className="card">
              <div className="feature-icon">
                <Clock size={22} />
              </div>
              <h3 style={{ margin: '0 0 8px' }}>Timed Exam Interface</h3>
              <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.94rem' }}>
                Distraction-free exam room with live countdown timer, question palette, review
                flags, and auto-submit protection.
              </p>
            </div>

            <div className="card">
              <div className="feature-icon">
                <Camera size={22} />
              </div>
              <h3 style={{ margin: '0 0 8px' }}>OpenCV Face Proctoring</h3>
              <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.94rem' }}>
                Continuous webcam monitoring powered by Python &amp; OpenCV to detect missing faces
                or multiple people in frame.
              </p>
            </div>

            <div className="card">
              <div className="feature-icon">
                <CheckCircle2 size={22} />
              </div>
              <h3 style={{ margin: '0 0 8px' }}>Automatic Result Calculation</h3>
              <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.94rem' }}>
                Instant grading upon exam submission with detailed score breakdowns saved directly
                to MongoDB.
              </p>
            </div>

            <div className="card">
              <div className="feature-icon">
                <LayoutDashboard size={22} />
              </div>
              <h3 style={{ margin: '0 0 8px' }}>Admin Exam Builder</h3>
              <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.94rem' }}>
                Create exams, set time limits, add multiple-choice questions, and publish assessments
                from one dashboard.
              </p>
            </div>

            <div className="card">
              <div className="feature-icon">
                <ShieldAlert size={22} />
              </div>
              <h3 style={{ margin: '0 0 8px' }}>Suspicious Activity Alerts</h3>
              <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.94rem' }}>
                Real-time alert logs timestamping face absence and multiple-face events for admin
                audit.
              </p>
            </div>

            <div className="card">
              <div className="feature-icon">
                <Database size={22} />
              </div>
              <h3 style={{ margin: '0 0 8px' }}>MongoDB Persistence</h3>
              <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.94rem' }}>
                Scalable document storage for student profiles, exam banks, scores, and proctoring
                logs.
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
