import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import AppointmentCard from '../components/AppointmentCard';
import {
  IconCalendar,
  IconClipboard,
  IconClock,
} from '../components/Icons';
import { useAuth } from '../context/AuthContext';
import { APPOINTMENT_STATUSES, apiRequest } from '../utils/api';

export default function MyAppointmentsPage() {
  const { token, logout } = useAuth();
  const navigate = useNavigate();

  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionMessage, setActionMessage] = useState('');
  const [cancellingId, setCancellingId] = useState(null);

  const [statusFilter, setStatusFilter] = useState('All');
  const [visitTypeFilter, setVisitTypeFilter] = useState('All');

  useEffect(() => {
    let active = true;

    async function fetchMyAppointments() {
      setLoading(true);
      setError('');
      try {
        const data = await apiRequest('/api/v1/appointments/my', { token });
        if (!active) return;
        setAppointments(data.appointments || []);
      } catch (err) {
        if (!active) return;
        if (err.status === 401) {
          logout();
          navigate('/', { replace: true });
          return;
        }
        setError(err.message || 'Failed to load appointments.');
      } finally {
        if (active) setLoading(false);
      }
    }

    fetchMyAppointments();
    return () => {
      active = false;
    };
  }, [token, logout, navigate]);

  const handleCancel = async (appointmentId) => {
    setError('');
    setActionMessage('');
    setCancellingId(appointmentId);
    try {
      const data = await apiRequest(
        `/api/v1/appointments/${appointmentId}/cancel`,
        {
          method: 'PATCH',
          token,
        }
      );

      const updated = data.appointment;
      setAppointments((prev) =>
        prev.map((appt) =>
          appt._id === updated._id
            ? { ...appt, ...updated, doctorId: appt.doctorId }
            : appt
        )
      );
      setActionMessage(
        `Appointment ${updated.appointmentNo} has been cancelled.`
      );
    } catch (err) {
      if (err.status === 401) {
        logout();
        navigate('/', { replace: true });
        return;
      }
      setError(err.message || 'Failed to cancel appointment.');
    } finally {
      setCancellingId(null);
    }
  };

  const filteredAppointments = appointments.filter((appt) => {
    const matchesStatus =
      statusFilter === 'All' || appt.status === statusFilter;
    const matchesVisitType =
      visitTypeFilter === 'All' || appt.visitType === visitTypeFilter;
    return matchesStatus && matchesVisitType;
  });

  const activeCount = appointments.filter((appt) =>
    ['booked', 'checked-in', 'in-consultation'].includes(appt.status)
  ).length;
  const completedCount = appointments.filter(
    (appt) => appt.status === 'completed'
  ).length;

  return (
    <section>
      <div className="dashboard-header-row">
        <div className="page-header">
          <h1>My Appointments</h1>
          <p className="page-subtitle">
            View scheduled consultations, filter by status or visit type, and
            manage bookings.
          </p>
        </div>
        <Link to="/book" className="btn btn-teal">
          + Book Appointment
        </Link>
      </div>

      {!loading && appointments.length > 0 && (
        <div className="stats-row">
          <div className="stat-card">
            <div className="stat-content">
              <span className="stat-label">Total Bookings</span>
              <strong className="stat-value">{appointments.length}</strong>
              <span className="stat-sub">All recorded visits</span>
            </div>
            <div className="stat-icon-box">
              <IconClipboard size={19} />
            </div>
          </div>

          <div className="stat-card">
            <div className="stat-content">
              <span className="stat-label">Active Visits</span>
              <strong className="stat-value stat-teal">{activeCount}</strong>
              <span className="stat-sub">Booked or in progress</span>
            </div>
            <div className="stat-icon-box">
              <IconClock size={19} />
            </div>
          </div>

          <div className="stat-card">
            <div className="stat-content">
              <span className="stat-label">Completed</span>
              <strong className="stat-value">{completedCount}</strong>
              <span className="stat-sub">Finished consultations</span>
            </div>
            <div className="stat-icon-box">
              <IconCalendar size={19} />
            </div>
          </div>
        </div>
      )}

      {error && (
        <div className="alert alert-error" role="alert">
          {error}
        </div>
      )}

      {actionMessage && (
        <div className="alert alert-success" role="status">
          {actionMessage}
        </div>
      )}

      <div className="filters-bar">
        <div className="filter-group">
          <label htmlFor="statusFilter">Status</label>
          <select
            id="statusFilter"
            className="form-control"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="All">All</option>
            {APPOINTMENT_STATUSES.map((status) => (
              <option key={status} value={status}>
                {status}
              </option>
            ))}
          </select>
        </div>

        <div className="filter-group">
          <label htmlFor="visitTypeFilter">Visit Type</label>
          <select
            id="visitTypeFilter"
            className="form-control"
            value={visitTypeFilter}
            onChange={(e) => setVisitTypeFilter(e.target.value)}
          >
            <option value="All">All</option>
            <option value="in-person">in-person</option>
            <option value="video">video</option>
          </select>
        </div>

        <div className="filter-summary">
          <span>
            Showing <strong>{filteredAppointments.length}</strong> of{' '}
            <strong>{appointments.length}</strong> appointment(s)
          </span>
          {(statusFilter !== 'All' || visitTypeFilter !== 'All') && (
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => {
                setStatusFilter('All');
                setVisitTypeFilter('All');
              }}
            >
              Reset Filters
            </button>
          )}
        </div>
      </div>

      {loading ? (
        <div className="state-box">
          <div className="spinner" aria-hidden="true" />
          <p>Loading your appointments...</p>
        </div>
      ) : appointments.length === 0 ? (
        <div className="state-box">
          <p className="state-title">No appointments booked yet</p>
          <p>Schedule your first clinic or video consultation in seconds.</p>
          <Link to="/book" className="btn btn-teal" style={{ marginTop: '1rem' }}>
            Book an Appointment
          </Link>
        </div>
      ) : filteredAppointments.length === 0 ? (
        <div className="state-box">
          <p className="state-title">No matching appointments</p>
          <p>Try adjusting your status or visit-type filters.</p>
        </div>
      ) : (
        <div className="appointments-grid">
          {filteredAppointments.map((appt) => (
            <AppointmentCard
              key={appt._id}
              appointmentNo={appt.appointmentNo}
              doctorName={appt.doctorId?.name || 'Doctor'}
              specialization={appt.doctorId?.specialization}
              date={appt.date}
              timeSlot={appt.timeSlot}
              visitType={appt.visitType}
              status={appt.status}
              fee={appt.fee}
              cancelling={cancellingId === appt._id}
              onCancel={() => handleCancel(appt._id)}
            />
          ))}
        </div>
      )}
    </section>
  );
}
