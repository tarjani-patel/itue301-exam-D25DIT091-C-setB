import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { getDefaultRouteForRole } from '../utils/api';
import { getClinicStatus, getInitials } from '../utils/formatters';
import {
  IconActivity,
  IconBrandCross,
  IconCalendar,
  IconChevronDown,
  IconClipboard,
  IconDashboard,
  IconLogout,
  IconStethoscope,
  IconUsers,
} from './Icons';

export default function Navbar({ mobileOpen = false, onCloseMobile = () => {} }) {
  const { user, token, role, logout } = useAuth();
  const navigate = useNavigate();
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);

  if (!token) {
    return null;
  }

  const handleLogout = () => {
    setProfileMenuOpen(false);
    onCloseMobile();
    logout();
    navigate('/');
  };

  const homePath = getDefaultRouteForRole(role);
  const clinic = getClinicStatus();

  const sectionLabel =
    role === 'admin'
      ? 'Admin Console'
      : role === 'doctor'
        ? 'Doctor Workspace'
        : 'Patient Portal';

  return (
    <>
      {mobileOpen && (
        <div
          className="sidebar-backdrop"
          onClick={onCloseMobile}
          aria-hidden="true"
        />
      )}

      <aside className={`sidebar ${mobileOpen ? 'open' : ''}`}>
        <div className="sidebar-top">
          <Link to={homePath} className="sidebar-brand" onClick={onCloseMobile}>
            <span className="brand-mark">
              <IconBrandCross size={18} />
            </span>
            <div>
              <div className="brand-name">
                Medi<span className="brand-accent">Slot</span>
              </div>
              <div className="brand-sub">Clinic Operations</div>
            </div>
          </Link>

          <div className="sidebar-section-label">{sectionLabel}</div>

          <nav className="sidebar-nav" aria-label="Primary Navigation">
            {role === 'admin' && (
              <>
                <NavLink
                  to="/admin"
                  end
                  className={({ isActive }) =>
                    `sidebar-link ${isActive ? 'active' : ''}`
                  }
                  onClick={onCloseMobile}
                >
                  <span className="nav-icon">
                    <IconDashboard size={17} />
                  </span>
                  <span>Overview</span>
                </NavLink>

                <NavLink
                  to="/admin/doctors"
                  className={({ isActive }) =>
                    `sidebar-link ${isActive ? 'active' : ''}`
                  }
                  onClick={onCloseMobile}
                >
                  <span className="nav-icon">
                    <IconStethoscope size={17} />
                  </span>
                  <span>Doctors</span>
                </NavLink>

                <NavLink
                  to="/admin/patients"
                  className={({ isActive }) =>
                    `sidebar-link ${isActive ? 'active' : ''}`
                  }
                  onClick={onCloseMobile}
                >
                  <span className="nav-icon">
                    <IconUsers size={17} />
                  </span>
                  <span>Patients</span>
                </NavLink>

                <NavLink
                  to="/admin/appointments"
                  className={({ isActive }) =>
                    `sidebar-link ${isActive ? 'active' : ''}`
                  }
                  onClick={onCloseMobile}
                >
                  <span className="nav-icon">
                    <IconClipboard size={17} />
                  </span>
                  <span>Appointments</span>
                </NavLink>

                <NavLink
                  to="/admin/availability"
                  className={({ isActive }) =>
                    `sidebar-link ${isActive ? 'active' : ''}`
                  }
                  onClick={onCloseMobile}
                >
                  <span className="nav-icon">
                    <IconActivity size={17} />
                  </span>
                  <span>Availability</span>
                </NavLink>
              </>
            )}

            {role === 'doctor' && (
              <>
                <NavLink
                  to="/doctor"
                  end
                  className={({ isActive }) =>
                    `sidebar-link ${isActive ? 'active' : ''}`
                  }
                  onClick={onCloseMobile}
                >
                  <span className="nav-icon">
                    <IconDashboard size={17} />
                  </span>
                  <span>Overview</span>
                </NavLink>

                <NavLink
                  to="/doctor/appointments"
                  className={({ isActive }) =>
                    `sidebar-link ${isActive ? 'active' : ''}`
                  }
                  onClick={onCloseMobile}
                >
                  <span className="nav-icon">
                    <IconClipboard size={17} />
                  </span>
                  <span>My Appointments</span>
                </NavLink>

                <NavLink
                  to="/doctor/availability"
                  className={({ isActive }) =>
                    `sidebar-link ${isActive ? 'active' : ''}`
                  }
                  onClick={onCloseMobile}
                >
                  <span className="nav-icon">
                    <IconActivity size={17} />
                  </span>
                  <span>My Availability</span>
                </NavLink>
              </>
            )}

            {role === 'patient' && (
              <>
                <NavLink
                  to="/book"
                  className={({ isActive }) =>
                    `sidebar-link ${isActive ? 'active' : ''}`
                  }
                  onClick={onCloseMobile}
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
                  onClick={onCloseMobile}
                >
                  <span className="nav-icon">
                    <IconClipboard size={17} />
                  </span>
                  <span>My Appointments</span>
                </NavLink>
              </>
            )}
          </nav>
        </div>

        <div className="sidebar-footer">
          <div className="clinic-status-box">
            <div className="clinic-status-row">
              <span className="clinic-status-label">Clinic Status</span>
              <span
                className={`clinic-status-pill ${
                  clinic.isOpen ? 'open' : 'closed'
                }`}
              >
                <span className="status-dot" />
                {clinic.label}
              </span>
            </div>
            <div className="clinic-hours-text">
              Operating Hours: {clinic.hours}
            </div>
          </div>

          {user && (
            <div className="sidebar-profile-wrap">
              <button
                type="button"
                className="sidebar-user-trigger"
                onClick={() => setProfileMenuOpen((prev) => !prev)}
                aria-expanded={profileMenuOpen}
              >
                <div className="user-avatar" aria-hidden="true">
                  {getInitials(user.name)}
                </div>
                <div className="user-meta">
                  <div className="user-name">{user.name}</div>
                  <div className="user-role-sub">{role}</div>
                </div>
                <IconChevronDown size={15} />
              </button>

              {profileMenuOpen && (
                <div className="sidebar-profile-dropdown">
                  <div className="dropdown-user-detail">{user.email}</div>
                  {user.phone && (
                    <div className="dropdown-user-detail">
                      Phone: {user.phone}
                    </div>
                  )}
                  <Link
                    to={homePath}
                    className="dropdown-item"
                    onClick={() => {
                      setProfileMenuOpen(false);
                      onCloseMobile();
                    }}
                  >
                    Go to Dashboard
                  </Link>
                </div>
              )}

              <button
                type="button"
                onClick={handleLogout}
                className="btn-logout-full"
              >
                <IconLogout size={14} />
                <span>Sign Out</span>
              </button>
            </div>
          )}
        </div>
      </aside>
    </>
  );
}
