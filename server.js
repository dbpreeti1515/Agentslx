import express from 'express';
import multer from 'multer';
import { PDFParse } from 'pdf-parse';
import mammoth from 'mammoth';
import dotenv from 'dotenv';
import cors from 'cors';

dotenv.config();

const app = express();
const port = process.env.PORT || 8787;

const storage = multer.memoryStorage();
const upload = multer({
  storage,
  fileFilter: (req, file, cb) => {
    const allowedTypes = [
      'application/pdf',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    ];

    if (allowedTypes.includes(file.mimetype)) {
      cb(null, true);
      return;
    }

    cb(new Error('Only .pdf and .docx files are allowed'), false);
  },
});

app.use(cors());
app.use(express.json());

const groqEndpoint = 'https://api.groq.com/openai/v1/chat/completions';
const groqModel = process.env.GROQ_MODEL || 'llama-3.1-8b-instant';

const categoryRequirements = {
  'E-commerce': {
    mustHave: [
      'Product Catalog',
      'Product Search & Filters',
      'Shopping Cart',
      'Checkout',
      'Payment Integration',
      'Order Management',
    ],
    goodToHave: ['Wishlist', 'Product Reviews & Ratings', 'Promotions & Coupons'],
  },
  SaaS: {
    mustHave: [
      'User Registration & Login',
      'Subscription Plans',
      'Account Management',
      'Usage Tracking',
      'Admin Controls',
      'Notifications',
    ],
    goodToHave: ['Analytics Dashboard', 'Team Collaboration', 'Third-party Integrations'],
  },
  CRM: {
    mustHave: [
      'Lead Management',
      'Contact Management',
      'Sales Pipeline Tracking',
      'Task & Activity Tracking',
      'Reporting',
      'Role-Based Access',
    ],
    goodToHave: ['Email Sync', 'Workflow Automation', 'Forecasting'],
  },
  Marketplace: {
    mustHave: [
      'Buyer Registration & Login',
      'Seller Onboarding',
      'Product or Service Listings',
      'Search & Filters',
      'Checkout or Booking Flow',
      'Order or Booking Management',
    ],
    goodToHave: ['Ratings & Reviews', 'Dispute Resolution', 'Payout Tracking'],
    },
  'Booking System': {
    mustHave: [
      'User Registration & Login',
      'Availability Calendar',
      'Search & Filters',
      'Booking Flow',
      'Payment Integration',
      'Booking Management',
    ],
    goodToHave: ['Automated Reminders', 'Cancellation Handling', 'Reviews & Ratings'],
  },
  Healthcare: {
    mustHave: [
      'Patient Registration & Login',
      'Appointment Scheduling',
      'Doctor or Provider Profiles',
      'Medical Records Access',
      'Prescription or Consultation Tracking',
      'Admin Management',
    ],
    goodToHave: ['Teleconsultation', 'Insurance Verification', 'Reminder Notifications'],
  },
  Education: {
    mustHave: [
      'Student Registration & Login',
      'Course Catalog',
      'Enrollment Management',
      'Lesson Delivery',
      'Assignment & Assessment Tracking',
      'Admin or Instructor Panel',
    ],
    goodToHave: ['Certificates', 'Live Classes', 'Progress Analytics'],
  },
  Fintech: {
    mustHave: [
      'User Registration & Login',
      'KYC Verification',
      'Wallet or Account Management',
      'Transaction Tracking',
      'Payment or Transfer Flow',
      'Admin Monitoring',
    ],
    goodToHave: ['Spending Analytics', 'Fraud Alerts', 'Recurring Payments'],
  },
  'Real Estate': {
    mustHave: [
      'Property Listings',
      'Search & Filters',
      'Property Detail Pages',
      'Agent or Owner Profiles',
      'Inquiry Management',
      'Admin Panel',
    ],
    goodToHave: ['Saved Properties', 'Virtual Tours', 'Mortgage Calculator'],
  },
  Logistics: {
    mustHave: [
      'User Registration & Login',
      'Shipment Booking',
      'Order Tracking',
      'Route or Delivery Management',
      'Status Notifications',
      'Admin Operations Panel',
    ],
    goodToHave: ['Driver App Support', 'ETA Prediction', 'Analytics Dashboard'],
  },
  'AI / ML': {
    mustHave: [
      'User Registration & Login',
      'Data Input or Upload',
      'Model Processing Workflow',
      'Result Generation',
      'History Tracking',
      'Admin Controls',
    ],
    goodToHave: ['Model Performance Analytics', 'Prompt Templates', 'Third-party Integrations'],
  },
};

