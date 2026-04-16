function MetricCard({ icon, label, value, delta, tone = 'primary' }) {
  return (
    <div className={`agentx-panel metric-card tone-${tone}`}>
      <div className="metric-icon">
        <i className={`bi ${icon}`}></i>
      </div>
      <div>
        <p className="metric-label">{label}</p>
        <h3 className="metric-value">{value}</h3>
        <span className="metric-delta">{delta}</span>
      </div>
    </div>
  );
}

export default MetricCard;
