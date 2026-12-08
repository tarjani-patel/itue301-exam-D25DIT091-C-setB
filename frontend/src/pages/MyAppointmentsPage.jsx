import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import AppointmentCard from '../components/AppointmentCard';
import {
  IconCheckCircle,
  IconClipboard,
  IconClock,
  IconRefresh,
} from '../components/Icons';
import KpiCard from '../components/KpiCard';
import { useAuth } from '../context/AuthContext';
import { useDashboard } from '../context/DashboardContext';
import { APPOINTMENT_STATUSES, apiRequest } from '../utils/api';

export default function MyAppointmentsPage() {
  const { token, logout } = useAuth();
  const { searchQuery, setNotifications } = useDashboard();
  const navigate = useNavigate();

  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionMessage, setActionMessage] = useState('');
  const [cancellingId, setCancellingId] = useState(null);

  const [statusFilter, setStatusFilter] = useState('All');
  const [visitTypeFilter, setVisitTypeFilter] = useState('All');

  const fetchMyAppointments = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await apiRequest('/api/v1/appointments/my', { token });
      const list = data.appointments || [];
      setAppointments(list);
      const bookedCount = list.filter((a) => a.status === 'booked').length;
      setNotifications(
        bookedCount > 0
          ? [
              {
                id: 'my-booked',
                title: `${bookedCount} upcoming booked visit(s)`,
                detail: 'Check slot time and visit mode.',
              },
            ]
          : []
      );
    } catch (err) {
      if (err.status === 401) {
        logout();
        navigate('/', { replace: true });
        return;
      }
      setError(err.message || 'Failed to load appointments.');
    } finally {
      setLoading(false);
    }
  }, [token, logout, navigate, setNotifications]);

  useEffect(() => {
    fetchMyAppointments();
  }, [fetchMyAppointments]);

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

  const normalizedQuery = searchQuery.trim().toLowerCase();
  const filteredAppointments = appointments.filter((appt) => {
    const matchesStatus =
      statusFilter === 'All' || appt.status === statusFilter;
    const matchesVisitType =
      visitTypeFilter === 'All' || appt.visitType === visitTypeFilter;
    const matchesQuery =
      !normalizedQuery ||
      (appt.appointmentNo || '').toLowerCase().includes(normalizedQuery) ||
      (appt.doctorId?.name || '').toLowerCase().includes(normalizedQuery) ||
      (appt.doctorId?.specialization || '')
        .toLowerCase()
        .includes(normalizedQuery);
    return matchesStatus && matchesVisitType && matchesQuery;
  });

  const activeCount = appointments.filter((appt) =>
    ['booked', 'checked-in', 'in-consultation'].includes(appt.status)
  ).length;
  const completedCount = appointments.filter(
    (appt) => appt.status === 'completed'
  ).length;

  return (
    <section>
      <div className="page-top-bar">
        <div className="page-header">
          <h1>My Appointments</h1>
          <p className="page-subtitle">
            View scheduled consultations, filter by status or visit type, and
            manage bookings.
          </p>
        </div>

        <div className="page-top-actions">
          <button
            type="button"
            className="btn btn-outline"
            onClick={fetchMyAppointments}
            disabled={loading}
          >
            <IconRefresh size={15} />
            <span>Refresh</span>
          </button>
          <Link to="/book" className="btn btn-teal">
            + Book Appointment
          </Link>
        </div>
      </div>

      {!loading && appointments.length > 0 && (
        <div className="kpi-grid-3">
          <KpiCard
            label="Total Bookings"
            value={appointments.length}
            supportingText="All recorded visits"
            icon={<IconClipboard size={20} />}
            tone="navy"
          />
          <KpiCard
            label="Active Visits"
            value={activeCount}
            supportingText="Booked or in progress"
            icon={<IconClock size={20} />}
            tone="teal"
          />
          <KpiCard
            label="Completed"
            value={completedCount}
            supportingText="Finished consultations"
            icon={<IconCheckCircle size={20} />}
            tone="green"
          />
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
          <p>Try adjusting your status, visit-type, or search query.</p>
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
