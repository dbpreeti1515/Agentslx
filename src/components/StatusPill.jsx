function StatusPill({ label, tone = 'neutral' }) {
  return <span className={`status-pill status-${tone}`}>{label}</span>;
}

export default StatusPill;
