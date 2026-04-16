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

  const buildFallbackResponse = (selectedRequirements) => {
    const projectName = intakeForm.projectName.trim() || 'Untitled Project';
    const requirementsText = selectedRequirements.length > 0 ? selectedRequirements.join(', ') : 'Core mobile app scope';
    const premiumScope = selectedRequirements.length >= 2;

    return {
      projectName,
      category: intakeForm.category,
      confidence: premiumScope ? '84%' : '76%',
      verdict: 'Most features require enhancements and additional improvements before the application is ready for a final proposal.',
      summary: `${projectName} looks like a ${intakeForm.category.toLowerCase()} product using ${intakeForm.mobileTechnology} for the app experience and ${intakeForm.backendTechnology} for the backend layer.`,
      estimate: premiumScope ? '$18k - $28k estimated build range.' : '$10k - $16k estimated build range.',
      timeEstimate: premiumScope ? '10 to 14 weeks with staged reviews and QA gates.' : '6 to 8 weeks for a focused MVP handoff.',
      timeline: premiumScope ? 'Discovery, UI, development, QA, and launch support in phased delivery.' : 'Discovery, MVP build, QA, and launch support in a lean cycle.',
      email: `Hi, I reviewed ${projectName} and prepared an initial solution direction using ${intakeForm.mobileTechnology} with ${intakeForm.backendTechnology}. Recommended scope includes ${requirementsText}.`,
      description: intakeForm.projectDescription.trim() || 'No project description was added.',
      requirementsText,
      techStack: [
        `${intakeForm.mobileTechnology} for the frontend application`,
        `${intakeForm.backendTechnology} for backend services`,
        'REST API for client and admin communication',
      ],
      security: [
        'Role-based access control for user and admin flows',
        'Secure API authentication and token management',
        'Encrypted transport with HTTPS and input validation',
      ],
      goodToHave: [
        'Push notifications for engagement and updates',
        'Analytics dashboard for usage insights',
        'Audit logs for admin-side tracking',
      ],
      nextSteps: [
        'Confirm the final features required for the first release.',
        'Lock the timeline and delivery milestones for proposal drafting.',
        'Gather branding, reference apps, and admin workflow expectations.',
      ],
    };
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setIsSubmitting(true);
    setSubmitError('');

    const selectedRequirements = requirementOptions
      .filter((option) => intakeForm[option.key])
      .map((option) => option.label);

    try {
      const response = await fetch('/api/agent-response', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          ...intakeForm,
          requirements: selectedRequirements,
        }),
      });

      if (!response.ok) {
        const errorPayload = await response.json().catch(() => ({}));
        throw new Error(errorPayload.error || 'Failed to fetch AI response.');
      }

      const payload = await response.json();
      setAgentResponse(payload);
      setView('response');
    } catch (error) {
      setAgentResponse(buildFallbackResponse(selectedRequirements));
      setView('response');
      setSubmitError(error.message || 'Groq integration failed. Showing fallback response.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const activeCategory = view === 'form' ? intakeForm.category : (agentResponse?.category ?? 'Other');
  const activeTheme = categoryThemes[activeCategory] ?? categoryThemes.Other;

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
              {submitError ? <p className="integration-note">{submitError}</p> : null}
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
        ) : (
          <>
            <SectionCard
              eyebrow="Agent Analysis"
              title="AI Response Screen"
              description="Generated instantly from the project request."
              action={
                <button type="button" className="secondary-btn" onClick={() => setView('form')}>
                  <i className="bi bi-arrow-left"></i>
                  Back To Form
                </button>
              }
            >
              <div className="agent-verdict-banner">
                <div className="response-card-icon">
                  <i className="bi bi-robot"></i>
                </div>
                <div>
                  <span className="section-eyebrow">Agent Verdict</span>
                  <p>{agentResponse?.verdict}</p>
                </div>
              </div>
              <div className="agent-response-grid">
                <article className="response-card">
                  <div className="response-card-icon">
                    <i className="bi bi-box-seam"></i>
                  </div>
                  <div>
                    <h3>Project Summary</h3>
                    <p>{agentResponse?.summary}</p>
                  </div>
                </article>

                <article className="response-card">
                  <div className="response-card-icon">
                    <i className="bi bi-cash-stack"></i>
                  </div>
                  <div>
                    <h3>Cost Estimate</h3>
                    <p>{agentResponse?.estimate}</p>
                  </div>
                </article>

                <article className="response-card">
                  <div className="response-card-icon">
                    <i className="bi bi-clock-history"></i>
                  </div>
                  <div>
                    <h3>Time Estimate</h3>
                    <p>{agentResponse?.timeEstimate}</p>
                  </div>
                </article>

                <article className="response-card">
                  <div className="response-card-icon">
                    <i className="bi bi-envelope-paper"></i>
                  </div>
                  <div>
                    <h3>Client Reply Draft</h3>
                    <p>{agentResponse?.email}</p>
                  </div>
                </article>
              </div>
            </SectionCard>

            <SectionCard
              eyebrow="AI Notes"
              title="Request Breakdown"
              description="The core details the AI agent used to prepare the response."
            >
              <div className="response-detail-grid">
                <div className="response-detail-card">
                  <span className="section-eyebrow">Project Brief</span>
                  <p>{agentResponse?.description}</p>
                </div>

                <div className="response-detail-card">
                  <span className="section-eyebrow">Required Outputs</span>
                  <p>{agentResponse?.requirementsText}</p>
                </div>

                <div className="response-detail-card response-confidence-card">
                  <span className="section-eyebrow">Confidence Score</span>
                  <strong>{agentResponse?.confidence}</strong>
                  <p>The request contains enough detail for a strong first estimate and proposal draft.</p>
                </div>
              </div>
            </SectionCard>

            <SectionCard
              eyebrow="Recommended Panels"
              title="Tech Stack, Security, And Good To Have"
              description="Structured AI output returned from the project review."
            >
              <div className="response-detail-grid">
                <div className="response-detail-card">
                  <span className="section-eyebrow">Tech Stack</span>
                  <div className="response-bullet-list">
                    {agentResponse?.techStack?.map((item) => (
                      <div key={item} className="response-bullet-item">
                        <i className="bi bi-cpu"></i>
                        <span>{item}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="response-detail-card">
                  <span className="section-eyebrow">Security</span>
                  <div className="response-bullet-list">
                    {agentResponse?.security?.map((item) => (
                      <div key={item} className="response-bullet-item">
                        <i className="bi bi-shield-check"></i>
                        <span>{item}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="response-detail-card">
                  <span className="section-eyebrow">Good To Have</span>
                  <div className="response-bullet-list">
                    {agentResponse?.goodToHave?.map((item) => (
                      <div key={item} className="response-bullet-item">
                        <i className="bi bi-stars"></i>
                        <span>{item}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </SectionCard>

            <SectionCard
              eyebrow="Next Steps"
              title="AI Suggestions"
              description="Recommended follow-up actions after the initial request review."
            >
              <div className="next-steps-list">
                {agentResponse?.nextSteps?.map((step) => (
                  <div key={step} className="next-step-item">
                    <i className="bi bi-check2-circle"></i>
                    <span>{step}</span>
                  </div>
                ))}
              </div>
            </SectionCard>
          </>
        )}
      </main>
    </div>
  );
}

export default SalesAssistantDashboard;
