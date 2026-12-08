import { useState } from 'react';

function formatDateDDMMYYYY(dateInput) {
  if (!dateInput) return '-';
  const parsed = new Date(dateInput);
  if (Number.isNaN(parsed.getTime())) return '-';

  const day = String(parsed.getUTCDate()).padStart(2, '0');
  const month = String(parsed.getUTCMonth() + 1).padStart(2, '0');
  const year = parsed.getUTCFullYear();
  return `${day}/${month}/${year}`;
}

export default function AppointmentCard({
  appointmentNo,
  doctorName,
  specialization,
  date,
  timeSlot,
  visitType,
  status,
  fee,
  onCancel,
  cancelling = false,
}) {
  const [confirmingCancel, setConfirmingCancel] = useState(false);
  const statusClass = `badge status-${status}`;

  const handleConfirmCancel = () => {
    setConfirmingCancel(false);
    if (onCancel) {
      onCancel(appointmentNo);
    }
  };

  return (
    <article className="appointment-card">
      <div className="appointment-card-top">
        <div>
          <div className="appointment-no">{appointmentNo}</div>
          <div className="appointment-doctor">{doctorName}</div>
          {specialization && (
            <div className="appointment-spec">{specialization}</div>
          )}
        </div>

        <div className="appointment-badges">
          {visitType === 'video' && <span className="video-tag">VIDEO</span>}
          <span className={statusClass}>{status}</span>
        </div>
      </div>

      <div className="appointment-details">
        <div>
          <span className="detail-label">Date</span>
          <span className="detail-value">{formatDateDDMMYYYY(date)}</span>
        </div>
        <div>
          <span className="detail-label">Time Slot</span>
          <span className="detail-value">{timeSlot}</span>
        </div>
        <div>
          <span className="detail-label">Visit Type</span>
          <span className="detail-value">{visitType}</span>
        </div>
        <div>
          <span className="detail-label">Fee</span>
          <span className="detail-value">₹{fee}</span>
        </div>
      </div>

      {status === 'booked' && (
        <div className="appointment-actions">
          {confirmingCancel ? (
            <div className="cancel-confirm-row">
              <span className="cancel-confirm-text">Cancel booking?</span>
              <button
                type="button"
                className="btn btn-danger btn-sm"
                disabled={cancelling}
                onClick={handleConfirmCancel}
              >
                {cancelling ? 'Cancelling...' : 'Confirm'}
              </button>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                disabled={cancelling}
                onClick={() => setConfirmingCancel(false)}
              >
                Keep
              </button>
            </div>
          ) : (
            <button
              type="button"
              className="btn btn-danger btn-sm"
              disabled={cancelling}
              onClick={() => setConfirmingCancel(true)}
            >
              {cancelling ? 'Cancelling...' : 'Cancel Appointment'}
            </button>
          )}
        </div>
      )}
    </article>
  );
}
