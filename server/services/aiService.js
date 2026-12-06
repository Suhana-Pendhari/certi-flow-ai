import { GoogleGenerativeAI } from '@google/generative-ai';

const getProvider = () => (process.env.AI_PROVIDER || 'gemini').toLowerCase();

const GEMINI_MODELS = [
  process.env.GEMINI_MODEL,
  'gemini-2.5-flash',
  'gemini-3.6-flash',
  'gemini-2.0-flash-lite',
].filter(Boolean);

const DESIGN_SCHEMA = {
  type: 'object',
  properties: {
    title: { type: 'string' },
    subtitle: { type: 'string' },
    description: { type: 'string' },
    theme: { type: 'string' },
    layout: { type: 'string' },
    primaryColor: { type: 'string' },
    secondaryColor: { type: 'string' },
    organization: { type: 'string' },
    eventName: { type: 'string' },
    issuerName: { type: 'string' },
    signatureText: { type: 'string' },
    template: {
      type: 'string',
      enum: ['classic-gold', 'modern-orange', 'professional-black', 'academic', 'minimal', 'workshop', 'emerald', 'royal', 'burgundy', 'midnight', 'violet', 'teal'],
    },
  },
  required: ['title', 'subtitle', 'description', 'primaryColor', 'secondaryColor', 'template'],
};

const parseJsonFromText = (text) => {
  const cleaned = text.replace(/```json\s*/gi, '').replace(/```/g, '').trim();
  const jsonMatch = cleaned.match(/\{[\s\S]*\}/);
  if (!jsonMatch) throw new Error('AI did not return valid JSON');
  return JSON.parse(jsonMatch[0]);
};

const generateWithGemini = async (prompt, systemInstruction, responseSchema = null) => {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw new Error('GEMINI_API_KEY is not configured');

  const genAI = new GoogleGenerativeAI(apiKey);
  let lastError = null;

  const attempts = [
    responseSchema
      ? { responseMimeType: 'application/json', responseSchema }
      : { responseMimeType: 'application/json' },
    {}, // plain text fallback
  ];

  for (const generationConfig of attempts) {
    for (const modelName of GEMINI_MODELS) {
      try {
        const model = genAI.getGenerativeModel({
          model: modelName,
          systemInstruction,
          ...(Object.keys(generationConfig).length ? { generationConfig } : {}),
        });

        const result = await model.generateContent(prompt);
        return parseJsonFromText(result.response.text());
      } catch (error) {
        lastError = error;
        const msg = error.message || '';
        if (msg.includes('404') || msg.includes('not found') || msg.includes('no longer available')) {
          continue;
        }
        if (msg.includes('responseSchema') || msg.includes('responseMimeType')) {
          break; // try next attempt without schema
        }
        throw error;
      }
    }
  }

  throw lastError || new Error('All Gemini models failed');
};

const generateWithMistral = async (prompt, systemInstruction) => {
  const apiKey = process.env.MISTRAL_API_KEY;
  if (!apiKey) throw new Error('MISTRAL_API_KEY is not configured');

  const response = await fetch('https://api.mistral.ai/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: 'mistral-small-latest',
      messages: [
        { role: 'system', content: systemInstruction },
        { role: 'user', content: prompt },
      ],
      response_format: { type: 'json_object' },
    }),
  });

  if (!response.ok) {
    const err = await response.text();
    throw new Error(`Mistral API error: ${err}`);
  }

  const data = await response.json();
  const text = data.choices?.[0]?.message?.content;
  if (!text) throw new Error('Empty response from Mistral');
  return parseJsonFromText(text);
};

const callAI = async (prompt, systemInstruction, responseSchema = null) => {
  const provider = getProvider();
  if (provider === 'mistral') return generateWithMistral(prompt, systemInstruction);
  return generateWithGemini(prompt, systemInstruction, responseSchema);
};

const DESIGN_INSTRUCTION = `You are a certificate design assistant. Return ONLY a valid JSON object with these fields:
{
  "title": "string",
  "subtitle": "string",
  "description": "string",
  "theme": "string",
  "layout": "string",
  "primaryColor": "hex color like #F97316",
  "secondaryColor": "hex color like #111111",
  "organization": "string",
  "eventName": "string",
  "issuerName": "string",
  "signatureText": "string",
  "template": "one of: classic-gold, modern-orange, professional-black, academic, minimal, workshop, emerald, royal, burgundy, midnight, violet, teal"
}
Do not include markdown, explanations, or HTML. Only JSON.`;

export const generateCertificateDesign = async (userPrompt) => {
  const design = await callAI(userPrompt, DESIGN_INSTRUCTION, DESIGN_SCHEMA);

  const validTemplates = ['classic-gold', 'modern-orange', 'professional-black', 'academic', 'minimal', 'workshop', 'emerald', 'royal', 'burgundy', 'midnight', 'violet', 'teal'];
  if (!validTemplates.includes(design.template)) {
    design.template = 'modern-orange';
  }

  return design;
};

export const generateEmail = async ({ studentName, eventName, organization, certificateTitle }) => {
  const systemInstruction = `You are an email writing assistant. Return ONLY a valid JSON object:
{
  "subject": "email subject line",
  "body": "email body text (plain text, no HTML)"
}
Keep it professional, warm, and concise.`;

  const prompt = `Write a certificate delivery email for:
Student: ${studentName}
Event/Course: ${eventName || 'the program'}
Organization: ${organization || 'our organization'}
Certificate Title: ${certificateTitle || 'Certificate of Completion'}`;

  return callAI(prompt, systemInstruction);
};

export const getActiveProvider = () => {
  const provider = getProvider();
  if (provider === 'mistral' && process.env.MISTRAL_API_KEY) return 'mistral';
  if (process.env.GEMINI_API_KEY) return 'gemini';
  return null;
};
