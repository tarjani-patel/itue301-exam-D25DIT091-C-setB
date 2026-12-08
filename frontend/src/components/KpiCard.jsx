export default function KpiCard({
  label,
  value,
  supportingText,
  icon,
  tone = 'teal',
}) {
  return (
    <div className="kpi-card">
      <div className="kpi-card-body">
        <span className="kpi-label">{label}</span>
        <strong className={`kpi-value kpi-value-${tone}`}>{value}</strong>
        {supportingText && (
          <span className="kpi-support">{supportingText}</span>
        )}
      </div>
      {icon && <div className={`kpi-icon-box kpi-icon-${tone}`}>{icon}</div>}
    </div>
  );
}
