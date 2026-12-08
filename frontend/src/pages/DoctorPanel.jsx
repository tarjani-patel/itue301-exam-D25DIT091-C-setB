import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  IconClipboard,
  IconClock,
  IconStethoscope,
} from '../components/Icons';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../utils/api';

const DOCTOR_TARGET_STATUSES = ['checked-in', 'in-consultation', 'completed'];

export default function DoctorPanel() {
  const { token, logout } = useAuth();
  const navigate = useNavigate();

  const [doctors, setDoctors] = useState([]);
  const [loadingDoctors, setLoadingDoctors] = useState(true);
  const [doctorsError, setDoctorsError] = useState('');
  const [availabilityMessage, setAvailabilityMessage] = useState('');
  const [togglingId, setTogglingId] = useState(null);

  const [appointmentId, setAppointmentId] = useState('');
  const [nextStatus, setNextStatus] = useState(DOCTOR_TARGET_STATUSES[0]);
  const [updatingStatus, setUpdatingStatus] = useState(false);
  const [statusError, setStatusError] = useState('');
  const [updatedAppointment, setUpdatedAppointment] = useState(null);

  useEffect(() => {
    let active = true;

    async function loadDoctors() {
      setLoadingDoctors(true);
      setDoctorsError('');
      try {
        const data = await apiRequest('/api/v1/doctors');
        if (!active) return;
        setDoctors(data.doctors || []);
      } catch (err) {
        if (!active) return;
        setDoctorsError(err.message || 'Failed to load doctors.');
      } finally {
        if (active) setLoadingDoctors(false);
      }
    }

    loadDoctors();
    return () => {
      active = false;
    };
  }, []);

  const handleToggleAvailability = async (doctorId) => {
    setDoctorsError('');
    setAvailabilityMessage('');
    setTogglingId(doctorId);
    try {
      const data = await apiRequest(`/api/v1/doctors/${doctorId}`, {
        method: 'PATCH',
        token,
      });

      const updatedDoctor = data.doctor;
      setDoctors((prev) =>
        prev.map((doc) => (doc._id === updatedDoctor._id ? updatedDoctor : doc))
      );
      setAvailabilityMessage(
        `${updatedDoctor.name} is now ${
          updatedDoctor.isAvailable ? 'Available' : 'Unavailable'
        }.`
      );
    } catch (err) {
      if (err.status === 401) {
        logout();
        navigate('/', { replace: true });
        return;
      }
      setDoctorsError(err.message || 'Failed to update doctor availability.');
    } finally {
      setTogglingId(null);
    }
  };

  const handleStatusUpdate = async (event) => {
    event.preventDefault();
    setStatusError('');
    setUpdatedAppointment(null);

    const trimmedId = appointmentId.trim();
    if (!trimmedId) {
      setStatusError('Please enter an Appointment ID.');
      return;
    }

    setUpdatingStatus(true);
    try {
      const data = await apiRequest(
        `/api/v1/appointments/${trimmedId}/status`,
        {
          method: 'PATCH',
          token,
          body: { status: nextStatus },
        }
      );
      setUpdatedAppointment(data.appointment);
    } catch (err) {
      if (err.status === 401) {
        logout();
        navigate('/', { replace: true });
        return;
      }
      setStatusError(err.message || 'Failed to update appointment status.');
    } finally {
      setUpdatingStatus(false);
    }
  };

  const availableCount = doctors.filter((doc) => doc.isAvailable).length;
  const unavailableCount = doctors.length - availableCount;

  return (
    <section>
      <div className="page-header">
        <h1>Doctor Panel</h1>
        <p className="page-subtitle">
          Manage doctor availability and progress consultation statuses.
        </p>
      </div>

      <div className="stats-row">
        <div className="stat-card">
          <div className="stat-content">
            <span className="stat-label">Total Doctors</span>
            <strong className="stat-value">{doctors.length}</strong>
            <span className="stat-sub">Clinic roster</span>
          </div>
          <div className="stat-icon-box">
            <IconStethoscope size={19} />
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-content">
            <span className="stat-label">Available Now</span>
            <strong className="stat-value stat-teal">{availableCount}</strong>
            <span className="stat-sub">Open for bookings</span>
          </div>
          <div className="stat-icon-box">
            <IconClock size={19} />
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-content">
            <span className="stat-label">Unavailable</span>
            <strong className="stat-value">{unavailableCount}</strong>
            <span className="stat-sub">Paused availability</span>
          </div>
          <div className="stat-icon-box">
            <IconClipboard size={19} />
          </div>
        </div>
      </div>

      <div className="alert alert-info">
        <strong>API Scope Notice:</strong> The current backend does not expose a
        doctor-specific appointment listing endpoint. You can toggle doctor
        availability directly below and update any appointment sequentially by
        entering its Appointment ID (<code>_id</code>).
      </div>

      <div className="panel-grid">
        <div className="card">
          <h2 className="section-title">Doctor Availability</h2>

          {availabilityMessage && (
            <div className="alert alert-success" role="status">
              {availabilityMessage}
            </div>
          )}

          {doctorsError && (
            <div className="alert alert-error" role="alert">
              {doctorsError}
            </div>
          )}

          {loadingDoctors ? (
            <div className="state-box">
              <div className="spinner" aria-hidden="true" />
              <p>Loading doctors...</p>
            </div>
          ) : doctors.length === 0 ? (
            <div className="state-box">No doctors found.</div>
          ) : (
            <div className="table-responsive">
              <table className="doctor-table">
                <thead>
                  <tr>
                    <th>Doctor</th>
                    <th>Specialization</th>
                    <th>Fee</th>
                    <th>Status</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {doctors.map((doc) => (
                    <tr key={doc._id}>
                      <td>
                        <strong>{doc.name}</strong>
                      </td>
                      <td>{doc.specialization}</td>
                      <td>₹{doc.consultationFee}</td>
                      <td>
                        <span
                          className={`badge ${
                            doc.isAvailable
                              ? 'status-completed'
                              : 'status-cancelled'
                          }`}
                        >
                          {doc.isAvailable ? 'Available' : 'Unavailable'}
                        </span>
                      </td>
                      <td>
                        <button
                          type="button"
                          className="btn btn-primary btn-sm"
                          disabled={togglingId === doc._id}
                          onClick={() => handleToggleAvailability(doc._id)}
                        >
                          {togglingId === doc._id
                            ? 'Updating...'
                            : doc.isAvailable
                              ? 'Set Unavailable'
                              : 'Set Available'}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="card">
          <h2 className="section-title">Appointment Status Workflow</h2>
          <div className="workflow-steps" aria-label="Allowed transition flow">
            <span className="badge status-booked">booked</span>
            <span className="workflow-arrow">→</span>
            <span className="badge status-checked-in">checked-in</span>
            <span className="workflow-arrow">→</span>
            <span className="badge status-in-consultation">
              in-consultation
            </span>
            <span className="workflow-arrow">→</span>
            <span className="badge status-completed">completed</span>
          </div>

          {statusError && (
            <div className="alert alert-error" role="alert">
              {statusError}
            </div>
          )}

          {updatedAppointment && (
            <div className="alert alert-success" role="status">
              <div>
                Appointment <strong>{updatedAppointment.appointmentNo}</strong>{' '}
                updated to <strong>{updatedAppointment.status}</strong>.
              </div>
              <div className="confirmation-meta">
                Slot: {updatedAppointment.timeSlot} | Mode:{' '}
                {updatedAppointment.visitType}
              </div>
            </div>
          )}

          <form onSubmit={handleStatusUpdate} className="form-stack">
            <div className="form-group">
              <label htmlFor="appointmentId">Appointment ID</label>
              <input
                id="appointmentId"
                type="text"
                className="form-control"
                value={appointmentId}
                onChange={(e) => setAppointmentId(e.target.value)}
                placeholder="Paste MongoDB appointment _id"
                required
              />
            </div>

            <div className="form-group">
              <label>Target Status</label>
              <div className="workflow-status-grid">
                {DOCTOR_TARGET_STATUSES.map((status) => (
                  <button
                    key={status}
                    type="button"
                    className={`slot-btn ${
                      nextStatus === status ? 'selected' : ''
                    }`}
                    aria-pressed={nextStatus === status}
                    onClick={() => setNextStatus(status)}
                  >
                    {status}
                  </button>
                ))}
              </div>
            </div>

            <button
              type="submit"
              className="btn btn-teal"
              disabled={updatingStatus}
            >
              {updatingStatus ? 'Updating Status...' : `Move to ${nextStatus}`}
            </button>
          </form>
        </div>
      </div>
    </section>
  );
}
