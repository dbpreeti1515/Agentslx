import express from 'express';
import Groq from 'groq-sdk';
import cors from 'cors';
import dotenv from 'dotenv';

dotenv.config();

const app = express();
const port = 8787;
const groq = new Groq({
  apiKey: process.env.GROQ_API_KEY,
  baseURL: "https://api.groq.com/openai/v1"
});

app.use(cors());
app.use(express.json());

/**
 * AI Agent Project Analysis Endpoint
 */
app.post('/api/agent-response', async (req, res) => {
  const {
    projectName,
    category,
    mobileTechnology,
    backendTechnology,
    projectDescription,
    requirements
  } = req.body;

  console.log(`Analyzing project: ${projectName} (${category})...`);

  try {
    const chatCompletion = await groq.chat.completions.create({
      messages: [
        {
          role: "system",
          content: `You are a high-level Pre-Sales AI Architect for AgentX. 
          Your goal is to transform a sales intake form into a professional, delivery-focused project analysis.
          
          STRICT JSON OUTPUT FORMAT:
          {
            "projectName": "The name of the project",
            "category": "The industry category",
            "confidence": "A percentage score (e.g., 90%) representing data clarity",
            "summary": "A 6-10 sentence executive summary of the product vision",
            "estimate": "A realistic cost range (e.g., $20k - $35k)",
            "timeEstimate": "A realistic development duration (e.g., 10-14 weeks)",
            "timeline": "A summary of the primary delivery phases",
            "email": "A professional email draft sent from the sales assistant to the client",
            "description": "The refined project description summary",
            "requirementsText": "A summary of the core scope and requirements",
            "techStack": ["List of 10-15 specific technical recommendations"],
            "security": ["List of 10-15 critical security considerations"],
            "goodToHave": ["List of 10-15 recommended future-phase features"],
            "nextSteps": ["List of 6 clear immediate next steps for the engineering handoff"]
          }

          RULES:
          1. Strictly return ONLY the JSON object.
          2. Use professional, authoritative, but concise language.
          3. Base recommendations on ${mobileTechnology} and ${backendTechnology} as specified in the intake.`
        },
        {
          role: "user",
          content: `Project Details:
          - Name: ${projectName}
          - Industry: ${category}
          - Mobile: ${mobileTechnology}
          - Backend: ${backendTechnology}
          - Description: ${projectDescription}
          - Scope: ${requirements?.join(', ') || 'Standard scope'}`
        }
      ],

      model: "llama-3.3-70b-versatile",
      response_format: { type: "json_object" }
    });

    const responseContent = chatCompletion.choices[0]?.message?.content;
    const analysis = JSON.parse(responseContent);

    res.json(analysis);
  } catch (error) {
    console.error('Groq API Error:', error);
    res.status(500).json({
      error: 'The AI Agent is currently unreachable. Please check your GROQ_API_KEY in the .env file.'
    });
  }
});

app.listen(port, () => {
  console.log(`\x1b[35m[AgentX Server]\x1b[0m AI backend listening at http://localhost:${port}`);
});
