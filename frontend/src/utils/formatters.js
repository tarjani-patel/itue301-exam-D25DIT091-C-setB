export function formatDateDDMMYYYY(dateInput) {
  if (!dateInput) return '-';
  if (typeof dateInput === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(dateInput)) {
    const [year, month, day] = dateInput.split('-');
    return `${day}/${month}/${year}`;
  }
  const parsed = new Date(dateInput);
  if (Number.isNaN(parsed.getTime())) return '-';

  const day = String(parsed.getUTCDate()).padStart(2, '0');
  const month = String(parsed.getUTCMonth() + 1).padStart(2, '0');
  const year = parsed.getUTCFullYear();
  return `${day}/${month}/${year}`;
}

export function formatTodayLong() {
  return new Date().toLocaleDateString('en-IN', {
    weekday: 'short',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function getInitials(name) {
  if (!name) return 'MS';
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('');
}

export function getClinicStatus() {
  const now = new Date();
  const minutes = now.getHours() * 60 + now.getMinutes();
  // Clinic operating hours: 09:00 (540) to 12:30 (750)
  const isOpen = minutes >= 540 && minutes <= 750;
  return {
    isOpen,
    label: isOpen ? 'Open' : 'Closed',
    hours: '09:00 – 12:30',
  };
}

export function exportAppointmentsCsv(appointments, filename = 'medislot-appointments.csv') {
  const headers = [
    'Appointment No',
    'Patient Name',
    'Patient Email',
    'Patient Phone',
    'Doctor',
    'Specialization',
    'Date',
    'Time Slot',
    'Visit Type',
    'Fee',
    'Status',
  ];

  const escape = (val) => {
    const str = String(val ?? '');
    if (/[",\n]/.test(str)) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const rows = appointments.map((appt) => [
    appt.appointmentNo,
    appt.patientId?.name || '',
    appt.patientId?.email || '',
    appt.patientId?.phone || '',
    appt.doctorId?.name || '',
    appt.doctorId?.specialization || '',
    formatDateDDMMYYYY(appt.date),
    appt.timeSlot,
    appt.visitType,
    appt.fee,
    appt.status,
  ]);

  const csv = [headers, ...rows]
    .map((row) => row.map(escape).join(','))
    .join('\n');

  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
