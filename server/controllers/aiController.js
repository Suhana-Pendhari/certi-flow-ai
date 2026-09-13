import { generateCertificateDesign, generateEmail, getActiveProvider } from '../services/aiService.js';

export const generateDesign = async (req, res) => {
  try {
    const { prompt } = req.body;
    if (!prompt?.trim()) {
      return res.status(400).json({ message: 'Please provide a description for the certificate' });
    }

    if (!getActiveProvider()) {
      return res.status(503).json({
        message: 'AI provider not configured. Please set GEMINI_API_KEY or MISTRAL_API_KEY in .env',
      });
    }

    const design = await generateCertificateDesign(prompt);
    res.json(design);
  } catch (error) {
    console.error('AI design error:', error.message);
    const msg = error.message || '';
    let userMessage = 'Failed to generate design. Please try again or fill the form manually.';

    if (msg.includes('API key') || msg.includes('API_KEY')) {
      userMessage = 'Invalid or missing Gemini API key. Check GEMINI_API_KEY in your .env file.';
    } else if (msg.includes('429') || msg.includes('quota')) {
      userMessage = 'AI quota exceeded. Please wait a moment and try again.';
    } else if (msg.includes('404') || msg.includes('not found')) {
      userMessage = 'AI model unavailable. Restart the backend after updating the server.';
    }

    res.status(500).json({ message: userMessage });
  }
};

export const generateEmailContent = async (req, res) => {
  try {
    const { studentName, eventName, organization, certificateTitle } = req.body;
    if (!getActiveProvider()) {
      return res.status(503).json({ message: 'AI provider not configured' });
    }
    const email = await generateEmail({ studentName, eventName, organization, certificateTitle });
    res.json(email);
  } catch (error) {
    res.status(500).json({ message: 'Failed to generate email content' });
  }
};
