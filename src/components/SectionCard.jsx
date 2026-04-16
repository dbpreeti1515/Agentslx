function SectionCard({ eyebrow, title, description, action, children, className = '' }) {
  return (
    <section className={`agentx-panel section-card ${className}`.trim()}>
      <div className="section-heading">
        <div>
          {eyebrow ? <span className="section-eyebrow">{eyebrow}</span> : null}
          <h2>{title}</h2>
          {description ? <p>{description}</p> : null}
        </div>
        {action ? <div className="section-action">{action}</div> : null}
      </div>
      {children}
    </section>
  );
}

export default SectionCard;
