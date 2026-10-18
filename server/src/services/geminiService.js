/**
 * MediGuide AI — Gemini AI Service
 *
 * Integrates Google Gemini via the official @google/genai SDK.
 * Handles multimodal document extraction, educational medical explanations,
 * and report-grounded health Q&A chat.
 *
 * Safety & Privacy Rules:
 * - NO API KEYS EXPOSED: Read strictly from process.env.GEMINI_API_KEY dynamically.
 * - STRICT EDUCATIONAL INVARIANT: Never diagnose diseases or prescribe medications.
 * - ZERO HALLUCINATION: Clearly identify missing or unreadable values.
 * - ZERO FAKE RESPONSES: Never return fake AI answers when the real API fails.
 * - MODEL CONFIGURABILITY: Configured via process.env.GEMINI_MODEL (default: gemini-3.8-flash).
 */

import { GoogleGenAI } from '@google/genai';

export class GeminiService {
  constructor() {
    this.defaultModel = 'gemini-3.8-flash';
  }

  /**
   * Dynamically fetch the current API key from environment
   * @returns {string|null}
   */
  getApiKey() {
    const key = process.env.GEMINI_API_KEY;
    if (key && typeof key === 'string') {
      const trimmed = key.trim();
      if (trimmed !== '' && !trimmed.includes('your_gemini_api_key_here')) {
        return trimmed;
      }
    }
    return null;
  }

  /**
   * Dynamically fetch configured model name
   * @returns {string}
   */
  getModelName() {
    return process.env.GEMINI_MODEL || this.defaultModel;
  }

  /**
   * Check if a valid, non-placeholder Gemini API key is configured
   * @returns {boolean}
   */
  isConfigured() {
    return Boolean(this.getApiKey());
  }

  /**
   * Create an authenticated GoogleGenAI client instance
   * @returns {GoogleGenAI}
   */
  ensureClient() {
    const apiKey = this.getApiKey();
    if (!apiKey) {
      const error = new Error(
        'Gemini API key is not configured in server/.env. Please provide a valid GEMINI_API_KEY.'
      );
      error.statusCode = 503;
      throw error;
    }
    return new GoogleGenAI({ apiKey });
  }

  /**
   * Robust model call with automatic fallback to supported modern model
   * @private
   */
  async _generateContentWithFallback(ai, requestConfig) {
    const requestedModel = this.getModelName();
    try {
      return await ai.models.generateContent({
        ...requestConfig,
        model: requestedModel,
      });
    } catch (err) {
      // If configured model returned 404/not found or retired, fallback to gemini-3.8-flash
      const isModelNotFound =
        err.status === 404 ||
        err.message?.includes('not found') ||
        err.message?.includes('no longer available') ||
        err.message?.includes('models/');

      if (isModelNotFound && requestedModel !== this.defaultModel) {
        console.warn(`⚠️  Model "${requestedModel}" returned 404. Retrying with "${this.defaultModel}"...`);
        return await ai.models.generateContent({
          ...requestConfig,
          model: this.defaultModel,
        });
      }
      throw err;
    }
  }

