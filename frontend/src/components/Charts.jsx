import { useState } from 'react';

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

const STATUS_SERIES = [
  { key: 'booked', label: 'Booked', color: '#2563eb' },
  { key: 'checked-in', label: 'Checked-In', color: '#129b8c' },
  { key: 'in-consultation', label: 'In-Consultation', color: '#d97706' },
  { key: 'completed', label: 'Completed', color: '#16a34a' },
  { key: 'cancelled', label: 'Cancelled', color: '#94a3b8' },
];

export function AppointmentActivityChart({ appointments = [] }) {
  const [period, setPeriod] = useState('all');
  const [hoveredIndex, setHoveredIndex] = useState(null);

  const now = Date.now();
  const filteredByPeriod = appointments.filter((appt) => {
    if (period === 'all') return true;
    const apptTime = new Date(appt.date).getTime();
    if (Number.isNaN(apptTime)) return false;
    const daysMs = period === '7d' ? 7 * 86400000 : 30 * 86400000;
    return Math.abs(now - apptTime) <= daysMs;
  });

  const dayBuckets = DAYS.map((day) => ({ day, booked: 0, completed: 0 }));

  for (const appt of filteredByPeriod) {
    const d = new Date(appt.date);
    if (Number.isNaN(d.getTime())) continue;
    // Map JS getUTCDay() (0=Sun..6=Sat) to Mon=0..Sun=6
    const idx = (d.getUTCDay() + 6) % 7;
    if (appt.status === 'completed') {
      dayBuckets[idx].completed += 1;
    } else if (appt.status !== 'cancelled') {
      dayBuckets[idx].booked += 1;
    }
  }

  const maxCount = Math.max(
    4,
    ...dayBuckets.map((b) => Math.max(b.booked, b.completed))
  );

  const chartHeight = 170;
  const chartWidth = 460;
  const padLeft = 30;
  const padBottom = 26;
  const plotHeight = chartHeight - padBottom - 12;
  const plotWidth = chartWidth - padLeft - 12;
  const groupWidth = plotWidth / DAYS.length;
  const barWidth = 14;

  return (
    <div className="card chart-card">
      <div className="chart-header">
        <div>
          <h3 className="chart-title">Appointment Activity</h3>
          <p className="chart-subtitle">Booked vs Completed by weekday</p>
        </div>

        <div className="chart-controls">
          <select
            aria-label="Activity time period"
            className="form-control form-control-sm"
            value={period}
            onChange={(e) => setPeriod(e.target.value)}
          >
            <option value="all">All Scheduled</option>
            <option value="7d">±7 Days</option>
            <option value="30d">±30 Days</option>
          </select>
        </div>
      </div>

      <div className="chart-legend-inline">
        <span className="legend-chip">
          <span className="legend-dot" style={{ backgroundColor: '#0f294d' }} />
          Booked / Active
        </span>
        <span className="legend-chip">
          <span className="legend-dot" style={{ backgroundColor: '#129b8c' }} />
          Completed
        </span>
      </div>

      <div className="svg-chart-wrap">
        <svg
          viewBox={`0 0 ${chartWidth} ${chartHeight}`}
          className="svg-chart"
          role="img"
          aria-label="Weekly appointment activity bar chart"
        >
          {[0, 0.25, 0.5, 0.75, 1].map((ratio) => {
            const y = 12 + plotHeight * (1 - ratio);
            const tickValue = Math.round(maxCount * ratio);
            return (
              <g key={ratio}>
                <line
                  x1={padLeft}
                  y1={y}
                  x2={chartWidth - 10}
                  y2={y}
                  stroke="#e6edf5"
                  strokeWidth="1"
                />
                <text
                  x={padLeft - 6}
                  y={y + 3}
                  textAnchor="end"
                  fontSize="10"
                  fill="#6c7e96"
                >
                  {tickValue}
                </text>
              </g>
            );
          })}

          {dayBuckets.map((bucket, idx) => {
            const centerX = padLeft + groupWidth * idx + groupWidth / 2;
            const bookedHeight = (bucket.booked / maxCount) * plotHeight;
            const completedHeight = (bucket.completed / maxCount) * plotHeight;
            const isHovered = hoveredIndex === idx;

            return (
              <g
                key={bucket.day}
                onMouseEnter={() => setHoveredIndex(idx)}
                onMouseLeave={() => setHoveredIndex(null)}
              >
                {isHovered && (
                  <rect
                    x={centerX - groupWidth * 0.42}
                    y={10}
                    width={groupWidth * 0.84}
                    height={plotHeight + 2}
                    rx="4"
                    fill="#f1f5fa"
                  />
                )}
                <rect
                  x={centerX - barWidth - 2}
                  y={12 + plotHeight - bookedHeight}
                  width={barWidth}
                  height={Math.max(bookedHeight, 0)}
                  rx="3"
                  fill="#0f294d"
                >
                  <title>{`${bucket.day} Booked/Active: ${bucket.booked}`}</title>
                </rect>
                <rect
                  x={centerX + 2}
                  y={12 + plotHeight - completedHeight}
                  width={barWidth}
                  height={Math.max(completedHeight, 0)}
                  rx="3"
                  fill="#129b8c"
                >
                  <title>{`${bucket.day} Completed: ${bucket.completed}`}</title>
                </rect>
                <text
                  x={centerX}
                  y={chartHeight - 6}
                  textAnchor="middle"
                  fontSize="11"
                  fontWeight={isHovered ? '700' : '500'}
                  fill={isHovered ? '#071b35' : '#55667a'}
                >
                  {bucket.day}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
}

export function AppointmentStatusChart({ statusCounts = {} }) {
  const total = STATUS_SERIES.reduce(
    (sum, s) => sum + (statusCounts[s.key] || 0),
    0
  );

  const size = 160;
  const strokeWidth = 22;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;

  let cumulativeOffset = 0;

  return (
    <div className="card chart-card">
      <div className="chart-header">
        <div>
          <h3 className="chart-title">Appointment Status</h3>
          <p className="chart-subtitle">Distribution across workflow stages</p>
        </div>
      </div>

      <div className="doughnut-layout">
        <div className="doughnut-wrap">
          <svg
            width={size}
            height={size}
            viewBox={`0 0 ${size} ${size}`}
            role="img"
            aria-label="Appointment status distribution doughnut chart"
          >
            <circle
              cx={size / 2}
              cy={size / 2}
              r={radius}
              fill="none"
              stroke="#edf2f7"
              strokeWidth={strokeWidth}
            />
            {total > 0 &&
              STATUS_SERIES.map((series) => {
                const count = statusCounts[series.key] || 0;
                if (count === 0) return null;
                const segmentLength = (count / total) * circumference;
                const dashArray = `${segmentLength} ${circumference - segmentLength}`;
                const dashOffset = -cumulativeOffset;
                cumulativeOffset += segmentLength;

                return (
                  <circle
                    key={series.key}
                    cx={size / 2}
                    cy={size / 2}
                    r={radius}
                    fill="none"
                    stroke={series.color}
                    strokeWidth={strokeWidth}
                    strokeDasharray={dashArray}
                    strokeDashoffset={dashOffset}
                    transform={`rotate(-90 ${size / 2} ${size / 2})`}
                  >
                    <title>{`${series.label}: ${count}`}</title>
                  </circle>
                );
              })}
            <text
              x={size / 2}
              y={size / 2 - 2}
              textAnchor="middle"
              fontSize="22"
              fontWeight="700"
              fill="#071b35"
            >
              {total}
            </text>
            <text
              x={size / 2}
              y={size / 2 + 16}
              textAnchor="middle"
              fontSize="11"
              fill="#6c7e96"
            >
              Total
            </text>
          </svg>
        </div>

        <ul className="doughnut-legend">
          {STATUS_SERIES.map((series) => (
            <li key={series.key} className="doughnut-legend-item">
              <span className="legend-left">
                <span
                  className="legend-dot"
                  style={{ backgroundColor: series.color }}
                />
                <span>{series.label}</span>
              </span>
              <strong className="legend-count">
                {statusCounts[series.key] || 0}
              </strong>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
