import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  IconBrandCross,
  IconCalendar,
  IconClipboard,
  IconLogout,
  IconMenu,
  IconStethoscope,
} from './Icons';

function getInitials(name) {
  if (!name) return 'MS';
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('');
}

export default function Navbar() {
  const { user, token, role, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  if (!token) {
    return null;
  }

  const handleLogout = () => {
    setMobileOpen(false);
    logout();
    navigate('/');
  };

  const closeMobile = () => setMobileOpen(false);
  const homePath = role === 'doctor' ? '/doctor' : '/book';

  return (
    <>
      <div className="mobile-topbar">
        <button
          type="button"
          className="mobile-menu-btn"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-label="Toggle navigation menu"
          aria-expanded={mobileOpen}
        >
          <IconMenu size={18} />
        </button>
        <Link to={homePath} className="mobile-brand" onClick={closeMobile}>
          Medi<span className="brand-accent">Slot</span>
        </Link>
        <span className="role-pill">{role}</span>
      </div>

      {mobileOpen && (
        <div
          className="sidebar-backdrop"
          onClick={closeMobile}
          aria-hidden="true"
        />
      )}

      <aside className={`sidebar ${mobileOpen ? 'open' : ''}`}>
        <div className="sidebar-top">
          <Link to={homePath} className="sidebar-brand" onClick={closeMobile}>
            <span className="brand-mark">
              <IconBrandCross size={18} />
            </span>
            <div>
              <div className="brand-name">
                Medi<span className="brand-accent">Slot</span>
              </div>
              <div className="brand-sub">Clinic Appointment Portal</div>
            </div>
          </Link>

          <div className="sidebar-section-label">
            {role === 'doctor' ? 'Doctor Workspace' : 'Patient Portal'}
          </div>

          <nav className="sidebar-nav" aria-label="Primary Navigation">
            {role !== 'doctor' && (
              <>
                <NavLink
                  to="/book"
                  className={({ isActive }) =>
                    `sidebar-link ${isActive ? 'active' : ''}`
                  }
                  onClick={closeMobile}
                >
                  <span className="nav-icon">
                    <IconCalendar size={17} />
                  </span>
                  <span>Book Appointment</span>
                </NavLink>

                <NavLink
                  to="/my-appointments"
                  className={({ isActive }) =>
                    `sidebar-link ${isActive ? 'active' : ''}`
                  }
                  onClick={closeMobile}
                >
                  <span className="nav-icon">
                    <IconClipboard size={17} />
                  </span>
                  <span>My Appointments</span>
                </NavLink>
              </>
            )}

            {role === 'doctor' && (
              <NavLink
                to="/doctor"
                className={({ isActive }) =>
                  `sidebar-link ${isActive ? 'active' : ''}`
                }
                onClick={closeMobile}
              >
                <span className="nav-icon">
                  <IconStethoscope size={17} />
                </span>
                <span>Doctor Panel</span>
              </NavLink>
            )}
          </nav>
        </div>

        {user && (
          <div className="sidebar-footer">
            <div className="sidebar-user-card">
              <div className="user-avatar" aria-hidden="true">
                {getInitials(user.name)}
              </div>
              <div className="user-meta">
                <div className="user-name">{user.name}</div>
                <div className="user-email">{user.email}</div>
              </div>
            </div>
            <div className="sidebar-footer-actions">
              <span className="role-pill">{role}</span>
              <button
                type="button"
                onClick={handleLogout}
                className="btn-logout"
              >
                <IconLogout size={14} />
                <span>Sign Out</span>
              </button>
            </div>
          </div>
        )}
      </aside>
    </>
  );
}
