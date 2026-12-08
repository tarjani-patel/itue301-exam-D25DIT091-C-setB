import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AppointmentActivityChart,
  AppointmentStatusChart,
} from '../components/Charts';
import DataTable from '../components/DataTable';
import {
  IconActivity,
  IconCalendar,
  IconCheckCircle,
  IconClipboard,
  IconClock,
  IconRefresh,
  IconStethoscope,
} from '../components/Icons';
import KpiCard from '../components/KpiCard';
import StatusBadge from '../components/StatusBadge';
import { useAuth } from '../context/AuthContext';
import { useDashboard } from '../context/DashboardContext';
import { APPOINTMENT_STATUSES, apiRequest } from '../utils/api';
import {
  formatDateDDMMYYYY,
  formatTodayLong,
  getInitials,
} from '../utils/formatters';

const NEXT_STATUS_ACTION = {
  booked: { nextStatus: 'checked-in', label: 'Mark Checked-In' },
  'checked-in': { nextStatus: 'in-consultation', label: 'Start Consultation' },
  'in-consultation': { nextStatus: 'completed', label: 'Mark Completed' },
};

export default function DoctorPanel({ section = 'overview' }) {
  const { token, logout } = useAuth();
  const { searchQuery, setNotifications } = useDashboard();
  const navigate = useNavigate();

  const [doctorProfile, setDoctorProfile] = useState(null);
  const [doctorRecord, setDoctorRecord] = useState(null);
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [statusFilter, setStatusFilter] = useState('All');
  const [rowStatusMessage, setRowStatusMessage] = useState('');
  const [rowStatusError, setRowStatusError] = useState('');
  const [updatingRowId, setUpdatingRowId] = useState(null);

  const [availabilityMessage, setAvailabilityMessage] = useState('');
  const [availabilityError, setAvailabilityError] = useState('');
  const [togglingAvailability, setTogglingAvailability] = useState(false);

  const loadDoctorWorkspace = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [apptsRes, doctorsRes] = await Promise.all([
        apiRequest('/api/v1/appointments/doctor', { token }),
        apiRequest('/api/v1/doctors'),
      ]);

      const profile = apptsRes.doctor || null;
      const list = apptsRes.appointments || [];
      const allDoctors = doctorsRes.doctors || [];
      const matchedDoctor = profile
        ? allDoctors.find((d) => String(d._id) === String(profile.id)) || null
        : null;

      setDoctorProfile(profile);
      setDoctorRecord(matchedDoctor);
      setAppointments(list);

      const bookedCount = list.filter((a) => a.status === 'booked').length;
      const alerts = [];
      if (bookedCount > 0) {
        alerts.push({
          id: 'doc-booked',
          title: `${bookedCount} booked appointment(s)`,
          detail: 'Ready for check-in when patients arrive.',
        });
      }
      if (matchedDoctor && !matchedDoctor.isAvailable) {
        alerts.push({
          id: 'doc-unavail',
          title: 'Your availability is currently paused',
          detail: 'Patients cannot book new slots until enabled.',
        });
      }
      setNotifications(alerts);
    } catch (err) {
      if (err.status === 401) {
        logout();
        navigate('/', { replace: true });
        return;
      }
      setError(err.message || 'Failed to load doctor dashboard.');
    } finally {
      setLoading(false);
    }
  }, [token, logout, navigate, setNotifications]);

  useEffect(() => {
    loadDoctorWorkspace();
  }, [loadDoctorWorkspace]);

  useEffect(() => {
    setRowStatusMessage('');
    setRowStatusError('');
    setAvailabilityMessage('');
    setAvailabilityError('');
  }, [section]);

  const handleRowTransition = async (apptId, targetStatus) => {
    setRowStatusError('');
    setRowStatusMessage('');
    setUpdatingRowId(apptId);
    try {
      const data = await apiRequest(`/api/v1/appointments/${apptId}/status`, {
        method: 'PATCH',
        token,
        body: { status: targetStatus },
      });

      const updated = data.appointment;
      setAppointments((prev) =>
        prev.map((appt) =>
          appt._id === updated._id
            ? { ...appt, ...updated, patientId: appt.patientId }
            : appt
        )
      );
      setRowStatusMessage(
        `Appointment ${updated.appointmentNo} moved to "${updated.status}".`
      );
    } catch (err) {
      if (err.status === 401) {
        logout();
        navigate('/', { replace: true });
        return;
      }
      setRowStatusError(err.message || 'Failed to update appointment status.');
    } finally {
      setUpdatingRowId(null);
    }
  };

  const handleToggleMyAvailability = async () => {
    if (!doctorRecord?._id) return;
    setAvailabilityMessage('');
    setAvailabilityError('');
    setTogglingAvailability(true);
    try {
      const data = await apiRequest(`/api/v1/doctors/${doctorRecord._id}`, {
        method: 'PATCH',
        token,
      });
      setDoctorRecord(data.doctor);
      setAvailabilityMessage(
        `Your availability is now ${
          data.doctor.isAvailable ? 'Available' : 'Unavailable'
        }.`
      );
    } catch (err) {
      if (err.status === 401) {
        logout();
        navigate('/', { replace: true });
        return;
      }
      setAvailabilityError(
        err.message || 'Failed to update your availability.'
      );
    } finally {
      setTogglingAvailability(false);
    }
  };

  const statusCounts = useMemo(() => {
    const counts = {
      booked: 0,
      'checked-in': 0,
      'in-consultation': 0,
      completed: 0,
      cancelled: 0,
    };
    for (const appt of appointments) {
      if (Object.prototype.hasOwnProperty.call(counts, appt.status)) {
        counts[appt.status] += 1;
      }
    }
    return counts;
  }, [appointments]);

  const inProgressCount =
    statusCounts['checked-in'] + statusCounts['in-consultation'];

  const recentPatients = useMemo(() => {
    const seen = new Map();
    for (const appt of appointments) {
      const p = appt.patientId;
      if (p && p._id && !seen.has(String(p._id))) {
        seen.set(String(p._id), {
          id: p._id,
          name: p.name,
          email: p.email,
          phone: p.phone,
          lastDate: appt.date,
        });
      }
    }
    return Array.from(seen.values()).slice(0, 5);
  }, [appointments]);

  const normalizedQuery = searchQuery.trim().toLowerCase();
  const filteredAppointments = useMemo(() => {
    return appointments.filter((appt) => {
      const matchesStatus =
        statusFilter === 'All' || appt.status === statusFilter;
      const matchesQuery =
        !normalizedQuery ||
        (appt.appointmentNo || '').toLowerCase().includes(normalizedQuery) ||
        (appt.patientId?.name || '').toLowerCase().includes(normalizedQuery) ||
        (appt.patientId?.phone || '').includes(normalizedQuery);
      return matchesStatus && matchesQuery;
    });
  }, [appointments, statusFilter, normalizedQuery]);

  const pageHeading =
    section === 'appointments'
      ? 'My Appointments'
      : section === 'availability'
        ? 'My Availability'
        : 'Your Day at a Glance';

  return (
    <section>
      <div className="page-top-bar">
        <div className="page-header">
          <h1>{pageHeading}</h1>
          <p className="page-subtitle">
            {doctorProfile
              ? `${doctorProfile.name} · ${doctorProfile.specialization}`
              : 'Manage your scheduled consultations and clinic availability.'}
          </p>
        </div>

        <div className="page-top-actions">
          <span className="date-chip">
            <IconCalendar size={15} />
            <span>{formatTodayLong()}</span>
          </span>
          <button
            type="button"
            className="btn btn-outline"
            onClick={loadDoctorWorkspace}
            disabled={loading}
          >
            <IconRefresh size={15} />
            <span>{loading ? 'Refreshing...' : 'Refresh'}</span>
          </button>
        </div>
      </div>

      {loading ? (
        <div className="state-box">
          <div className="spinner" aria-hidden="true" />
          <p>Loading doctor workspace...</p>
        </div>
      ) : error ? (
        <div className="state-box">
          <div className="alert alert-error" role="alert">
            {error}
          </div>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={loadDoctorWorkspace}
          >
            Retry
          </button>
        </div>
      ) : section === 'overview' ? (
        <>
          <div className="kpi-grid-4">
            <KpiCard
              label="My Appointments"
              value={appointments.length}
              supportingText="Assigned to your profile"
              icon={<IconClipboard size={20} />}
              tone="navy"
            />
            <KpiCard
              label="Booked"
              value={statusCounts.booked}
              supportingText="Awaiting check-in"
              icon={<IconCalendar size={20} />}
              tone="navy"
            />
            <KpiCard
              label="In Progress"
              value={inProgressCount}
              supportingText="Checked-in or consulting"
              icon={<IconClock size={20} />}
              tone="teal"
            />
            <KpiCard
              label="Completed"
              value={statusCounts.completed}
              supportingText={`${statusCounts.cancelled} cancelled`}
              icon={<IconCheckCircle size={20} />}
              tone="green"
            />
          </div>

          <div className="charts-grid">
            <AppointmentActivityChart appointments={appointments} />
            <AppointmentStatusChart statusCounts={statusCounts} />
          </div>

          <div className="overview-bottom-grid">
            <div className="card">
              <div className="section-heading-row">
                <h2 className="section-title">Recent Appointments</h2>
                <Link to="/doctor/appointments" className="link-inline">
                  Manage All →
                </Link>
              </div>
              <DataTable
                columns={['Appointment No', 'Patient', 'Date & Time', 'Status']}
                rows={appointments.slice(0, 5)}
                emptyTitle="No appointments scheduled"
                emptyMessage="Booked patient consultations will appear here."
                renderRow={(appt) => (
                  <>
                    <td>
                      <span className="appointment-no">
                        {appt.appointmentNo}
                      </span>
                    </td>
                    <td>{appt.patientId?.name || 'Patient'}</td>
                    <td className="tabular-cell">
                      {formatDateDDMMYYYY(appt.date)} · {appt.timeSlot}
                    </td>
                    <td>
                      <StatusBadge status={appt.status} />
                    </td>
                  </>
                )}
              />
            </div>

            <div className="card">
              <div className="section-heading-row">
                <h2 className="section-title">Patients Scheduled</h2>
                <Link to="/doctor/availability" className="link-inline">
                  Availability →
                </Link>
              </div>
              {recentPatients.length === 0 ? (
                <div className="state-box">No patient bookings yet.</div>
              ) : (
                <ul className="registration-list">
                  {recentPatients.map((p) => (
                    <li key={p.id} className="registration-item">
                      <div className="reg-left">
                        <div className="reg-avatar" aria-hidden="true">
                          {getInitials(p.name)}
                        </div>
                        <div>
                          <div className="reg-name">{p.name}</div>
                          <div className="reg-email">{p.phone || p.email}</div>
                        </div>
                      </div>
                      <span className="reg-date tabular-cell">
                        {formatDateDDMMYYYY(p.lastDate)}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </>
      ) : section === 'appointments' ? (
        <>
          <div className="filters-bar">
            <div className="filter-group">
              <label htmlFor="docApptStatusFilter">Filter by Status</label>
              <select
                id="docApptStatusFilter"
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
            <div className="filter-summary">
              <span>
                Showing <strong>{filteredAppointments.length}</strong> of{' '}
                <strong>{appointments.length}</strong> appointment(s)
              </span>
            </div>
          </div>

          <div className="card">
            <div className="section-heading-row">
              <h2 className="section-title">Scheduled Consultations</h2>
              <span className="page-subtitle">
                Booked → Checked-In → In-Consultation → Completed
              </span>
            </div>

            {rowStatusMessage && (
              <div className="alert alert-success" role="status">
                {rowStatusMessage}
              </div>
            )}
            {rowStatusError && (
              <div className="alert alert-error" role="alert">
                {rowStatusError}
              </div>
            )}

            <DataTable
              columns={[
                'Appointment No',
                'Patient',
                'Date',
                'Time Slot',
                'Visit Type',
                'Fee',
                'Status',
                'Action',
              ]}
              rows={filteredAppointments}
              emptyTitle="No appointments found"
              emptyMessage="No patient appointments match your current filter."
              renderRow={(appt) => {
                const transition = NEXT_STATUS_ACTION[appt.status];
                const isUpdating = updatingRowId === appt._id;
                return (
                  <>
                    <td>
                      <span className="appointment-no">
                        {appt.appointmentNo}
                      </span>
                    </td>
                    <td>
                      <div className="contact-cell">
                        <strong>{appt.patientId?.name || 'Patient'}</strong>
                        <span className="contact-phone">
                          {appt.patientId?.phone || appt.patientId?.email || '-'}
                        </span>
                      </div>
                    </td>
                    <td className="tabular-cell">
                      {formatDateDDMMYYYY(appt.date)}
                    </td>
                    <td className="tabular-cell">{appt.timeSlot}</td>
                    <td>
                      {appt.visitType === 'video' ? (
                        <span className="video-tag">VIDEO</span>
                      ) : (
                        <span>In-Person</span>
                      )}
                    </td>
                    <td className="tabular-cell">₹{appt.fee}</td>
                    <td>
                      <StatusBadge status={appt.status} />
                    </td>
                    <td>
                      {transition ? (
                        <button
                          type="button"
                          className="btn btn-teal btn-sm"
                          disabled={isUpdating}
                          onClick={() =>
                            handleRowTransition(appt._id, transition.nextStatus)
                          }
                        >
                          {isUpdating ? 'Updating...' : transition.label}
                        </button>
                      ) : (
                        <span className="action-done-label">
                          {appt.status === 'completed'
                            ? 'Completed'
                            : 'Cancelled'}
                        </span>
                      )}
                    </td>
                  </>
                );
              }}
            />
          </div>
        </>
      ) : (
        <div className="panel-grid">
          <div className="card">
            <h2 className="section-title">My Availability Status</h2>

            {availabilityMessage && (
              <div className="alert alert-success" role="status">
                {availabilityMessage}
              </div>
            )}
            {availabilityError && (
              <div className="alert alert-error" role="alert">
                {availabilityError}
              </div>
            )}

            {doctorRecord ? (
              <div className="availability-profile-card">
                <div className="availability-header">
                  <div className="kpi-icon-box kpi-icon-teal">
                    <IconStethoscope size={22} />
                  </div>
                  <div>
                    <h3>{doctorRecord.name}</h3>
                    <p className="page-subtitle">
                      {doctorRecord.specialization} · Consultation Fee: ₹
                      {doctorRecord.consultationFee}
                    </p>
                  </div>
                </div>

                <div className="availability-status-row">
                  <div>
                    <span className="detail-label">Current Booking Status</span>
                    <div style={{ marginTop: '0.25rem' }}>
                      <StatusBadge
                        status={
                          doctorRecord.isAvailable ? 'available' : 'unavailable'
                        }
                      />
                    </div>
                  </div>

                  <button
                    type="button"
                    className={`btn ${
                      doctorRecord.isAvailable ? 'btn-outline' : 'btn-teal'
                    }`}
                    disabled={togglingAvailability}
                    onClick={handleToggleMyAvailability}
                  >
                    {togglingAvailability
                      ? 'Updating...'
                      : doctorRecord.isAvailable
                        ? 'Pause Availability'
                        : 'Set Available'}
                  </button>
                </div>
              </div>
            ) : (
              <div className="state-box">
                Doctor profile details could not be matched.
              </div>
            )}
          </div>

          <div className="card">
            <h2 className="section-title">Consultation Workflow</h2>
            <p className="page-subtitle" style={{ marginBottom: '1rem' }}>
              Appointments move strictly forward along these stages:
            </p>
            <div className="workflow-steps">
              <StatusBadge status="booked" />
              <span className="workflow-arrow">→</span>
              <StatusBadge status="checked-in" />
              <span className="workflow-arrow">→</span>
              <StatusBadge status="in-consultation" />
              <span className="workflow-arrow">→</span>
              <StatusBadge status="completed" />
            </div>
            <div className="kpi-grid-2" style={{ marginTop: '1rem' }}>
              <KpiCard
                label="Open Slots"
                value="09:00 – 12:30"
                supportingText="8 daily 30-min slots"
                icon={<IconActivity size={18} />}
                tone="navy"
              />
              <KpiCard
                label="My Scheduled"
                value={appointments.length}
                supportingText={`${statusCounts.booked} booked`}
                icon={<IconClipboard size={18} />}
                tone="teal"
              />
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
