import { NavLink, Link, useNavigate } from 'react-router-dom';
import { ShieldCheck, GraduationCap, Lock, LogOut } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <header className="navbar">
      <div className="container navbar-inner">
        <Link to="/" className="brand">
          <span className="brand-icon">
            <ShieldCheck size={20} />
          </span>
          <span>ProctorGuard</span>
        </Link>

        <nav className="nav-links" aria-label="Primary Navigation">
          <NavLink to="/" end className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
            Home
          </NavLink>
          <NavLink
            to="/student/dashboard"
            className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
          >
            Student Portal
          </NavLink>
          <NavLink
            to="/admin/dashboard"
            className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
          >
            Admin Console
          </NavLink>
        </nav>

        <div className="nav-actions">
          {user ? (
            <>
              <span className={`badge ${user.role === 'admin' ? 'badge-warning' : 'badge-primary'}`}>
                {user.fullName} ({user.role})
              </span>
              <button type="button" className="btn btn-secondary btn-sm" onClick={handleLogout}>
                <LogOut size={15} />
                Logout
              </button>
            </>
          ) : (
            <>
              <Link to="/login" className="btn btn-ghost btn-sm">
                <GraduationCap size={16} />
                Student Login
              </Link>
              <Link to="/admin/login" className="btn btn-primary btn-sm">
                <Lock size={15} />
                Admin Login
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
