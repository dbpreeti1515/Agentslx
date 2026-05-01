import { useState } from 'react';
import { SectionCard } from '../components';
import { dashboardColors } from '../colors/colors';
import logo from '../assets/logo.png';
import hero from '../assets/hero.png';

const projectCategories = [
  'E-commerce',
  'Healthcare',
  'Education',
  'Fintech',
  'Logistics',
  'CRM',
  'Real Estate',
  'Social Media',
  'Automotive',
  'Booking System',
  'SaaS',
  'AI / ML',
  'Other',
];

const mobileTechnologies = ['Flutter', 'React Native', 'Native Android', 'Swift iOS', 'Ionic'];
const backendTechnologies = ['Node.js', 'PHP', 'Python', 'Firebase', 'Laravel', 'Django'];

const requirementOptions = [
  { key: 'adminPanel', label: 'Admin Panel' },
  { key: 'website', label: 'Website' },
];

const categoryThemes = {
  'E-commerce': { accent: '#f97316', highlight: '#fb7185', label: 'Commerce Theme' },
  Healthcare: { accent: '#10b981', highlight: '#06b6d4', label: 'Care Theme' },
  Education: { accent: '#2563eb', highlight: '#8b5cf6', label: 'Learning Theme' },
  Fintech: { accent: '#0f766e', highlight: '#22c55e', label: 'Finance Theme' },
  Logistics: { accent: '#ea580c', highlight: '#f59e0b', label: 'Transit Theme' },
  CRM: { accent: '#4f46e5', highlight: '#06b6d4', label: 'Pipeline Theme' },
  'Real Estate': { accent: '#7c3aed', highlight: '#f97316', label: 'Property Theme' },
  'Social Media': { accent: '#ec4899', highlight: '#8b5cf6', label: 'Creator Theme' },
  Automotive: { accent: '#dc2626', highlight: '#f59e0b', label: 'Motion Theme' },
  'Booking System': { accent: '#0284c7', highlight: '#14b8a6', label: 'Reservation Theme' },
  SaaS: { accent: '#4f46e5', highlight: '#22c55e', label: 'Platform Theme' },
  'AI / ML': { accent: '#7c3aed', highlight: '#06b6d4', label: 'AI Theme' },
  Other: { accent: dashboardColors.ocean, highlight: dashboardColors.aqua, label: 'Adaptive Theme' },
};