  /**
   * Extract structured clinical readings and generate an educational explanation
   * from a raw file buffer (PDF, JPEG, PNG).
   *
   * @param {Object} params
   * @param {Buffer} params.fileBuffer - Raw file bytes from Multer
   * @param {string} params.mimeType - e.g. 'application/pdf', 'image/jpeg', 'image/png'
   * @param {string} params.originalFilename - Client filename
   * @returns {Promise<Object>} Structured report data & explanation
   */
  async extractAndExplainDocument({ fileBuffer, mimeType, originalFilename = 'report' }) {
    const ai = this.ensureClient();

    const systemInstruction = `You are an educational medical report interpreter for MediGuide AI.
Your role is strictly educational. You help patients understand health terminology and laboratory measurements in plain, reassuring language.

CRITICAL SAFETY AND ETHICAL INVARIANTS:
1. STRICTLY EDUCATIONAL: You are NOT a doctor. DO NOT provide medical diagnoses (e.g. never say "You have diabetes" or "This indicates anemia").
2. NO PRESCRIPTIONS OR MEDICAL ADVICE: DO NOT prescribe medications, recommend specific drug dosages, or direct treatment plans.
3. ZERO HALLUCINATION: DO NOT invent, fabricate, or guess any values, units, or reference ranges that are not visible in the document.
4. UNREADABLE / MISSING VALUES: If any part of the document is illegible, smudged, cut off, or missing a reference range, explicitly list it in the "unreadableOrMissing" field.
5. EXPLAIN PHYSIOLOGY: Explain what each marker measures in the body (e.g. "Hemoglobin is an oxygen-carrying protein...") and compare the result against the provided reference range.
6. MANDATORY DISCLAIMER: Every summary and explanation must remind the user to discuss these findings with their licensed physician.

You MUST respond strictly with a valid JSON object matching this schema:
{
  "summary": "A 2-4 sentence plain-language overview of the test panel and what was evaluated.",
  "findings": ["Array of notable observations described purely educationally without diagnostic claims."],
  "values": [
    {
      "label": "Name of test/marker (e.g. Fasting Blood Glucose, Platelet Count)",
      "value": "Measured numerical or qualitative reading (e.g. 98, Normal)",
      "unit": "Unit of measurement if specified (e.g. mg/dL, 10^3/uL)",
      "referenceRange": "Standard reference range if printed (e.g. 70-99 mg/dL)"
    }
  ],
  "unreadableOrMissing": ["Descriptions of any illegible numbers, clipped text, or missing reference ranges."],
  "educationalExplanation": "A comprehensive patient-friendly explanation of the report, breaking down the tests into understandable terms."
}`;

    const prompt = `Please analyze this medical report (${originalFilename}) and extract the laboratory values, observations, and educational explanation according to the system instructions.`;

    const base64Data = fileBuffer.toString('base64');

    try {
      const response = await this._generateContentWithFallback(ai, {
        contents: [
          {
            role: 'user',
            parts: [
              { text: prompt },
              {
                inlineData: {
                  mimeType,
                  data: base64Data,
                },
              },
            ],
          },
        ],
        config: {
          systemInstruction,
          responseMimeType: 'application/json',
          temperature: 0.2,
        },
      });

      const rawText = response.text?.trim() || '{}';
      const parsed = JSON.parse(rawText);

      return {
        summary: parsed.summary || 'Lab report document processed.',
        findings: Array.isArray(parsed.findings) ? parsed.findings : [],
        values: Array.isArray(parsed.values) ? parsed.values.map((v) => ({
          label: String(v.label || 'Unknown Test').slice(0, 120),
          value: String(v.value || 'N/A').slice(0, 200),
          unit: String(v.unit || '').slice(0, 50),
          referenceRange: String(v.referenceRange || '').slice(0, 100),
        })) : [],
        unreadableOrMissing: Array.isArray(parsed.unreadableOrMissing) ? parsed.unreadableOrMissing : [],
        educationalExplanation: parsed.educationalExplanation || parsed.summary || 'Educational explanation generated.',
        modelUsed: this.getModelName(),
      };
    } catch (error) {
      console.error('❌  Gemini document extraction error:', error.message);
      throw new Error(`Gemini AI analysis failed: ${error.message}`);
    }
  }

  /**
   * Generate an educational explanation for an existing report with extracted values
   *
   * @param {Object} report
   * @returns {Promise<string>}
   */
  async generateReportExplanation(report) {
    const ai = this.ensureClient();

    const systemInstruction = `You are MediGuide AI, an educational health literacy assistant.
Explain the provided laboratory report measurements in plain, accessible, and reassuring language.

SAFETY RULES:
- Never diagnose any disease or clinical condition.
- Never suggest medications or treatments.
- Explain what each marker does in normal physiology.
- Clearly note if any value appears outside typical reference intervals, explaining what factors might cause variation in general educational terms.
- Always include an educational disclaimer that only a licensed medical doctor can interpret results in clinical context.`;

    const reportData = {
      filename: report.originalFilename,
      summary: report.extractedData?.summary,
      findings: report.extractedData?.findings,
      values: report.extractedData?.values,
    };

    const prompt = `Please provide an educational explanation for the following report data:\n${JSON.stringify(reportData, null, 2)}`;

    try {
      const response = await this._generateContentWithFallback(ai, {
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        config: {
          systemInstruction,
          temperature: 0.3,
        },
      });

      return response.text?.trim() || 'Educational explanation could not be generated.';
    } catch (error) {
      console.error('❌  Gemini explanation error:', error.message);
      throw new Error(`Failed to generate educational explanation: ${error.message}`);
    }
  }

