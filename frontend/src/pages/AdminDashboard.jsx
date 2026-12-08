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
  IconDownload,
  IconEdit,
  IconPlus,
  IconRefresh,
  IconStethoscope,
  IconUsers,
} from '../components/Icons';
import KpiCard from '../components/KpiCard';
import StatusBadge from '../components/StatusBadge';
import { useAuth } from '../context/AuthContext';
import { useDashboard } from '../context/DashboardContext';
import { APPOINTMENT_STATUSES, apiRequest } from '../utils/api';
import {
  exportAppointmentsCsv,
  formatDateDDMMYYYY,
  formatTodayLong,
  getInitials,
} from '../utils/formatters';

export default function AdminDashboard({ section = 'overview' }) {
  const { token, logout } = useAuth();
  const { searchQuery, setNotifications } = useDashboard();
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [bannerSuccess, setBannerSuccess] = useState('');
  const [bannerError, setBannerError] = useState('');

  const [overview, setOverview] = useState(null);
  const [doctors, setDoctors] = useState([]);
  const [patients, setPatients] = useState([]);
  const [appointments, setAppointments] = useState([]);

  // Doctor modal state (Add / Edit)
  const [doctorModalOpen, setDoctorModalOpen] = useState(false);
  const [editingDoctor, setEditingDoctor] = useState(null);
  const [docFormName, setDocFormName] = useState('');
  const [docFormSpec, setDocFormSpec] = useState('');
  const [docFormFee, setDocFormFee] = useState('500');
  const [docFormAvailable, setDocFormAvailable] = useState(true);
  const [savingDoctor, setSavingDoctor] = useState(false);
  const [togglingDoctorId, setTogglingDoctorId] = useState(null);

  // Filters
  const [localSearch, setLocalSearch] = useState('');
  const [specialtyFilter, setSpecialtyFilter] = useState('All');
  const [availabilityFilter, setAvailabilityFilter] = useState('All');
  const [doctorFilter, setDoctorFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');
  const [visitTypeFilter, setVisitTypeFilter] = useState('All');

  // Patient Record modal
  const [selectedPatient, setSelectedPatient] = useState(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [overviewRes, doctorsRes, patientsRes, appointmentsRes] =
        await Promise.all([
          apiRequest('/api/v1/admin/overview', { token }),
          apiRequest('/api/v1/admin/doctors', { token }),
          apiRequest('/api/v1/admin/patients', { token }),
          apiRequest('/api/v1/admin/appointments', { token }),
        ]);

      const nextSummary = overviewRes.summary || null;
      const nextDoctors = doctorsRes.doctors || [];
      const nextPatients = patientsRes.patients || [];
      const nextAppointments = appointmentsRes.appointments || [];

      setOverview(nextSummary);
      setDoctors(nextDoctors);
      setPatients(nextPatients);
      setAppointments(nextAppointments);

      const alerts = [];
      if (nextSummary?.statusCounts?.booked > 0) {
        alerts.push({
          id: 'booked',
          title: `${nextSummary.statusCounts.booked} appointment(s) booked`,
          detail: 'Awaiting patient check-in.',
        });
      }
      if (nextSummary?.unavailableDoctors > 0) {
        alerts.push({
          id: 'unavail',
          title: `${nextSummary.unavailableDoctors} doctor(s) unavailable`,
          detail: 'Review clinic roster availability.',
        });
      }
      setNotifications(alerts);
    } catch (err) {
      if (err.status === 401) {
        logout();
        navigate('/', { replace: true });
        return;
      }
      setError(err.message || 'Failed to load admin clinic data.');
    } finally {
      setLoading(false);
    }
  }, [token, logout, navigate, setNotifications]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    setBannerSuccess('');
    setBannerError('');
    setLocalSearch('');
  }, [section]);

  const effectiveSearch = (localSearch || searchQuery).trim().toLowerCase();

  const openAddDoctorModal = () => {
    setEditingDoctor(null);
    setDocFormName('');
    setDocFormSpec('');
    setDocFormFee('500');
    setDocFormAvailable(true);
    setBannerError('');
    setDoctorModalOpen(true);
  };

  const openEditDoctorModal = (doc) => {
    setEditingDoctor(doc);
    setDocFormName(doc.name || '');
    setDocFormSpec(doc.specialization || '');
    setDocFormFee(String(doc.consultationFee ?? 500));
    setDocFormAvailable(Boolean(doc.isAvailable));
    setBannerError('');
    setDoctorModalOpen(true);
  };

  const handleSaveDoctor = async (event) => {
    event.preventDefault();
    setBannerError('');
    setBannerSuccess('');

    const feeNum = Number(docFormFee);
    if (!docFormName.trim() || !docFormSpec.trim()) {
      setBannerError('Doctor name and specialization are required.');
      return;
    }
    if (Number.isNaN(feeNum) || feeNum < 100 || feeNum > 5000) {
      setBannerError('Consultation fee must be between ₹100 and ₹5000.');
      return;
    }

    setSavingDoctor(true);
    try {
      if (editingDoctor) {
        await apiRequest(`/api/v1/admin/doctors/${editingDoctor._id}`, {
          method: 'PATCH',
          token,
          body: {
            name: docFormName.trim(),
            specialization: docFormSpec.trim(),
            consultationFee: feeNum,
            isAvailable: docFormAvailable,
          },
        });
        setBannerSuccess(`Updated ${docFormName.trim()} successfully.`);
      } else {
        await apiRequest('/api/v1/admin/doctors', {
          method: 'POST',
          token,
          body: {
            name: docFormName.trim(),
            specialization: docFormSpec.trim(),
            consultationFee: feeNum,
            isAvailable: docFormAvailable,
          },
        });
        setBannerSuccess(`Added ${docFormName.trim()} to clinic roster.`);
      }
      setDoctorModalOpen(false);
      await loadData();
    } catch (err) {
      if (err.status === 401) {
        logout();
        navigate('/', { replace: true });
        return;
      }
      setBannerError(err.message || 'Failed to save doctor profile.');
    } finally {
      setSavingDoctor(false);
    }
  };

  const handleToggleAvailability = async (doctorId) => {
    setBannerSuccess('');
    setBannerError('');
    setTogglingDoctorId(doctorId);
    try {
      const res = await apiRequest(
        `/api/v1/admin/doctors/${doctorId}/availability`,
        {
          method: 'PATCH',
          token,
        }
      );
      const updated = res.doctor;
      setDoctors((prev) =>
        prev.map((doc) => (doc._id === updated._id ? updated : doc))
      );
      setBannerSuccess(
        `${updated.name} is now ${
          updated.isAvailable ? 'Available' : 'Unavailable'
        }.`
      );
      setOverview((prev) => {
        if (!prev) return prev;
        const nextAvail = doctors.filter((d) =>
          d._id === updated._id ? updated.isAvailable : d.isAvailable
        ).length;
        return {
          ...prev,
          availableDoctors: nextAvail,
          unavailableDoctors: doctors.length - nextAvail,
        };
      });
    } catch (err) {
      if (err.status === 401) {
        logout();
        navigate('/', { replace: true });
        return;
      }
      setBannerError(err.message || 'Failed to toggle doctor availability.');
    } finally {
      setTogglingDoctorId(null);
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
    if (overview?.statusCounts) {
      return { ...counts, ...overview.statusCounts };
    }
    for (const appt of appointments) {
      if (Object.prototype.hasOwnProperty.call(counts, appt.status)) {
        counts[appt.status] += 1;
      }
    }
    return counts;
  }, [overview, appointments]);

  const inProgressCount =
    statusCounts['checked-in'] + statusCounts['in-consultation'];

  const specialties = useMemo(
    () => ['All', ...Array.from(new Set(doctors.map((d) => d.specialization)))],
    [doctors]
  );

  const visitCountByDoctor = useMemo(() => {
    const map = new Map();
    for (const appt of appointments) {
      const id = String(appt.doctorId?._id || appt.doctorId || '');
      if (id) map.set(id, (map.get(id) || 0) + 1);
    }
    return map;
  }, [appointments]);

  const filteredDoctors = useMemo(() => {
    return doctors.filter((doc) => {
      const matchesSpec =
        specialtyFilter === 'All' || doc.specialization === specialtyFilter;
      const matchesAvail =
        availabilityFilter === 'All' ||
        (availabilityFilter === 'available' && doc.isAvailable) ||
        (availabilityFilter === 'unavailable' && !doc.isAvailable);
      const matchesSearch =
        !effectiveSearch ||
        doc.name.toLowerCase().includes(effectiveSearch) ||
        doc.specialization.toLowerCase().includes(effectiveSearch) ||
        (doc.userId?.email || '').toLowerCase().includes(effectiveSearch);
      return matchesSpec && matchesAvail && matchesSearch;
    });
  }, [doctors, specialtyFilter, availabilityFilter, effectiveSearch]);

  const filteredPatients = useMemo(() => {
    return patients.filter((p) => {
      if (!effectiveSearch) return true;
      return (
        p.name.toLowerCase().includes(effectiveSearch) ||
        p.email.toLowerCase().includes(effectiveSearch) ||
        p.phone.includes(effectiveSearch)
      );
    });
  }, [patients, effectiveSearch]);

  const filteredAppointments = useMemo(() => {
    return appointments.filter((appt) => {
      const matchesDoc =
        doctorFilter === 'All' ||
        String(appt.doctorId?._id || appt.doctorId) === doctorFilter;
      const matchesStatus =
        statusFilter === 'All' || appt.status === statusFilter;
      const matchesVisit =
        visitTypeFilter === 'All' || appt.visitType === visitTypeFilter;
      const matchesSearch =
        !effectiveSearch ||
        (appt.appointmentNo || '').toLowerCase().includes(effectiveSearch) ||
        (appt.patientId?.name || '').toLowerCase().includes(effectiveSearch) ||
        (appt.doctorId?.name || '').toLowerCase().includes(effectiveSearch);
      return matchesDoc && matchesStatus && matchesVisit && matchesSearch;
    });
  }, [
    appointments,
    doctorFilter,
    statusFilter,
    visitTypeFilter,
    effectiveSearch,
  ]);

  const now = new Date();
  const visitsThisMonth = appointments.filter((appt) => {
    const d = new Date(appt.date);
    return (
      !Number.isNaN(d.getTime()) &&
      d.getUTCFullYear() === now.getUTCFullYear() &&
      d.getUTCMonth() === now.getUTCMonth()
    );
  }).length;

  const newPatientsThisWeek = patients.filter((p) => {
    const created = new Date(p.createdAt).getTime();
    return !Number.isNaN(created) && now.getTime() - created <= 7 * 86400000;
  }).length;

  const patientRecords = useMemo(() => {
    if (!selectedPatient) return [];
    return appointments.filter(
      (a) =>
        String(a.patientId?._id || a.patientId) === String(selectedPatient.id)
    );
  }, [selectedPatient, appointments]);

  const headerConfig = {
    overview: {
      title: 'Clinic Overview',
      subtitle: 'Real-time summary of clinic operations, roster, and visits.',
    },
    doctors: {
      title: 'Manage Doctors',
      subtitle: 'Add specialists, edit consultation fees, and manage rosters.',
    },
    patients: {
      title: 'Manage Patients',
      subtitle: 'Registered patient directory and visit history records.',
    },
    appointments: {
      title: 'Manage Appointments',
      subtitle: 'Complete clinic appointment register across all specialists.',
    },
    availability: {
      title: 'Doctor Availability',
      subtitle: 'Control live doctor booking availability and clinic flow.',
    },
  }[section] || {
    title: 'Clinic Overview',
    subtitle: 'Real-time summary of clinic operations.',
  };

  return (
    <section>
      <div className="page-top-bar">
        <div className="page-header">
          <h1>{headerConfig.title}</h1>
          <p className="page-subtitle">{headerConfig.subtitle}</p>
        </div>

        <div className="page-top-actions">
          <span className="date-chip">
            <IconCalendar size={15} />
            <span>{formatTodayLong()}</span>
          </span>
          <button
            type="button"
            className="btn btn-outline"
            onClick={loadData}
            disabled={loading}
          >
            <IconRefresh size={15} />
            <span>{loading ? 'Refreshing...' : 'Refresh'}</span>
          </button>
          {(section === 'overview' || section === 'doctors') && (
            <button
              type="button"
              className="btn btn-teal"
              onClick={openAddDoctorModal}
            >
              <IconPlus size={15} />
              <span>Add Doctor</span>
            </button>
          )}
        </div>
      </div>

      {bannerSuccess && (
        <div className="alert alert-success" role="status">
          {bannerSuccess}
        </div>
      )}
      {bannerError && !doctorModalOpen && (
        <div className="alert alert-error" role="alert">
          {bannerError}
        </div>
      )}

      {loading ? (
        <div className="state-box">
          <div className="spinner" aria-hidden="true" />
          <p>Loading clinic dashboard data...</p>
        </div>
      ) : error ? (
        <div className="state-box">
          <div className="alert alert-error" role="alert">
            {error}
          </div>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={loadData}
          >
            Retry
          </button>
        </div>
      ) : section === 'overview' ? (
        <>
          <div className="kpi-grid-4">
            <KpiCard
              label="Total Patients"
              value={overview?.totalPatients ?? patients.length}
              supportingText={`${newPatientsThisWeek} joined last 7 days`}
              icon={<IconUsers size={20} />}
              tone="navy"
            />
            <KpiCard
              label="Total Doctors"
              value={overview?.totalDoctors ?? doctors.length}
              supportingText={`${overview?.availableDoctors ?? 0} available now`}
              icon={<IconStethoscope size={20} />}
              tone="teal"
            />
            <KpiCard
              label="Total Appointments"
              value={overview?.totalAppointments ?? appointments.length}
              supportingText={`${visitsThisMonth} scheduled this month`}
              icon={<IconClipboard size={20} />}
              tone="navy"
            />
            <KpiCard
              label="Completed Visits"
              value={statusCounts.completed}
              supportingText={`${statusCounts.booked} awaiting check-in`}
              icon={<IconCheckCircle size={20} />}
              tone="green"
            />
          </div>

          <div className="status-strip">
            <div className="status-strip-item">
              <span className="status-strip-label">Booked</span>
              <strong className="status-strip-value text-blue">
                {statusCounts.booked}
              </strong>
            </div>
            <div className="status-strip-item">
              <span className="status-strip-label">In Progress</span>
              <strong className="status-strip-value text-amber">
                {inProgressCount}
              </strong>
            </div>
            <div className="status-strip-item">
              <span className="status-strip-label">Cancelled</span>
              <strong className="status-strip-value text-red">
                {statusCounts.cancelled}
              </strong>
            </div>
            <div className="status-strip-item">
              <span className="status-strip-label">Doctors Available</span>
              <strong className="status-strip-value text-teal">
                {overview?.availableDoctors ??
                  doctors.filter((d) => d.isAvailable).length}
              </strong>
            </div>
          </div>

          <div className="charts-grid">
            <AppointmentActivityChart appointments={appointments} />
            <AppointmentStatusChart statusCounts={statusCounts} />
          </div>

          <div className="overview-bottom-grid">
            <div className="card">
              <div className="section-heading-row">
                <h2 className="section-title">Recent Appointments</h2>
                <Link to="/admin/appointments" className="link-inline">
                  View All →
                </Link>
              </div>
              <DataTable
                columns={[
                  'Appointment No',
                  'Patient',
                  'Doctor',
                  'Date & Time',
                  'Status',
                ]}
                rows={appointments.slice(0, 5)}
                emptyTitle="No recent appointments"
                emptyMessage="Booked appointments will appear here."
                renderRow={(appt) => (
                  <>
                    <td>
                      <span className="appointment-no">
                        {appt.appointmentNo}
                      </span>
                    </td>
                    <td>{appt.patientId?.name || 'Patient'}</td>
                    <td>{appt.doctorId?.name || 'Doctor'}</td>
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
                <h2 className="section-title">Recent Registrations</h2>
                <Link to="/admin/patients" className="link-inline">
                  View All →
                </Link>
              </div>
              {patients.length === 0 ? (
                <div className="state-box">No patient registrations yet.</div>
              ) : (
                <ul className="registration-list">
                  {patients.slice(0, 5).map((p) => (
                    <li key={p.id} className="registration-item">
                      <div className="reg-left">
                        <div className="reg-avatar" aria-hidden="true">
                          {getInitials(p.name)}
                        </div>
                        <div>
                          <div className="reg-name">{p.name}</div>
                          <div className="reg-email">{p.email}</div>
                        </div>
                      </div>
                      <span className="reg-date tabular-cell">
                        {formatDateDDMMYYYY(p.createdAt)}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </>
      ) : section === 'doctors' ? (
        <>
          <div className="kpi-grid-3">
            <KpiCard
              label="Total Doctors"
              value={doctors.length}
              supportingText="Registered specialists"
              icon={<IconStethoscope size={20} />}
              tone="navy"
            />
            <KpiCard
              label="Available Today"
              value={doctors.filter((d) => d.isAvailable).length}
              supportingText="Open for patient booking"
              icon={<IconCheckCircle size={20} />}
              tone="teal"
            />
            <KpiCard
              label="Specialties"
              value={Math.max(0, specialties.length - 1)}
              supportingText="Active medical departments"
              icon={<IconActivity size={20} />}
              tone="navy"
            />
          </div>

          <div className="filters-bar">
            <div className="filter-group filter-grow">
              <label htmlFor="docSearch">Search Doctors</label>
              <input
                id="docSearch"
                type="search"
                className="form-control"
                value={localSearch}
                onChange={(e) => setLocalSearch(e.target.value)}
                placeholder="Search by name, specialty, or email..."
              />
            </div>

            <div className="filter-group">
              <label htmlFor="docSpecFilter">Specialty</label>
              <select
                id="docSpecFilter"
                className="form-control"
                value={specialtyFilter}
                onChange={(e) => setSpecialtyFilter(e.target.value)}
              >
                {specialties.map((spec) => (
                  <option key={spec} value={spec}>
                    {spec}
                  </option>
                ))}
              </select>
            </div>

            <div className="filter-group">
              <label htmlFor="docAvailFilter">Availability</label>
              <select
                id="docAvailFilter"
                className="form-control"
                value={availabilityFilter}
                onChange={(e) => setAvailabilityFilter(e.target.value)}
              >
                <option value="All">All</option>
                <option value="available">Available</option>
                <option value="unavailable">Unavailable</option>
              </select>
            </div>
          </div>

          <div className="card">
            <DataTable
              columns={[
                'Doctor',
                'Specialty',
                'Consultation Fee',
                'Availability',
                'Account Status',
                'Actions',
              ]}
              rows={filteredDoctors}
              emptyTitle="No matching doctors"
              emptyMessage="Adjust search or filters, or add a new doctor."
              renderRow={(doc) => (
                <>
                  <td>
                    <div className="contact-cell">
                      <strong>{doc.name}</strong>
                      <span className="contact-phone">
                        {doc.userId?.email || 'No login linked'}
                      </span>
                    </div>
                  </td>
                  <td>{doc.specialization}</td>
                  <td className="tabular-cell">₹{doc.consultationFee}</td>
                  <td>
                    <StatusBadge
                      status={doc.isAvailable ? 'available' : 'unavailable'}
                    />
                  </td>
                  <td>
                    <span
                      className={`badge ${
                        doc.userId ? 'status-booked' : 'status-cancelled'
                      }`}
                    >
                      {doc.userId ? 'Linked Login' : 'Profile Only'}
                    </span>
                  </td>
                  <td>
                    <div className="table-actions">
                      <button
                        type="button"
                        className="btn btn-outline btn-sm"
                        onClick={() => openEditDoctorModal(doc)}
                      >
                        <IconEdit size={14} />
                        <span>Edit</span>
                      </button>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={doc.isAvailable}
                        aria-label={`Toggle availability for ${doc.name}`}
                        className={`toggle-switch ${
                          doc.isAvailable ? 'on' : ''
                        }`}
                        disabled={togglingDoctorId === doc._id}
                        onClick={() => handleToggleAvailability(doc._id)}
                      >
                        <span className="toggle-knob" />
                      </button>
                    </div>
                  </td>
                </>
              )}
            />
          </div>
        </>
      ) : section === 'patients' ? (
        <>
          <div className="kpi-grid-3">
            <KpiCard
              label="Registered Patients"
              value={patients.length}
              supportingText="Verified patient accounts"
              icon={<IconUsers size={20} />}
              tone="navy"
            />
            <KpiCard
              label="Visits This Month"
              value={visitsThisMonth}
              supportingText="Scheduled in current month"
              icon={<IconCalendar size={20} />}
              tone="teal"
            />
            <KpiCard
              label="New This Week"
              value={newPatientsThisWeek}
              supportingText="Registered in last 7 days"
              icon={<IconCheckCircle size={20} />}
              tone="green"
            />
          </div>

          <div className="filters-bar">
            <div className="filter-group filter-grow">
              <label htmlFor="patientSearch">Search Patients</label>
              <input
                id="patientSearch"
                type="search"
                className="form-control"
                value={localSearch}
                onChange={(e) => setLocalSearch(e.target.value)}
                placeholder="Search by patient name, email, or 10-digit phone..."
              />
            </div>
            <div className="filter-summary">
              <span>
                Showing <strong>{filteredPatients.length}</strong> of{' '}
                <strong>{patients.length}</strong> patient(s)
              </span>
            </div>
          </div>

          <div className="card">
            <DataTable
              columns={[
                'Patient Name',
                'Email',
                'Phone',
                'Registration Date',
                'Appointments',
                'Actions',
              ]}
              rows={filteredPatients}
              rowKey={(p) => p.id}
              emptyTitle="No matching patients"
              emptyMessage="No registered patient accounts match your query."
              renderRow={(patient) => (
                <>
                  <td>
                    <div className="reg-left">
                      <span className="reg-avatar" aria-hidden="true">
                        {getInitials(patient.name)}
                      </span>
                      <strong>{patient.name}</strong>
                    </div>
                  </td>
                  <td>{patient.email}</td>
                  <td className="tabular-cell">{patient.phone}</td>
                  <td className="tabular-cell">
                    {formatDateDDMMYYYY(patient.createdAt)}
                  </td>
                  <td className="tabular-cell">{patient.appointmentCount}</td>
                  <td>
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      onClick={() => setSelectedPatient(patient)}
                    >
                      View Record
                    </button>
                  </td>
                </>
              )}
            />
          </div>
        </>
      ) : section === 'appointments' ? (
        <>
          <div className="kpi-grid-4">
            <KpiCard
              label="Total Visits"
              value={appointments.length}
              supportingText="All recorded bookings"
              icon={<IconClipboard size={20} />}
              tone="navy"
            />
            <KpiCard
              label="Booked"
              value={statusCounts.booked}
              supportingText="Upcoming schedule"
              icon={<IconCalendar size={20} />}
              tone="navy"
            />
            <KpiCard
              label="In Progress"
              value={inProgressCount}
              supportingText="Checked-in or consulting"
              icon={<IconActivity size={20} />}
              tone="amber"
            />
            <KpiCard
              label="Completed"
              value={statusCounts.completed}
              supportingText={`${statusCounts.cancelled} cancelled`}
              icon={<IconCheckCircle size={20} />}
              tone="green"
            />
          </div>

          <div className="filters-bar">
            <div className="filter-group filter-grow">
              <label htmlFor="apptSearch">Search Register</label>
              <input
                id="apptSearch"
                type="search"
                className="form-control"
                value={localSearch}
                onChange={(e) => setLocalSearch(e.target.value)}
                placeholder="Search appointment no, patient, or doctor..."
              />
            </div>

            <div className="filter-group">
              <label htmlFor="apptDoctorFilter">Doctor</label>
              <select
                id="apptDoctorFilter"
                className="form-control"
                value={doctorFilter}
                onChange={(e) => setDoctorFilter(e.target.value)}
              >
                <option value="All">All Doctors</option>
                {doctors.map((doc) => (
                  <option key={doc._id} value={doc._id}>
                    {doc.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="filter-group">
              <label htmlFor="apptStatusFilter">Status</label>
              <select
                id="apptStatusFilter"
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
              <label htmlFor="apptVisitFilter">Visit Type</label>
              <select
                id="apptVisitFilter"
                className="form-control"
                value={visitTypeFilter}
                onChange={(e) => setVisitTypeFilter(e.target.value)}
              >
                <option value="All">All</option>
                <option value="in-person">in-person</option>
                <option value="video">video</option>
              </select>
            </div>

            <div className="filter-actions">
              <button
                type="button"
                className="btn btn-outline btn-sm"
                disabled={filteredAppointments.length === 0}
                onClick={() => exportAppointmentsCsv(filteredAppointments)}
              >
                <IconDownload size={14} />
                <span>Export CSV</span>
              </button>
            </div>
          </div>

          <div className="card">
            <DataTable
              columns={[
                'Appointment No',
                'Patient',
                'Doctor',
                'Date & Time',
                'Visit Type',
                'Fee',
                'Status',
              ]}
              rows={filteredAppointments}
              emptyTitle="No matching appointments"
              emptyMessage="Adjust search or filters to view matching visits."
              renderRow={(appt) => (
                <>
                  <td>
                    <span className="appointment-no">{appt.appointmentNo}</span>
                  </td>
                  <td>
                    <div className="contact-cell">
                      <strong>{appt.patientId?.name || 'Patient'}</strong>
                      <span className="contact-phone">
                        {appt.patientId?.phone || '-'}
                      </span>
                    </div>
                  </td>
                  <td>
                    <div className="contact-cell">
                      <strong>{appt.doctorId?.name || 'Doctor'}</strong>
                      <span className="contact-phone">
                        {appt.doctorId?.specialization || '-'}
                      </span>
                    </div>
                  </td>
                  <td className="tabular-cell">
                    {formatDateDDMMYYYY(appt.date)} · {appt.timeSlot}
                  </td>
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
                </>
              )}
            />
          </div>
        </>
      ) : (
        <>
          <div className="kpi-grid-3">
            <KpiCard
              label="Available Now"
              value={doctors.filter((d) => d.isAvailable).length}
              supportingText="Accepting new slots"
              icon={<IconCheckCircle size={20} />}
              tone="teal"
            />
            <KpiCard
              label="Unavailable"
              value={doctors.filter((d) => !d.isAvailable).length}
              supportingText="Bookings temporarily paused"
              icon={<IconStethoscope size={20} />}
              tone="amber"
            />
            <KpiCard
              label="Scheduled Visits"
              value={appointments.length}
              supportingText="Across all clinic doctors"
              icon={<IconClipboard size={20} />}
              tone="navy"
            />
          </div>

          <div className="card" style={{ marginBottom: '1.25rem' }}>
            <h2 className="section-title">Clinic Appointment Progression</h2>
            <div className="workflow-steps">
              <StatusBadge status="booked" />
              <span className="workflow-arrow">→</span>
              <StatusBadge status="checked-in" />
              <span className="workflow-arrow">→</span>
              <StatusBadge status="in-consultation" />
              <span className="workflow-arrow">→</span>
              <StatusBadge status="completed" />
            </div>
          </div>

          <div className="card">
            <h2 className="section-title">Clinic Roster &amp; Availability</h2>
            <DataTable
              columns={[
                'Doctor Name',
                'Specialty',
                'Consultation Fee',
                'Visits',
                'Availability Status',
                'Toggle',
              ]}
              rows={doctors}
              emptyTitle="No doctors in roster"
              emptyMessage="Add a doctor from Manage Doctors."
              renderRow={(doc) => (
                <>
                  <td>
                    <strong>{doc.name}</strong>
                  </td>
                  <td>{doc.specialization}</td>
                  <td className="tabular-cell">₹{doc.consultationFee}</td>
                  <td className="tabular-cell">
                    {visitCountByDoctor.get(String(doc._id)) || 0}
                  </td>
                  <td>
                    <StatusBadge
                      status={doc.isAvailable ? 'available' : 'unavailable'}
                    />
                  </td>
                  <td>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={doc.isAvailable}
                      aria-label={`Toggle availability for ${doc.name}`}
                      className={`toggle-switch ${doc.isAvailable ? 'on' : ''}`}
                      disabled={togglingDoctorId === doc._id}
                      onClick={() => handleToggleAvailability(doc._id)}
                    >
                      <span className="toggle-knob" />
                    </button>
                  </td>
                </>
              )}
            />
          </div>
        </>
      )}

      {doctorModalOpen && (
        <div className="modal-backdrop" role="dialog" aria-modal="true">
          <div className="modal-card">
            <div className="modal-header">
              <h2>{editingDoctor ? 'Edit Doctor Profile' : 'Add New Doctor'}</h2>
              <button
                type="button"
                className="modal-close-btn"
                onClick={() => setDoctorModalOpen(false)}
                aria-label="Close modal"
              >
                ×
              </button>
            </div>

            {bannerError && (
              <div className="alert alert-error" role="alert">
                {bannerError}
              </div>
            )}

            <form onSubmit={handleSaveDoctor} className="form-stack">
              <div className="form-group">
                <label htmlFor="modalDocName">Doctor Name</label>
                <input
                  id="modalDocName"
                  type="text"
                  className="form-control"
                  value={docFormName}
                  onChange={(e) => setDocFormName(e.target.value)}
                  placeholder="e.g., Dr. Neha Kulkarni"
                  required
                />
              </div>

              <div className="form-group">
                <label htmlFor="modalDocSpec">Specialization</label>
                <input
                  id="modalDocSpec"
                  type="text"
                  className="form-control"
                  value={docFormSpec}
                  onChange={(e) => setDocFormSpec(e.target.value)}
                  placeholder="e.g., Cardiology"
                  required
                />
              </div>

              <div className="form-group">
                <label htmlFor="modalDocFee">
                  Consultation Fee (₹100 – ₹5000)
                </label>
                <input
                  id="modalDocFee"
                  type="number"
                  min={100}
                  max={5000}
                  className="form-control"
                  value={docFormFee}
                  onChange={(e) => setDocFormFee(e.target.value)}
                  required
                />
              </div>

              <label className="checkbox-row">
                <input
                  type="checkbox"
                  checked={docFormAvailable}
                  onChange={(e) => setDocFormAvailable(e.target.checked)}
                />
                <span>Available for patient appointments</span>
              </label>

              <div className="modal-actions">
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setDoctorModalOpen(false)}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn btn-teal"
                  disabled={savingDoctor}
                >
                  {savingDoctor
                    ? 'Saving...'
                    : editingDoctor
                      ? 'Save Changes'
                      : 'Create Doctor'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {selectedPatient && (
        <div className="modal-backdrop" role="dialog" aria-modal="true">
          <div className="modal-card modal-card-lg">
            <div className="modal-header">
              <h2>Patient Record — {selectedPatient.name}</h2>
              <button
                type="button"
                className="modal-close-btn"
                onClick={() => setSelectedPatient(null)}
                aria-label="Close patient record"
              >
                ×
              </button>
            </div>

            <div className="record-summary-grid">
              <div>
                <span className="detail-label">Email</span>
                <strong>{selectedPatient.email}</strong>
              </div>
              <div>
                <span className="detail-label">Phone</span>
                <strong className="tabular-cell">
                  {selectedPatient.phone}
                </strong>
              </div>
              <div>
                <span className="detail-label">Registered</span>
                <strong className="tabular-cell">
                  {formatDateDDMMYYYY(selectedPatient.createdAt)}
                </strong>
              </div>
              <div>
                <span className="detail-label">Total Bookings</span>
                <strong className="tabular-cell">
                  {patientRecords.length}
                </strong>
              </div>
            </div>

            <DataTable
              columns={['Appointment No', 'Doctor', 'Date & Time', 'Fee', 'Status']}
              rows={patientRecords}
              emptyTitle="No appointments"
              emptyMessage="This patient has not booked an appointment yet."
              renderRow={(appt) => (
                <>
                  <td>
                    <span className="appointment-no">{appt.appointmentNo}</span>
                  </td>
                  <td>{appt.doctorId?.name || 'Doctor'}</td>
                  <td className="tabular-cell">
                    {formatDateDDMMYYYY(appt.date)} · {appt.timeSlot}
                  </td>
                  <td className="tabular-cell">₹{appt.fee}</td>
                  <td>
                    <StatusBadge status={appt.status} />
                  </td>
                </>
              )}
            />
          </div>
        </div>
      )}
    </section>
  );
}
