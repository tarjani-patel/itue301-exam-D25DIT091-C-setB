const STATUS_LABELS = {
  booked: 'Booked',
  'checked-in': 'Checked-In',
  'in-consultation': 'In-Consultation',
  completed: 'Completed',
  cancelled: 'Cancelled',
  available: 'Available',
  unavailable: 'Unavailable',
};

export default function StatusBadge({ status }) {
  const normalized = String(status || '').toLowerCase();
  const label = STATUS_LABELS[normalized] || status;

  return <span className={`badge status-${normalized}`}>{label}</span>;
}