  /**
   * Generate a report-grounded conversational response to a user question
   *
   * @param {Object} params
   * @param {Object} params.report - Scoped Report document
   * @param {Array} params.conversationHistory - Prior messages [{ role, content }]
   * @param {string} params.userQuestion - User's question string
   * @returns {Promise<string>} Educational assistant response
   */
  async chatWithReportContext({ report, conversationHistory = [], userQuestion }) {
    if (!userQuestion || typeof userQuestion !== 'string' || !userQuestion.trim()) {
      throw new Error('User question cannot be empty.');
    }

    const ai = this.ensureClient();

    const reportContext = `
=== REPORT CONTEXT ===
Document: ${report.originalFilename}
Summary: ${report.extractedData?.summary || 'Not available'}
Observed Findings: ${(report.extractedData?.findings || []).join('; ') || 'None listed'}
Lab Values:
${(report.extractedData?.values || [])
  .map(
    (v) =>
      `- ${v.label}: ${v.value} ${v.unit || ''} (Reference Range: ${v.referenceRange || 'Not specified'})`
  )
  .join('\n') || 'No numerical readings extracted'}
Initial Educational Overview: ${report.educationalExplanation?.content || 'None'}
======================`;

    const systemInstruction = `You are MediGuide AI, an educational health literacy assistant answering questions about a user's medical report.

SAFETY AND COMPLIANCE RULES:
1. STRICTLY EDUCATIONAL: You are answering questions to help the user understand biological terminology, lab units, and general health literacy.
2. NO CLINICAL DIAGNOSES: Never say "You have X disease", "Your result means you are sick", or make diagnostic assertions.
3. NO TREATMENT OR MEDICATION ADVICE: Never advise starting, stopping, or altering medications or treatments.
4. GROUNDED IN REPORT: Only refer to the tests and values present in the REPORT CONTEXT. If the user asks about tests or symptoms not in this report, state clearly that this report does not contain that information.
5. MISSING/UNREADABLE DATA: If a user asks about an unreadable or unlisted value, clearly state that it is not available in the report.
6. EMPOWERMENT & PHYSICIAN CONSULTATION: Encourage the user to bring informed questions to their healthcare provider.`;

    // Format conversation history for Gemini multi-turn format
    const contents = [
      {
        role: 'user',
        parts: [{ text: `Here is my medical report context for our conversation:\n${reportContext}` }],
      },
      {
        role: 'model',
        parts: [
          {
            text: `I have reviewed the educational details of your report "${report.originalFilename}". I'm here to help explain what these test markers mean, how reference ranges work, and answer your health literacy questions. How can I help? (Note: I provide educational information only, not medical diagnoses or treatment advice.)`,
          },
        ],
      },
    ];

    // Append prior conversation turns (sliding window of last 10 messages for token efficiency)
    const recentHistory = conversationHistory.slice(-10);
    for (const msg of recentHistory) {
      contents.push({
        role: msg.role === 'assistant' ? 'model' : 'user',
        parts: [{ text: msg.content }],
      });
    }

    // Append current user question
    contents.push({
      role: 'user',
      parts: [{ text: userQuestion.trim() }],
    });

    try {
      const response = await this._generateContentWithFallback(ai, {
        contents,
        config: {
          systemInstruction,
          temperature: 0.3,
        },
      });

      return response.text?.trim() || 'I could not generate an answer at this time. Please try rephrasing your question.';
    } catch (error) {
      console.error('❌  Gemini report chat error:', error.message);
      throw new Error(`Gemini AI chat failed: ${error.message}`);
    }
  }
}

export const geminiService = new GeminiService();
export default geminiService;