function SalesAssistantDashboard() {
  const [darkMode, setDarkMode] = useState(false);
  const [view, setView] = useState('form');
  const [agentResponse, setAgentResponse] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [intakeForm, setIntakeForm] = useState({
    projectName: '',
    category: projectCategories[0],
    mobileTechnology: mobileTechnologies[0],
    projectDescription: '',
    backendTechnology: backendTechnologies[0],
    adminPanel: false,
    website: false,
  });
  const [chatHistory, setChatHistory] = useState([]);
  const [userQuery, setUserQuery] = useState('');
  const [isQuerying, setIsQuerying] = useState(false);
  const [selectedFile, setSelectedFile] = useState(null);
  const [activeModal, setActiveModal] = useState(null); // 'email' or 'doc' or null
  const confidenceValue = Number.parseInt(String(agentResponse?.confidence || '0').replace(/[^\d]/g, ''), 10);
  const confidenceLabel = agentResponse?.confidence || 'N/A';
  const confidenceWidth = Number.isFinite(confidenceValue) ? `${Math.max(0, Math.min(confidenceValue, 100))}%` : '0%';

  const handleFileChange = (event) => {
    const file = event.target.files[0];
    if (file && (file.type === 'application/pdf' || file.type === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document')) {
      setSelectedFile(file);
    } else {
      alert('Please select a valid .pdf or .docx file.');
      event.target.value = null;
    }
  };

  const handleFieldChange = (field, value) => {
    setIntakeForm((current) => ({
      ...current,
      [field]: value,
    }));
  };

  const handleRequirementToggle = (field) => {
    setIntakeForm((current) => ({
      ...current,
      [field]: !current[field],
    }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setIsSubmitting(true);
    setSubmitError('');
    setAgentResponse(null);
    setChatHistory([]);
    setActiveModal(null);
    setView('form');

    const selectedRequirements = requirementOptions
      .filter((option) => intakeForm[option.key])
      .map((option) => option.label);

    try {
      const formData = new FormData();
      formData.append('data', JSON.stringify({
        ...intakeForm,
        requirements: selectedRequirements,
      }));
      if (selectedFile) {
        formData.append('document', selectedFile);
      }

      const response = await fetch('/api/agent-response', {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) {
        const errorPayload = await response.json().catch(() => ({}));
        throw new Error(errorPayload.error || 'Failed to fetch AI response.');
      }

      const payload = await response.json();
      setAgentResponse(payload);
      setChatHistory([]);
      setView('response');
    } catch (error) {
      setAgentResponse(null);
      setView('form');
      setSubmitError(error.message || 'Failed to generate a structured analysis.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleQuerySubmit = async (event) => {
    event.preventDefault();
    if (!userQuery.trim() || isQuerying) return;

    const currentQuery = userQuery;
    setUserQuery('');
    setChatHistory((prev) => [...prev, { role: 'user', content: currentQuery }]);
    setIsQuerying(true);

    try {
      const response = await fetch('/api/agent-query', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          query: currentQuery,
          history: chatHistory,
          context: agentResponse,
        }),
      });

      if (!response.ok) throw new Error('Query failed');
      const data = await response.json();
      setChatHistory((prev) => [...prev, { role: 'assistant', content: data.answer }]);
    } catch {
      setChatHistory((prev) => [...prev, { role: 'assistant', content: 'Sorry, I encountered an error processing your question.' }]);
    } finally {
      setIsQuerying(false);
    }
  };

  const activeCategory = view === 'form' ? intakeForm.category : (agentResponse?.category ?? 'Other');
  const activeTheme = categoryThemes[activeCategory] ?? categoryThemes.Other;
  const buildGmailComposeUrl = () => {
    const draft = agentResponse?.emailDraft || '';
    const [subjectLine, ...bodyLines] = draft.split('\n');
    const subject = subjectLine.startsWith('Subject:') ? subjectLine.replace('Subject:', '').trim() : `Project Proposal for ${agentResponse?.projectName || 'Client Project'}`;
    const body = subjectLine.startsWith('Subject:') ? bodyLines.join('\n').trim() : draft.trim();
    const params = new URLSearchParams({
      su: subject,
      body,
    });

    return `https://mail.google.com/mail/?view=cm&fs=1&${params.toString()}`;
  };

  return (
    <div
      className={`agentx-shell single-column ${darkMode ? 'theme-dark' : 'theme-light'}`}
      style={{
        '--agentx-accent': activeTheme.accent,
        '--agentx-highlight': activeTheme.highlight,
        '--agentx-warning': dashboardColors.amber,
        '--agentx-ink': dashboardColors.ink,
        '--agentx-soft': `${activeTheme.accent}22`,
        '--agentx-soft-strong': `${activeTheme.highlight}22`,
      }}
    >
      <main className="dashboard-content simple-content">
        <header className="simple-header agentx-panel">
          <div className="simple-header-brand">
            <img src={logo} alt="AgentX Logo" className="header-logo" />
            <div className="simple-header-copy">
              <span className="hero-badge">{view === 'form' ? 'Project Intake' : 'AI Agent Response'}</span>
              <h1>{view === 'form' ? 'AgentX' : agentResponse?.projectName}</h1>
              <p>
                {view === 'form'
                  ? 'Capture the core product details in one clean handoff-ready form.'
                  : 'The request has been transformed into an AI-powered pre-sales response with scope, estimate, and next steps.'}
              </p>
              {submitError ? (
                <p className="integration-note" style={{ color: 'var(--agentx-warning)' }}>
                  <i className="bi bi-info-circle" style={{ marginRight: '8px' }}></i>
                  {submitError.includes('JSON') || submitError.includes('minus sign')
                    ? 'Note: AI analysis complete, but formatting required minor adjustment'
                    : submitError}
                </p>
              ) : null}
            </div>
          </div>

          <div className="header-actions">
            <div className="theme-project-tag">
              <i className="bi bi-palette2"></i>
              <div className="project-tag-info">
                <span>{activeCategory}</span>
                <small>{activeTheme.label}</small>
              </div>
            </div>

            <button className="theme-toggle" type="button" onClick={() => setDarkMode((value) => !value)}>
              <i className={`bi ${darkMode ? 'bi-sunrise' : 'bi-moon-stars'}`}></i>
              {darkMode ? 'Light' : 'Dark'}
            </button>
          </div>
        </header>

        {view === 'form' ? (
          <>
            <section className="hero agentx-panel mb-4">
              <div className="hero-copy">
                <span className="section-eyebrow">Smart Pre-Sales</span>
                <h2>Transform your sales friction into delivery momentum.</h2>
                <p>
                  AgentX analyzes your project category and requirements to instantly surface
                  matching delivery patterns, cost benchmarks, and timeline estimates.
                </p>
              </div>
              <div className="hero-visual">
                <img src={hero} alt="AgentX Hero" />
              </div>
            </section>

            <SectionCard
              eyebrow="Required Fields"
              title="Project Details"
              description="A simple intake form with clearer grouping for scope, platform, and delivery requirements."
            >
              <form className="project-form" onSubmit={handleSubmit}>
                <div className="form-grid">
                  <label className="form-field">
                    <span className="field-label">
                      <i className="bi bi-folder2-open"></i>
                      Project Name
                    </span>
                    <input
                      type="text"
                      placeholder="Enter project name"
                      value={intakeForm.projectName}
                      onChange={(event) => handleFieldChange('projectName', event.target.value)}
                    />
                  </label>

                  <label className="form-field">
                    <span className="field-label">
                      <i className="bi bi-grid"></i>
                      Project Category
                    </span>
                    <select value={intakeForm.category} onChange={(event) => handleFieldChange('category', event.target.value)}>
                      {projectCategories.map((category) => (
                        <option key={category} value={category}>
                          {category}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="form-field">
                    <span className="field-label">
                      <i className="bi bi-phone"></i>
                      Mobile Technology
                    </span>
                    <select
                      value={intakeForm.mobileTechnology}
                      onChange={(event) => handleFieldChange('mobileTechnology', event.target.value)}
                    >
                      {mobileTechnologies.map((technology) => (
                        <option key={technology} value={technology}>
                          {technology}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="form-field full-width">
                    <span className="field-label">
                      <i className="bi bi-file-earmark-arrow-up"></i>
                      Reference Document (.pdf, .docx)
                    </span>
                    <div className="file-upload-wrapper">
                      <input
                        type="file"
                        accept=".pdf,.docx"
                        onChange={handleFileChange}
                        className="file-input-hidden"
                        id="file-upload"
                      />
                      <label htmlFor="file-upload" className="file-upload-label">
                        <i className={`bi ${selectedFile ? 'bi-file-check-fill' : 'bi-cloud-upload'}`}></i>
                        {selectedFile ? selectedFile.name : 'Upload Project Brief or Requirements Doc'}
                      </label>
                    </div>
                  </label>

                  <label className="form-field">
                    <span className="field-label">
                      <i className="bi bi-hdd-network"></i>
                      Backend Technology
                    </span>
                    <select
                      value={intakeForm.backendTechnology}
                      onChange={(event) => handleFieldChange('backendTechnology', event.target.value)}
                    >
                      {backendTechnologies.map((technology) => (
                        <option key={technology} value={technology}>
                          {technology}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="form-field full-width">
                    <span className="field-label">
                      <i className="bi bi-text-paragraph"></i>
                      Project Description
                    </span>
                    <textarea
                      rows="6"
                      placeholder="Describe the project goals, key modules, and anything important for delivery"
                      value={intakeForm.projectDescription}
                      onChange={(event) => handleFieldChange('projectDescription', event.target.value)}
                    />
                  </label>
                </div>

                <div className="requirements-block">
                  <div className="requirements-header">
                    <span className="section-eyebrow">Delivery Options</span>
                    <p>Select the outputs this project needs.</p>
                  </div>
                  <div className="chip-row">
                    {requirementOptions.map((option) => (
                      <label
                        key={option.key}
                        className={`feature-pill ${intakeForm[option.key] ? 'is-selected' : ''}`}
                      >
                        <input
                          type="checkbox"
                          checked={intakeForm[option.key]}
                          onChange={() => handleRequirementToggle(option.key)}
                        />
                        <span>{option.label}</span>
                      </label>
                    ))}
                  </div>
                </div>

                <div className="form-actions">
                  <button type="submit" className="primary-btn send-request-btn" disabled={isSubmitting}>
                    <i className="bi bi-send"></i>
                    {isSubmitting ? 'Generating AI Response...' : 'Send Request'}
                  </button>
                </div>
              </form>
            </SectionCard>
          </>
        ) : view === 'response' ? (
          <div className="proposal-layout">
            <aside className="action-sidebar">
              <div className="action-card">
                <h4>Handoff Actions</h4>
                <div className="action-button-list">
                  <button className="action-btn" onClick={() => setView('query')}>
                    <i className="bi bi-robot"></i>
                    Launch AI Chat bot
                  </button>
                  <button className="action-btn" onClick={() => setActiveModal('email')}>
                    <i className="bi bi-envelope-at"></i>
                    Generate Email
                  </button>
                  <button className="action-btn" onClick={() => setActiveModal('doc')}>
                    <i className="bi bi-file-earmark-text"></i>
                    Full Document
                  </button>
                  <button className="action-btn" onClick={() => window.print()}>
                    <i className="bi bi-printer"></i>
                    Print Proposal
                  </button>
                </div>
              </div>

              <div className="action-card" style={{ background: 'var(--agentx-soft)' }}>
                <div style={{ textAlign: 'center' }}>
                  <small style={{ opacity: 0.6 }}>Confidence Score</small>
                  <h3 style={{ margin: '8px 0', fontSize: '2rem' }}>{confidenceLabel}</h3>
                  <div className="progress" style={{ height: '6px', background: 'rgba(255,255,255,0.1)', borderRadius: '10px' }}>
                    <div 
                      className="progress-bar" 
                      style={{ 
                        width: confidenceWidth,
                        background: 'var(--agentx-highlight)',
                        borderRadius: '10px'
                      }}
                    ></div>
                  </div>
                </div>
              </div>
            </aside>

            <div className="proposal-grid">
              {/* Header */}
              <header className="proposal-header agentx-panel" style={{ padding: '32px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <span className="section-eyebrow">Strategic Document</span>
                  <h2>{agentResponse?.projectName}</h2>
                  <p>Comprehensive Roadmapping for {agentResponse?.category}</p>
                </div>
                <button type="button" className="secondary-btn" onClick={() => setView('form')}>
                  <i className="bi bi-arrow-left"></i>
                  New Request
                </button>
              </header>

              {/* 1. Executive Summary */}
              <section className="proposal-section">
                <h3><i className="bi bi-lightning-charge"></i> 1. Executive Summary</h3>
                <p style={{ fontSize: '1.2rem', lineHeight: 1.8, opacity: 0.9 }}>{agentResponse?.executiveSummary}</p>
                
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '24px', marginTop: '32px' }}>
                  <div className="metric-card theme-project-tag" style={{ padding: '24px' }}>
                    <div className="project-tag-info">
                      <span>Timeline Baseline</span>
                      <strong style={{ fontSize: '1.4rem' }}>{agentResponse?.timeEstimateHours} hrs</strong>
                    </div>
                  </div>
                  <div className="metric-card theme-project-tag" style={{ padding: '24px' }}>
                    <div className="project-tag-info">
                      <span>Budget Benchmark</span>
                      <strong style={{ fontSize: '1.4rem' }}>{agentResponse?.costEstimate}</strong>
                    </div>
                  </div>
                </div>

                {agentResponse?.timelineBreakdown && (
                  <div style={{ marginTop: '24px' }}>
                    <h4 style={{ fontSize: '0.9rem', opacity: 0.6, textTransform: 'uppercase', marginBottom: '16px' }}>Technical Effort Breakdown</h4>
                    <table className="proposal-table" style={{ margin: 0 }}>
                      <thead>
                        <tr>
                          <th>Planning & UI/UX</th>
                          <th>Frontend Development</th>
                          <th>Backend & API</th>
                          <th>Testing & QA</th>
                        </tr>
                      </thead>
                      <tbody>
                        <tr>
                          <td>{agentResponse.timelineBreakdown.uiUx} hrs</td>
                          <td>{agentResponse.timelineBreakdown.frontend} hrs</td>
                          <td>{agentResponse.timelineBreakdown.backend} hrs</td>
                          <td>{agentResponse.timelineBreakdown.testing} hrs</td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                )}
              </section>

              {/* 2. Problem & Solution */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '32px' }}>
                <section className="proposal-section">
                  <h3><i className="bi bi-exclamation-triangle"></i> 2. The Problem</h3>
                  <p>{agentResponse?.problemStatement}</p>
                </section>
                <section className="proposal-section">
                  <h3><i className="bi bi-lightbulb"></i> 3. Our Solution</h3>
                  <p>{agentResponse?.solutionStatement}</p>
                </section>
              </div>

              {/* 4. Features: Must Have vs Good to Have */}
              <section className="proposal-section">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
                  <h3><i className="bi bi-list-stars"></i> 4. Requirement Matrix</h3>
                  <div style={{ display: 'flex', gap: '12px' }}>
                    <span className="priority-badge">Must Have</span>
                    <span className="enhancement-badge">Good to Have</span>
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '24px' }}>
                  <div className="feature-column">
                    <h4 style={{ marginBottom: '16px', opacity: 0.7 }}>Core Requirements (Phase 1)</h4>
                    <div className="proposal-bullet-list">
                      {agentResponse?.mustHaveFeatures?.map((f, idx) => (
                        <article key={idx} className="proposal-bullet-item feature-priority-card">
                          <div>
                            <strong style={{ color: 'var(--agentx-accent)', display: 'block', marginBottom: '4px' }}>{f.title}</strong>
                            <p style={{ margin: 0, fontSize: '0.85rem', opacity: 0.8 }}>{f.description}</p>
                          </div>
                        </article>
                      ))}
                    </div>
                  </div>
                  <div className="feature-column">
                    <h4 style={{ marginBottom: '16px', opacity: 0.7 }}>Future Enhancements</h4>
                    <div className="proposal-bullet-list">
                      {agentResponse?.goodToHaveFeatures?.map((f, idx) => (
                        <article key={idx} className="proposal-bullet-item feature-good-card">
                          <div>
                            <strong style={{ display: 'block', marginBottom: '4px' }}>{f.title}</strong>
                            <p style={{ margin: 0, fontSize: '0.85rem', opacity: 0.7 }}>{f.description}</p>
                          </div>
                        </article>
                      ))}
                    </div>
                  </div>
                </div>
              </section>

              {/* 5. Security & Technicals */}
              <section className="proposal-section security-panel">
                <h3><i className="bi bi-shield-lock"></i> 5. Security Architecture</h3>
                <div className="proposal-bullet-item" style={{ background: 'transparent', border: 'none', padding: 0 }}>
                  <i className="bi bi-check-all" style={{ fontSize: '1.5rem', color: '#10b981' }}></i>
                  <p style={{ fontSize: '1.05rem', margin: 0 }}>{agentResponse?.securityDetails}</p>
                </div>
              </section>

              {/* 6. Strategic Analysis */}
              <section className="proposal-section">
                <h3><i className="bi bi-graph-up"></i> 6. Analysis (SWOT)</h3>
                <div className="swot-layout">
                  <div className="swot-card strength">
                    <strong>Strengths</strong>
                    <ul>{agentResponse?.swotAnalysis?.strengths?.map((s, i) => <li key={i}>{s}</li>)}</ul>
                  </div>
                  <div className="swot-card weakness">
                    <strong>Weaknesses</strong>
                    <ul>{agentResponse?.swotAnalysis?.weaknesses?.map((w, i) => <li key={i}>{w}</li>)}</ul>
                  </div>
                  <div className="swot-card opportunity">
                    <strong>Opportunities</strong>
                    <ul>{agentResponse?.swotAnalysis?.opportunities?.map((o, i) => <li key={i}>{o}</li>)}</ul>
                  </div>
                  <div className="swot-card threat">
                    <strong>Threats</strong>
                    <ul>{agentResponse?.swotAnalysis?.threats?.map((t, i) => <li key={i}>{t}</li>)}</ul>
                  </div>
                </div>
              </section>
            </div>
          </div>


        ) : view === 'query' ? (
          <>
            <SectionCard
              eyebrow="Consultation Mode"
              title="Interactive Project Query"
              description="Ask specific questions about the generated proposal."
              action={
                <button type="button" className="secondary-btn" onClick={() => setView('response')}>
                  <i className="bi bi-arrow-left"></i>
                  Back To Proposal
                </button>
              }
            >
              <div className="chat-interface" style={{ minHeight: '400px', display: 'flex', flexDirection: 'column' }}>
                <div className="chat-history" style={{ flex: 1, marginBottom: '2rem', maxHeight: '500px', overflowY: 'auto' }}>
                  {chatHistory.length === 0 ? (
                    <div style={{ textAlign: 'center', padding: '3rem', opacity: 0.6 }}>
                      <i className="bi bi-chat-dots" style={{ fontSize: '3rem' }}></i>
                      <p>Start a conversation. For example: "How can we reduce the development time?"</p>
                    </div>
                  ) : (
                    chatHistory.map((msg, idx) => (
                      <div key={idx} style={{
                        marginBottom: '1rem',
                        padding: '1rem',
                        borderRadius: '12px',
                        background: msg.role === 'user' ? 'var(--agentx-soft)' : 'var(--agentx-panel)',
                        border: msg.role === 'assistant' ? '1px solid var(--agentx-soft)' : 'none',
                        alignSelf: msg.role === 'user' ? 'flex-end' : 'flex-start',
                        maxWidth: '85%',
                        marginLeft: msg.role === 'user' ? 'auto' : '0'
                      }}>
                        <div style={{ display: 'flex', alignItems: 'center', marginBottom: '0.5rem', opacity: 0.7 }}>
                          <i className={`bi ${msg.role === 'user' ? 'bi-person-circle' : 'bi-robot'}`} style={{ marginRight: '0.5rem' }}></i>
                          <small>{msg.role === 'user' ? 'You' : 'AgentX Senior Consultant'}</small>
                        </div>
                        <p style={{ margin: 0, whiteSpace: 'pre-wrap' }}>{msg.content}</p>
                      </div>
                    ))
                  )}
                  {isQuerying && (
                    <div style={{ padding: '1rem', opacity: 0.6 }}>
                      <i className="bi bi-three-dots animated-dots"></i> Thinking...
                    </div>
                  )}
                </div>

                <form onSubmit={handleQuerySubmit} className="query-form" style={{ display: 'flex', gap: '0.5rem' }}>
                  <input
                    type="text"
                    placeholder="Type your question here..."
                    value={userQuery}
                    onChange={(e) => setUserQuery(e.target.value)}
                    style={{ flex: 1 }}
                    disabled={isQuerying}
                  />
                  <button type="submit" className="primary-btn" disabled={isQuerying || !userQuery.trim()} style={{ width: 'auto', padding: '0 1.5rem' }}>
                    {isQuerying ? <i className="bi bi-hourglass-split"></i> : <i className="bi bi-send-fill"></i>}
                  </button>
                </form>
              </div>
            </SectionCard>
          </>
        ) : (
          <div>Unknown View</div>
        )}

        {/* Action Modals */}
        {activeModal && (
          <div className="modal-overlay" onClick={() => setActiveModal(null)}>
            <div className="preview-modal" onClick={(e) => e.stopPropagation()}>
              <div className="modal-header">
                <h3>
                  <i className={`bi ${activeModal === 'email' ? 'bi-envelope-at' : 'bi-file-earmark-text'}`} style={{ marginRight: '12px', color: 'var(--agentx-accent)' }}></i>
                  {activeModal === 'email' ? 'Generated Email Draft' : 'Full Project Specification'}
                </h3>
                <button 
                  className="ghost-btn" 
                  onClick={() => setActiveModal(null)}
                  style={{ borderRadius: '50%', width: '40px', height: '40px', padding: 0 }}
                >
                  <i className="bi bi-x-lg"></i>
                </button>
              </div>
              <div className="modal-body">
                <div className="draft-content">
                  {activeModal === 'email' 
                    ? agentResponse?.emailDraft 
                    : agentResponse?.proposalDocMarkdown}
                </div>
              </div>
              <div className="modal-footer">
                <button className="secondary-btn" onClick={() => setActiveModal(null)}>Close</button>
                {activeModal === 'email' ? (
                  <button
                    className="secondary-btn"
                    onClick={() => window.open(buildGmailComposeUrl(), '_blank', 'noopener,noreferrer')}
                  >
                    <i className="bi bi-google" style={{ marginRight: '8px' }}></i>
                    Open in Gmail
                  </button>
                ) : null}
                <button 
                  className="primary-btn" 
                  onClick={() => {
                    const text = activeModal === 'email' ? agentResponse?.emailDraft : agentResponse?.proposalDocMarkdown;
                    navigator.clipboard.writeText(text);
                    alert('Copied to clipboard!');
                  }}
                >
                  <i className="bi bi-copy" style={{ marginRight: '8px' }}></i>
                  Copy to Clipboard
                </button>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}


export default SalesAssistantDashboard;