const vagueFeatureTerms = [
  'core functionality',
  'basic features',
  'advanced reporting',
  'security module',
  'dashboard',
  'module',
  'management system',
  'admin features',
  'analytics',
  'integrations',
];

async function extractTextFromBuffer(buffer, mimetype) {
  if (mimetype === 'application/pdf') {
    const parser = new PDFParse({ data: buffer });
    try {
      const result = await parser.getText();
      return result.text || '';
    } finally {
      await parser.destroy();
    }
  }

  if (mimetype === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document') {
    const result = await mammoth.extractRawText({ buffer });
    return result.value || '';
  }

  return '';
}

function stripCodeFences(text) {
  return text.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '').trim();
}

function parseModelJson(content) {
  if (!content) {
    throw new Error('Model returned an empty response.');
  }

  if (typeof content === 'object') {
    return content;
  }

  const cleaned = stripCodeFences(String(content));
  return JSON.parse(cleaned);
}

function extractGroqErrorMessage(status, errorText) {
  try {
    const parsed = JSON.parse(errorText);
    const message = parsed?.error?.message;
    if (message) return `Groq API Error (${status}): ${message}`;
  } catch {
    // Ignore JSON parsing issues and fall back to raw text.
  }

  return `Groq API Error (${status})`;
}

function normalizeFeatureList(list) {
  if (!Array.isArray(list)) return [];

  return list
    .map((item) => {
      if (typeof item === 'string') {
        return { title: item.trim(), description: item.trim() };
      }

      if (!item || typeof item !== 'object') return null;

      const title = String(item.title || '').trim();
      const description = String(item.description || '').trim();

      if (!title) return null;

      return {
        title,
        description: description || `${title} aligned to the project scope.`,
      };
    })
    .filter(Boolean);
}

function normalizeFeatureDescription(description, title) {
  const trimmed = String(description || '').trim();
  if (!trimmed) {
    return `${title} with a clearly defined business workflow and user outcome.`;
  }

  if (trimmed.length < 24) {
    return `${trimmed.replace(/\.*$/, '')} with clear workflow coverage and operational detail.`;
  }

  return trimmed;
}

