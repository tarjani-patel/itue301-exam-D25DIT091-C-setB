import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useDashboard } from '../context/DashboardContext';
import { getDefaultRouteForRole } from '../utils/api';
import { getInitials } from '../utils/formatters';
import {
  IconBell,
  IconChevronDown,
  IconLogout,
  IconMenu,
  IconSearch,
} from './Icons';
import Navbar from './Navbar';

export default function DashboardLayout({ children }) {
  const { user, token, role, logout } = useAuth();
  const { searchQuery, setSearchQuery, notifications } = useDashboard();
  const navigate = useNavigate();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);

  if (!token) {
    return (
      <div className="auth-shell">
        <main className="auth-main">{children}</main>
      </div>
    );
  }

  const homePath = getDefaultRouteForRole(role);

  const handleLogout = () => {
    setUserMenuOpen(false);
    setNotifOpen(false);
    logout();
    navigate('/');
  };

  return (
    <div className="dashboard-shell">
      <Navbar
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
      />

      <div className="dashboard-content-wrap">
        <header className="topbar">
          <div className="topbar-left">
            <button
              type="button"
              className="topbar-menu-btn"
              onClick={() => setMobileOpen((prev) => !prev)}
              aria-label="Open navigation menu"
              aria-expanded={mobileOpen}
            >
              <IconMenu size={19} />
            </button>

            <div className="topbar-search">
              <IconSearch size={16} />
              <input
                type="search"
                className="topbar-search-input"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search doctors, patients, or appointment no..."
                aria-label="Global search"
              />
              {searchQuery && (
                <button
                  type="button"
                  className="search-clear-btn"
                  onClick={() => setSearchQuery('')}
                  aria-label="Clear search"
                >
                  ×
                </button>
              )}
            </div>
          </div>

          <div className="topbar-right">
            <span className="role-indicator-pill">Role: {role}</span>

            <div className="topbar-dropdown-wrap">
              <button
                type="button"
                className="topbar-icon-btn"
                onClick={() => {
                  setNotifOpen((prev) => !prev);
                  setUserMenuOpen(false);
                }}
                aria-label="Notifications"
                aria-expanded={notifOpen}
              >
                <IconBell size={18} />
                {notifications.length > 0 && (
                  <span className="notif-badge">{notifications.length}</span>
                )}
              </button>

              {notifOpen && (
                <div className="topbar-dropdown notif-dropdown">
                  <div className="dropdown-header">Notifications</div>
                  {notifications.length === 0 ? (
                    <div className="dropdown-empty">
                      No active alerts right now.
                    </div>
                  ) : (
                    <ul className="notif-list">
                      {notifications.map((item) => (
                        <li key={item.id} className="notif-item">
                          <div className="notif-title">{item.title}</div>
                          {item.detail && (
                            <div className="notif-detail">{item.detail}</div>
                          )}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}
            </div>

            {user && (
              <div className="topbar-dropdown-wrap">
                <button
                  type="button"
                  className="topbar-user-btn"
                  onClick={() => {
                    setUserMenuOpen((prev) => !prev);
                    setNotifOpen(false);
                  }}
                  aria-expanded={userMenuOpen}
                >
                  <span className="topbar-avatar">
                    {getInitials(user.name)}
                  </span>
                  <span className="topbar-user-name">{user.name}</span>
                  <IconChevronDown size={14} />
                </button>

                {userMenuOpen && (
                  <div className="topbar-dropdown user-dropdown">
                    <div className="dropdown-header">{user.name}</div>
                    <div className="dropdown-meta">{user.email}</div>
                    <div className="dropdown-meta">
                      Signed in as <strong>{role}</strong>
                    </div>
                    <div className="dropdown-divider" />
                    <Link
                      to={homePath}
                      className="dropdown-link"
                      onClick={() => setUserMenuOpen(false)}
                    >
                      Dashboard Home
                    </Link>
                    <button
                      type="button"
                      className="dropdown-link dropdown-danger"
                      onClick={handleLogout}
                    >
                      <IconLogout size={14} />
                      <span>Sign Out</span>
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </header>

        <main className="dashboard-main">{children}</main>
      </div>
    </div>
  );
}
