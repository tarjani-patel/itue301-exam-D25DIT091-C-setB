import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  IconBuilding,
  IconClock,
  IconStethoscope,
  IconVideo,
} from '../components/Icons';
import { useAuth } from '../context/AuthContext';
import { ALLOWED_TIME_SLOTS, apiRequest } from '../utils/api';

function formatDisplayDate(isoDate) {
  if (!isoDate || !/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) return isoDate || '-';
  const [year, month, day] = isoDate.split('-');
  return `${day}/${month}/${year}`;
}

function getTodayLocalISO() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export default function BookAppointmentPage() {
  const { user, token, logout } = useAuth();
  const navigate = useNavigate();

  const [doctors, setDoctors] = useState([]);
  const [loadingDoctors, setLoadingDoctors] = useState(true);
  const [doctorsError, setDoctorsError] = useState('');
  const [specializationFilter, setSpecializationFilter] = useState('All');

  const [doctorId, setDoctorId] = useState('');
  const [date, setDate] = useState(getTodayLocalISO());
  const [timeSlot, setTimeSlot] = useState(ALLOWED_TIME_SLOTS[0]);
  const [visitType, setVisitType] = useState('in-person');

  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [validationErrors, setValidationErrors] = useState([]);
  const [bookedAppointment, setBookedAppointment] = useState(null);

  useEffect(() => {
    let active = true;

    async function loadDoctors() {
      setLoadingDoctors(true);
      setDoctorsError('');
      try {
        const data = await apiRequest('/api/v1/doctors');
        if (!active) return;
        const list = data.doctors || [];
        setDoctors(list);
        const firstAvailable = list.find((doc) => doc.isAvailable);
        if (firstAvailable) {
          setDoctorId(firstAvailable._id);
        } else if (list.length > 0) {
          setDoctorId(list[0]._id);
        }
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

  const selectedDoctor = doctors.find((doc) => doc._id === doctorId) || null;

  const isSelectedDoctorUnavailable =
    selectedDoctor && !selectedDoctor.isAvailable;

  // Derived payable fee during render: in-person = 100%, video = 80% rounded to nearest rupee.
  const payableFee = selectedDoctor
    ? visitType === 'video'
      ? Math.round(selectedDoctor.consultationFee * 0.8)
      : selectedDoctor.consultationFee
    : 0;

  const videoSavings =
    selectedDoctor && visitType === 'video'
      ? selectedDoctor.consultationFee - payableFee
      : 0;

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSubmitError('');
    setValidationErrors([]);
    setBookedAppointment(null);

    if (!doctorId) {
      setSubmitError('Please select a doctor.');
      return;
    }

    if (isSelectedDoctorUnavailable) {
      setSubmitError(
        `${selectedDoctor.name} is currently unavailable. Please choose an available doctor.`
      );
      return;
    }

    setSubmitting(true);
    try {
      const data = await apiRequest('/api/v1/appointments', {
        method: 'POST',
        token,
        body: {
          doctorId,
          date,
          timeSlot,
          visitType,
        },
      });
      setBookedAppointment(data.appointment);
    } catch (err) {
      if (err.status === 401) {
        logout();
        navigate('/', { replace: true });
        return;
      }

      if (err.status === 409) {
        setSubmitError(
          `Slot Unavailable (409): ${err.message || 'This slot is already booked.'}`
        );
      } else {
        setSubmitError(err.message || 'Unable to book appointment.');
      }

      if (err.errors?.length) {
        setValidationErrors(err.errors);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const specializations = [
    'All',
    ...Array.from(new Set(doctors.map((doc) => doc.specialization))),
  ];

  const visibleDoctors =
    specializationFilter === 'All'
      ? doctors
      : doctors.filter((doc) => doc.specialization === specializationFilter);

  const availableDoctorsCount = doctors.filter((d) => d.isAvailable).length;

  return (
    <section>
      <div className="dashboard-header-row">
        <div className="page-header">
          <h1>Patient Dashboard &amp; Booking</h1>
          <p className="page-subtitle">
            {user?.name ? `Welcome back, ${user.name}. ` : ''}Browse
            specialists and schedule your consultation.
          </p>
        </div>
        <Link to="/my-appointments" className="btn btn-primary">
          My Appointments →
        </Link>
      </div>

      {!loadingDoctors && !doctorsError && (
        <div className="stats-row">
          <div className="stat-card">
            <div className="stat-content">
              <span className="stat-label">Available Specialists</span>
              <strong className="stat-value stat-teal">
                {availableDoctorsCount} / {doctors.length}
              </strong>
              <span className="stat-sub">Ready for consultation</span>
            </div>
            <div className="stat-icon-box">
              <IconStethoscope size={19} />
            </div>
          </div>

          <div className="stat-card">
            <div className="stat-content">
              <span className="stat-label">Clinic Hours</span>
              <strong className="stat-value">09:00 – 12:30</strong>
              <span className="stat-sub">8 daily 30-min slots</span>
            </div>
            <div className="stat-icon-box">
              <IconClock size={19} />
            </div>
          </div>

          <div className="stat-card">
            <div className="stat-content">
              <span className="stat-label">Video Consultation</span>
              <strong className="stat-value">20% Discount</strong>
              <span className="stat-sub">Calculated automatically</span>
            </div>
            <div className="stat-icon-box">
              <IconVideo size={19} />
            </div>
          </div>
        </div>
      )}

      {loadingDoctors ? (
        <div className="state-box">
          <div className="spinner" aria-hidden="true" />
          <p>Loading clinic doctors...</p>
        </div>
      ) : doctorsError ? (
        <div className="alert alert-error" role="alert">
          {doctorsError}
        </div>
      ) : doctors.length === 0 ? (
        <div className="state-box">
          No doctors are currently listed in the clinic directory.
        </div>
      ) : (
        <>
          <div className="section-heading-row">
            <h2 className="section-title">1. Doctor Directory</h2>
            <div
              className="spec-pills"
              role="group"
              aria-label="Filter doctors by specialization"
            >
              {specializations.map((spec) => (
                <button
                  key={spec}
                  type="button"
                  className={`spec-pill ${
                    specializationFilter === spec ? 'active' : ''
                  }`}
                  onClick={() => setSpecializationFilter(spec)}
                >
                  {spec}
                </button>
              ))}
            </div>
          </div>

          <div className="doctor-cards-grid">
            {visibleDoctors.map((doc) => {
              const isSelected = doc._id === doctorId;
              return (
                <button
                  key={doc._id}
                  type="button"
                  onClick={() => {
                    setDoctorId(doc._id);
                    setSubmitError('');
                  }}
                  className={`doctor-mini-card doctor-select-card ${
                    isSelected ? 'selected' : ''
                  } ${doc.isAvailable ? '' : 'unavailable'}`}
                  aria-pressed={isSelected}
                >
                  <div className="doctor-card-header">
                    <div className="doctor-mini-name">{doc.name}</div>
                    {isSelected && (
                      <span className="selected-pill">Selected</span>
                    )}
                  </div>
                  <div className="doctor-mini-spec">{doc.specialization}</div>
                  <div className="doctor-mini-meta">
                    <span className="doctor-fee-text">
                      ₹{doc.consultationFee}
                    </span>
                    <span
                      className={`badge ${
                        doc.isAvailable
                          ? 'status-completed'
                          : 'status-cancelled'
                      }`}
                    >
                      {doc.isAvailable ? 'Available' : 'Unavailable'}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>

          <div className="booking-layout">
            <div className="card">
              <h2 className="section-title">2. Appointment Details</h2>

              {bookedAppointment && (
                <div className="alert alert-success" role="status">
                  <div>
                    <strong>Appointment Confirmed!</strong> Reference Number:{' '}
                    <strong>{bookedAppointment.appointmentNo}</strong>
                  </div>
                  <div className="confirmation-meta">
                    Slot: {bookedAppointment.timeSlot} | Mode:{' '}
                    {bookedAppointment.visitType} | Fee Paid: ₹
                    {bookedAppointment.fee}
                  </div>
                  <div style={{ marginTop: '0.5rem' }}>
                    <Link to="/my-appointments" className="link-inline">
                      View in My Appointments →
                    </Link>
                  </div>
                </div>
              )}

              {submitError && (
                <div className="alert alert-error" role="alert">
                  <div>{submitError}</div>
                  {validationErrors.length > 0 && (
                    <ul className="alert-list">
                      {validationErrors.map((msg) => (
                        <li key={msg}>{msg}</li>
                      ))}
                    </ul>
                  )}
                </div>
              )}

              {isSelectedDoctorUnavailable && (
                <div className="alert alert-info">
                  <strong>{selectedDoctor.name}</strong> is marked unavailable.
                  Select an available doctor above to confirm a booking.
                </div>
              )}

              <form onSubmit={handleSubmit} className="form-stack">
                <div className="form-grid">
                  <div className="form-group">
                    <label htmlFor="doctorId">Doctor</label>
                    <select
                      id="doctorId"
                      className="form-control"
                      value={doctorId}
                      onChange={(e) => {
                        setDoctorId(e.target.value);
                        setSubmitError('');
                      }}
                      required
                    >
                      {doctors.map((doc) => (
                        <option key={doc._id} value={doc._id}>
                          {doc.name} — {doc.specialization} (₹
                          {doc.consultationFee})
                          {doc.isAvailable ? '' : ' [Unavailable]'}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="form-group">
                    <label htmlFor="date">Appointment Date</label>
                    <input
                      id="date"
                      type="date"
                      className="form-control"
                      min={getTodayLocalISO()}
                      value={date}
                      onChange={(e) => setDate(e.target.value)}
                      required
                    />
                  </div>
                </div>

                <div className="form-group">
                  <label>Time Slot (8 Permitted Clinic Slots)</label>
                  <div className="slot-grid" role="group" aria-label="Time slots">
                    {ALLOWED_TIME_SLOTS.map((slot) => (
                      <button
                        key={slot}
                        type="button"
                        className={`slot-btn ${
                          timeSlot === slot ? 'selected' : ''
                        }`}
                        aria-pressed={timeSlot === slot}
                        onClick={() => setTimeSlot(slot)}
                      >
                        {slot}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="form-group">
                  <label>Visit Type</label>
                  <div className="radio-group">
                    <label
                      className={`radio-option ${
                        visitType === 'in-person' ? 'selected' : ''
                      }`}
                    >
                      <input
                        type="radio"
                        name="visitType"
                        value="in-person"
                        checked={visitType === 'in-person'}
                        onChange={(e) => setVisitType(e.target.value)}
                      />
                      <IconBuilding size={16} />
                      <span>In-Person (100% Fee)</span>
                    </label>

                    <label
                      className={`radio-option ${
                        visitType === 'video' ? 'selected' : ''
                      }`}
                    >
                      <input
                        type="radio"
                        name="visitType"
                        value="video"
                        checked={visitType === 'video'}
                        onChange={(e) => setVisitType(e.target.value)}
                      />
                      <IconVideo size={16} />
                      <span>Video (20% Off)</span>
                    </label>
                  </div>
                </div>

                <button
                  type="submit"
                  className="btn btn-teal"
                  disabled={submitting || isSelectedDoctorUnavailable}
                >
                  {submitting ? 'Booking Appointment...' : 'Confirm Appointment'}
                </button>
              </form>
            </div>

            <aside className="fee-summary">
              <h2 className="section-title">Booking Summary</h2>
              {selectedDoctor ? (
                <>
                  <div className="fee-row">
                    <span>Doctor</span>
                    <strong>{selectedDoctor.name}</strong>
                  </div>
                  <div className="fee-row">
                    <span>Specialization</span>
                    <span>{selectedDoctor.specialization}</span>
                  </div>
                  <div className="fee-row">
                    <span>Availability</span>
                    <span
                      className={`badge ${
                        selectedDoctor.isAvailable
                          ? 'status-completed'
                          : 'status-cancelled'
                      }`}
                    >
                      {selectedDoctor.isAvailable ? 'Available' : 'Unavailable'}
                    </span>
                  </div>
                  <div className="fee-row">
                    <span>Date &amp; Slot</span>
                    <span>
                      {formatDisplayDate(date)} · {timeSlot}
                    </span>
                  </div>
                  <div className="fee-row">
                    <span>Visit Type</span>
                    <span>
                      {visitType === 'video' ? 'Video (VIDEO)' : 'In-Person'}
                    </span>
                  </div>
                  <div className="fee-row">
                    <span>Consultation Fee</span>
                    <span>₹{selectedDoctor.consultationFee}</span>
                  </div>
                  {videoSavings > 0 && (
                    <div className="fee-row fee-discount">
                      <span>Video Discount (20%)</span>
                      <span>-₹{videoSavings}</span>
                    </div>
                  )}
                  <div className="fee-row fee-total">
                    <span>Payable Fee</span>
                    <span>₹{payableFee}</span>
                  </div>
                </>
              ) : (
                <p className="page-subtitle">Select a doctor to see fees.</p>
              )}
            </aside>
          </div>
        </>
      )}
    </section>
  );
}