function dedupeFeatures(features) {
  const seen = new Set();

  return features.filter((feature) => {
    const key = feature.title.toLowerCase();
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

function buildFeatureObjects(featureTitles, typeLabel) {
  return featureTitles.map((title) => ({
    title,
    description: `${title} defined as a concrete ${typeLabel.toLowerCase()} capability aligned to the project workflow.`,
  }));
}

function normalizeTimeline(total, timelineBreakdown) {
  const defaultTimeline = { uiUx: 30, frontend: 45, backend: 75, testing: 30 };
  const raw = timelineBreakdown && typeof timelineBreakdown === 'object' ? timelineBreakdown : {};
  const normalized = {
    uiUx: Number(raw.uiUx) || defaultTimeline.uiUx,
    frontend: Number(raw.frontend) || defaultTimeline.frontend,
    backend: Number(raw.backend) || defaultTimeline.backend,
    testing: Number(raw.testing) || defaultTimeline.testing,
  };

  const sum = normalized.uiUx + normalized.frontend + normalized.backend + normalized.testing;
  if (!sum || sum === total) return normalized;

  const ratio = total / sum;
  return {
    uiUx: Math.round(normalized.uiUx * ratio),
    frontend: Math.round(normalized.frontend * ratio),
    backend: Math.round(normalized.backend * ratio),
    testing: Math.max(0, total - Math.round(normalized.uiUx * ratio) - Math.round(normalized.frontend * ratio) - Math.round(normalized.backend * ratio)),
  };
}

function normalizeStringArray(value, fallback = []) {
  if (!Array.isArray(value)) return fallback;

  const items = value
    .map((entry) => String(entry || '').trim())
    .filter(Boolean);

  return items.length ? items : fallback;
}

function formatFeatureBullets(features) {
  return features.length
    ? features.map((feature) => `* ${feature.title}`).join('\n')
    : '* To be finalized after scope confirmation';
}

function calculateConfidence(result, payload, extractedText) {
  let score = 88;

  if ((payload.projectDescription || '').trim().length >= 80) score += 3;
  if (Array.isArray(payload.requirements) && payload.requirements.length > 0) score += 2;
  if ((payload.projectName || '').trim()) score += 1;
  if ((payload.category || '').trim() && payload.category !== 'Other') score += 1;
  if (extractedText.trim().length >= 200) score += 2;
  if (result.mustHaveFeatures.length >= 4) score += 1;
  if (result.goodToHaveFeatures.length >= 3) score += 1;
  if ((result.securityDetails || '').length >= 60) score += 1;
  if (result.stakeholders.length >= 2) score += 1;
  if (result.objectives.length >= 2) score += 1;

  return `${Math.min(score, 98)}%`;
}

function buildEmailDraft(result, payload) {
  const frontendLabel = payload.mobileTechnology || 'To be finalized';
  const backendLabel = payload.backendTechnology || 'To be finalized';
  const subject = `Project Proposal for ${result.projectName}`;

  return [
    `Subject: ${subject}`,
    '',
    'Dear [Client Name],',
    '',
    "I hope you're doing well.",
    '',
    `Thank you for sharing the details of your project, **${result.projectName}**. Based on your requirements, I have reviewed the scope and prepared a structured proposal outlining the solution, features, timeline, and security considerations.`,
    '',
    '---',
    '',
    '### Project Understanding',
    '',
    `We understand that you are looking to develop a **${result.category}** that focuses on delivering a seamless and scalable user experience.`,
    '',
    '---',
    '',
    '### Proposed Solution',
    '',
    'Our approach is to build a robust and efficient system that includes all core functionalities required for launch, along with optional enhancements for future scalability.',
    '',
    '---',
    '',
    '### Key Features',
    '',
    '**Must-Have (Core Features):**',
    '',
    formatFeatureBullets(result.mustHaveFeatures),
    '',
    '**Good-to-Have (Enhancements):**',
    '',
    formatFeatureBullets(result.goodToHaveFeatures),
    '',
    '---',
    '',
    '### Timeline',
    '',
    `The estimated timeline for this project is **${result.timeEstimateHours} hours**, distributed across:`,
    '',
    `* UI/UX Planning: ${result.timelineBreakdown.uiUx} hrs`,
    `* Frontend Development: ${result.timelineBreakdown.frontend} hrs`,
    `* Backend Development: ${result.timelineBreakdown.backend} hrs`,
    `* Testing & QA: ${result.timelineBreakdown.testing} hrs`,
    '',
    '---',
    '',
    '### Technology Stack',
    '',
    'We recommend using modern and scalable technologies such as:',
    '',
    `* Frontend: ${frontendLabel}`,
    `* Backend: ${backendLabel}`,
    '* Database: To be finalized based on project scale and reporting needs',
    '',
    '---',
    '',
    '### Security Considerations',
    '',
    '* Secure authentication (JWT/OAuth)',
    '* Data encryption (HTTPS)',
    '* Secure API communication',
    '* Basic compliance standards',
    '',
    '---',
    '',
    '### Next Steps',
    '',
    'Please review the proposal and let us know your feedback. We would be happy to schedule a call to discuss this further and refine the scope based on your inputs.',
    '',
    'Looking forward to your response.',
    '',
    'Best regards,',
    'Developer Bazaar Technologies',
    'Developer Bazaar Technologies',
    'info@developerbazaar.com',
  ].join('\n');
}

function formatFeatureDetails(features) {
  return features.length
    ? features.map((feature) => `- **${feature.title}:** ${feature.description}`).join('\n')
    : '- To be finalized after scope confirmation';
}

function formatStringBullets(items) {
  return items.length
    ? items.map((item) => `- ${item}`).join('\n')
    : '- To be finalized';
}

function formatScopeOfWork(scopeOfWork) {
  return scopeOfWork.length
    ? scopeOfWork
        .map((phase) => `- **${phase.phase || 'Phase'}:** ${phase.activities || 'Activities to be finalized.'}`)
        .join('\n')
    : '- **Discovery:** Requirement validation and delivery planning.\n- **Implementation:** Core product delivery, testing, and handoff.';
}

function buildProposalDocMarkdown(result, payload) {
  const frontendLabel = payload.mobileTechnology || 'To be finalized';
  const backendLabel = payload.backendTechnology || 'To be finalized';

  return [
    `# ${result.projectName} Project Specification`,
    '',
    `**Project Type:** ${result.category}`,
    `**Confidence Score:** ${result.confidence}`,
    `**Estimated Effort:** ${result.timeEstimateHours} hrs`,
    `**Estimated Budget:** ${result.costEstimate}`,
    '',
    '## Executive Summary',
    result.executiveSummary,
    '',
    '## Problem Statement',
    result.problemStatement,
    '',
    '## Proposed Solution',
    result.solutionStatement,
    '',
    '## Must-Have Features',
    formatFeatureDetails(result.mustHaveFeatures),
    '',
    '## Good-to-Have Features',
    formatFeatureDetails(result.goodToHaveFeatures),
    '',
    '## Timeline Breakdown',
    `- UI/UX Planning: ${result.timelineBreakdown.uiUx} hrs`,
    `- Frontend Development: ${result.timelineBreakdown.frontend} hrs`,
    `- Backend Development: ${result.timelineBreakdown.backend} hrs`,
    `- Testing & QA: ${result.timelineBreakdown.testing} hrs`,
    '',
    '## Technology Preferences',
    `- Frontend: ${frontendLabel}`,
    `- Backend: ${backendLabel}`,
    '- Database: To be finalized based on scale, reporting, and integration needs',
    '',
    '## Security Overview',
    result.securityDetails,
    '',
    '## Stakeholders',
    formatStringBullets(result.stakeholders),
    '',
    '## Objectives',
    formatStringBullets(result.objectives),
    '',
    '## Scope of Work',
    formatScopeOfWork(result.scopeOfWork),
    '',
    '## SWOT Analysis',
    '### Strengths',
    formatStringBullets(result.swotAnalysis.strengths),
    '',
    '### Weaknesses',
    formatStringBullets(result.swotAnalysis.weaknesses),
    '',
    '### Opportunities',
    formatStringBullets(result.swotAnalysis.opportunities),
    '',
    '### Threats',
    formatStringBullets(result.swotAnalysis.threats),
  ].join('\n');
}

function normalizeResponse(raw, payload, extractedText = '') {
  const total = Number(raw?.timeEstimateHours) || 180;
  const mustHaveFeatures = normalizeFeatureList(raw?.mustHaveFeatures);
  const goodToHaveFeatures = normalizeFeatureList(raw?.goodToHaveFeatures);
  const timelineBreakdown = normalizeTimeline(total, raw?.timelineBreakdown);

  const normalized = {
    projectName: String(raw?.projectName || payload.projectName || 'Untitled Project').trim(),
    category: String(raw?.category || payload.category || 'Other').trim(),
    confidence: '',
    executiveSummary: String(raw?.executiveSummary || 'Project analysis generated from the provided input.').trim(),
    mustHaveFeatures,
    goodToHaveFeatures,
    timeEstimateHours: total,
    timelineBreakdown,
    costEstimate: String(raw?.costEstimate || 'Estimate to be confirmed after scope validation').trim(),
    securityDetails: String(raw?.securityDetails || 'Authentication, HTTPS, secure API handling, and basic compliance controls are required.').trim(),
    emailDraft: '',
    proposalDocMarkdown: String(raw?.proposalDocMarkdown || '').trim(),
    stakeholders: normalizeStringArray(raw?.stakeholders, ['Project Sponsor', 'Operations Team', 'End Users']),
    objectives: normalizeStringArray(raw?.objectives, ['Define MVP scope', 'Launch a reliable first release']),
    problemStatement: String(raw?.problemStatement || 'The current business process lacks a focused digital workflow.').trim(),
    solutionStatement: String(raw?.solutionStatement || 'The proposed product consolidates the required workflows into a structured platform.').trim(),
    scopeOfWork: Array.isArray(raw?.scopeOfWork) ? raw.scopeOfWork : [],
    swotAnalysis: {
      strengths: normalizeStringArray(raw?.swotAnalysis?.strengths, ['Defined product scope']),
      weaknesses: normalizeStringArray(raw?.swotAnalysis?.weaknesses, ['Detailed requirements still need validation']),
      opportunities: normalizeStringArray(raw?.swotAnalysis?.opportunities, ['Operational efficiency gains']),
      threats: normalizeStringArray(raw?.swotAnalysis?.threats, ['Scope creep and unclear requirements']),
    },
  };

  normalized.confidence = calculateConfidence(normalized, payload, extractedText);
  normalized.emailDraft = buildEmailDraft(normalized, payload);
  normalized.proposalDocMarkdown = buildProposalDocMarkdown(normalized, payload);
  normalized.mustHaveFeatures = dedupeFeatures(
    normalized.mustHaveFeatures.map((feature) => ({
      ...feature,
      description: normalizeFeatureDescription(feature.description, feature.title),
    })),
  );
  normalized.goodToHaveFeatures = dedupeFeatures(
    normalized.goodToHaveFeatures.map((feature) => ({
      ...feature,
      description: normalizeFeatureDescription(feature.description, feature.title),
    })),
  );
  return normalized;
}

function validateCategoryCoverage(result) {
  const categoryRule = categoryRequirements[result.category];
  if (!categoryRule) return;

  const titles = result.mustHaveFeatures.map((feature) => feature.title.toLowerCase());
  const missing = categoryRule.mustHave.filter((required) => {
    const token = required.toLowerCase();
    return !titles.some((title) => title.includes(token) || token.includes(title));
  });

  if (missing.length) {
    throw new Error(`Model response is missing required ${result.category} features: ${missing.join(', ')}`);
  }
}

function validateFeatureQuality(result) {
  const mustHave = result.mustHaveFeatures;
  const goodToHave = result.goodToHaveFeatures;

  if (mustHave.length < 5) {
    throw new Error('Model response must include at least 5 properly defined must-have features.');
  }

  if (goodToHave.length < 3) {
    throw new Error('Model response must include at least 3 properly defined good-to-have features.');
  }

  const invalidFeature = [...mustHave, ...goodToHave].find((feature) => {
    const title = feature.title.toLowerCase();
    return vagueFeatureTerms.some((term) => title === term);
  });

  if (invalidFeature) {
    throw new Error(`Model response contains a vague feature name: ${invalidFeature.title}`);
  }
}

function backfillCategoryFeatures(result) {
  const categoryRule = categoryRequirements[result.category];
  if (!categoryRule) return result;

  const existingMustHaveTitles = new Set(result.mustHaveFeatures.map((feature) => feature.title.toLowerCase()));
  const existingGoodToHaveTitles = new Set(result.goodToHaveFeatures.map((feature) => feature.title.toLowerCase()));

  const missingMustHave = categoryRule.mustHave.filter((title) => !existingMustHaveTitles.has(title.toLowerCase()));
  const missingGoodToHave = categoryRule.goodToHave.filter((title) => !existingGoodToHaveTitles.has(title.toLowerCase()));

  return {
    ...result,
    mustHaveFeatures: dedupeFeatures([...result.mustHaveFeatures, ...buildFeatureObjects(missingMustHave, 'must-have')]),
    goodToHaveFeatures: dedupeFeatures([...result.goodToHaveFeatures, ...buildFeatureObjects(missingGoodToHave, 'good-to-have')]),
  };
}

function buildProposalPrompt(payload, extractedText) {
  const selectedRequirements = Array.isArray(payload.requirements) && payload.requirements.length
    ? payload.requirements.join(', ')
    : 'No optional requirements selected';
  const categoryRule = categoryRequirements[payload.category];

  const categoryGuidance = categoryRule
    ? [
        `CATEGORY VALIDATION: Because this is ${payload.category}, the must-have list must include these concrete capabilities: ${categoryRule.mustHave.join(', ')}.`,
        `GOOD-TO-HAVE GUIDANCE: Prefer enhancements such as ${categoryRule.goodToHave.join(', ')} when relevant.`,
      ].join('\n')
    : 'CATEGORY VALIDATION: Infer the business model from the description and ensure every feature is concrete and operational.';

  return [
    'You are an expert AI Product Analyst and Technical Proposal Generator.',
    'Analyze the project input and return only one valid JSON object.',
    '',
    'NON-NEGOTIABLE RULES:',
    '1. Do not include any UI suggestions, frontend design advice, code, architecture explanation, or implementation steps.',
    '2. The output must be specific to the category and description. Generic items such as "Core Functionality" are forbidden.',
    '3. Every must-have feature must be operational and concrete for the project domain.',
    '4. If the category is E-commerce, include features such as product catalog, search and filters, cart, checkout, payment integration, and order management.',
    '5. Must-have features must contain at least 5 items. Good-to-have features must contain at least 3 items.',
    '6. Each feature description must explain the business workflow or user action it covers. One-line vague labels are not acceptable.',
    '7. Use 180 total hours if no explicit estimate is present.',
    '8. Security must cover authentication, HTTPS/data encryption in transit, secure API handling, and basic compliance considerations.',
    '9. Confidence must be a percentage string like "86%".',
    '10. emailDraft must follow this sender identity exactly: company name "Developer Bazaar Technologies" and contact email "info@developerbazaar.com".',
    '',
    categoryGuidance,
    '',
    'Required JSON schema:',
    '{',
    '  "projectName": string,',
    '  "category": string,',
    '  "confidence": string,',
    '  "executiveSummary": string,',
    '  "mustHaveFeatures": [{ "title": string, "description": string }],',
    '  "goodToHaveFeatures": [{ "title": string, "description": string }],',
    '  "timeEstimateHours": number,',
    '  "timelineBreakdown": { "uiUx": number, "frontend": number, "backend": number, "testing": number },',
    '  "costEstimate": string,',
    '  "securityDetails": string,',
    '  "emailDraft": string,',
    '  "proposalDocMarkdown": string,',
    '  "stakeholders": string[],',
    '  "objectives": string[],',
    '  "problemStatement": string,',
    '  "solutionStatement": string,',
    '  "scopeOfWork": [{ "phase": string, "activities": string }],',
    '  "swotAnalysis": { "strengths": string[], "weaknesses": string[], "opportunities": string[], "threats": string[] }',
    '}',
    '',
    'Project input:',
    `Project Name: ${payload.projectName || 'Untitled Project'}`,
    `Category: ${payload.category || 'Other'}`,
    `Project Description: ${payload.projectDescription || 'No description provided'}`,
    `Selected Scope Add-ons: ${selectedRequirements}`,
    `Mobile Technology Preference: ${payload.mobileTechnology || 'Not specified'}`,
    `Backend Technology Preference: ${payload.backendTechnology || 'Not specified'}`,
        `Document Context: ${extractedText ? extractedText.slice(0, 4000) : 'No document uploaded'}`,
  ].join('\n');
}

app.post('/api/agent-response', upload.single('document'), async (req, res) => {
  try {
    const payload = JSON.parse(req.body.data || '{}');
    const apiKey = process.env.GROQ_API_KEY;

    if (!apiKey) {
      throw new Error('Missing GROQ_API_KEY');
    }

    const extractedText = req.file
      ? await extractTextFromBuffer(req.file.buffer, req.file.mimetype)
      : '';
    const prompt = buildProposalPrompt(payload, extractedText);

    const response = await fetch(groqEndpoint, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        messages: [
          { role: 'system', content: 'Return only valid JSON that matches the requested schema.' },
          { role: 'user', content: prompt },
        ],
        model: groqModel,
        response_format: { type: 'json_object' },
        temperature: 0.2,
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('Groq API Error:', response.status, errorText);
      throw new Error(extractGroqErrorMessage(response.status, errorText));
    }

    const data = await response.json();
    const parsed = parseModelJson(data?.choices?.[0]?.message?.content);
    const normalized = backfillCategoryFeatures(normalizeResponse(parsed, payload, extractedText));
    validateCategoryCoverage(normalized);
    validateFeatureQuality(normalized);

    res.json(normalized);
  } catch (error) {
    console.error('Proposal Generation Error:', error);
    res.status(500).json({ error: error.message || 'Internal Server Error' });
  }
});

app.post('/api/agent-query', async (req, res) => {
  try {
    const { query, history, context } = req.body;
    const apiKey = process.env.GROQ_API_KEY;

    if (!apiKey) {
      throw new Error('Missing GROQ_API_KEY');
    }

    const systemPrompt = [
      'You are the AgentX Senior Pre-Sales Consultant.',
      'Answer the client using the saved project analysis only.',
      'Keep answers specific, direct, and business-facing.',
      'Do not invent features not grounded in the provided context.',
      '',
      `Project: ${context?.projectName || 'Proposed Project'}`,
      `Category: ${context?.category || 'Custom Software'}`,
      `Summary: ${context?.executiveSummary || 'A custom software solution.'}`,
      `Must-Haves: ${JSON.stringify(context?.mustHaveFeatures || [])}`,
      `Good-to-Haves: ${JSON.stringify(context?.goodToHaveFeatures || [])}`,
      `Security: ${context?.securityDetails || 'Secure by design.'}`,
    ].join('\n');

    const messages = [
      { role: 'system', content: systemPrompt },
      ...(Array.isArray(history) ? history.map((message) => ({ role: message.role, content: message.content })) : []),
      { role: 'user', content: query },
    ];

    const response = await fetch(groqEndpoint, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        messages,
        model: groqModel,
        temperature: 0.4,
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('Groq Query Error:', response.status, errorText);
      throw new Error(extractGroqErrorMessage(response.status, errorText));
    }

    const data = await response.json();
    const answer = data?.choices?.[0]?.message?.content;

    if (!answer) {
      throw new Error('Model returned an empty chat response.');
    }

    res.json({ answer });
  } catch (error) {
    console.error('Chatbot Error:', error);
    res.status(500).json({ error: error.message || 'Query failed' });
  }
});

const server = app.listen(port, () => {
  console.log(`[AgentX Server] AI backend listening at http://localhost:${port}`);
});

server.on('error', (error) => {
  if (error?.code === 'EADDRINUSE') {
    console.log(`[AgentX Server] Port ${port} is already in use. Reusing the existing API server.`);
    process.exit(0);
    return;
  }

  throw error;
});
