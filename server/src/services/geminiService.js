/**
 * MediGuide AI — Gemini AI Service
 *
 * Integrates Google Gemini via the official @google/genai SDK.
 * Handles multimodal document extraction, educational medical explanations,
 * and report-grounded health Q&A chat with robust quota limit detection and error normalization.
 *
 * Safety & Privacy Rules:
 * - NO API KEYS EXPOSED: Read strictly from process.env.GEMINI_API_KEY dynamically.
 * - STRICT EDUCATIONAL INVARIANT: Never diagnose diseases or prescribe medications.
 * - ZERO HALLUCINATION: Clearly identify missing or unreadable values.
 * - ZERO FAKE RESPONSES: Never return fake AI answers when the real API fails.
 * - MODEL CONFIGURABILITY: Configured via process.env.GEMINI_MODEL (default: gemini-3.5-flash-lite).
 * - GRACEFUL 429 HANDLING: Normalizes quota limits, extracts RetryInfo, and prevents retry loops.
 */

import { GoogleGenAI } from '@google/genai';

/**
 * Custom Error class for normalized Gemini API errors.
 */
export class GeminiApiError extends Error {
  constructor({
    message,
    statusCode = 502,
    errorType = 'GENERIC_AI_ERROR',
    retryAfterSeconds = null,
    retryAfterFriendly = null,
    rawDetails = null,
  }) {
    super(message);
    this.name = 'GeminiApiError';
    this.statusCode = statusCode;
    this.errorType = errorType; // 'QUOTA_EXHAUSTED' | 'INVALID_API_KEY' | 'MODEL_NOT_FOUND' | 'SERVICE_UNAVAILABLE' | 'GENERIC_AI_ERROR'
    this.retryAfterSeconds = retryAfterSeconds;
    this.retryAfterFriendly = retryAfterFriendly;
    this.rawDetails = rawDetails;
    this.userFriendlyMessage = this._computeFriendlyMessage();
  }

  _computeFriendlyMessage() {
    if (this.errorType === 'QUOTA_EXHAUSTED') {
      return 'The AI assistant has temporarily reached its usage limit. Please try again later.';
    }
    if (this.errorType === 'INVALID_API_KEY') {
      return 'AI service is currently unavailable due to configuration. Please check your API key.';
    }
    if (this.errorType === 'MODEL_NOT_FOUND') {
      return 'The configured AI model is temporarily unavailable. Please try again later.';
    }
    return 'The AI assistant is temporarily unavailable. Please try again in a few moments.';
  }
}

/**
 * Parse and normalize an error thrown by the Gemini SDK or HTTP layer.
 * @param {any} err
 * @returns {GeminiApiError}
 */
export function parseGeminiError(err) {
  if (err instanceof GeminiApiError) {
    return err;
  }

  const rawMessage = typeof err?.message === 'string' ? err.message : String(err || '');
  let parsedJson = null;

  try {
    const jsonStart = rawMessage.indexOf('{');
    const jsonEnd = rawMessage.lastIndexOf('}');
    if (jsonStart !== -1 && jsonEnd > jsonStart) {
      parsedJson = JSON.parse(rawMessage.slice(jsonStart, jsonEnd + 1));
    }
  } catch {
    parsedJson = null;
  }

  const innerError = parsedJson?.error || parsedJson || {};
  const status = err?.status || err?.statusCode || innerError?.code || innerError?.status;
  const combinedText = `${rawMessage} ${innerError?.message || ''} ${innerError?.status || ''}`.toLowerCase();

  // 1. Quota / Rate-limit detection (429 or RESOURCE_EXHAUSTED)
  const isQuota =
    status === 429 ||
    status === 'RESOURCE_EXHAUSTED' ||
    combinedText.includes('resource_exhausted') ||
    combinedText.includes('quota exceeded') ||
    combinedText.includes('exceeded your current quota') ||
    combinedText.includes('rate_limit') ||
    combinedText.includes('too many requests');

  if (isQuota) {
    let retryAfterSeconds = null;
    let retryAfterFriendly = null;

    // Check for Google RetryInfo in details
    const details = Array.isArray(innerError?.details)
      ? innerError.details
      : (Array.isArray(err?.errorDetails) ? err.errorDetails : []);
    const retryInfo = details.find((d) => d?.['@type']?.includes('RetryInfo') || d?.retryDelay);

    if (retryInfo?.retryDelay) {
      const match = String(retryInfo.retryDelay).match(/^(\d+)/);
      if (match) {
        retryAfterSeconds = parseInt(match[1], 10);
      }
    }

    // Also look for "retry after X" or "retry in X" in text
    if (!retryAfterSeconds) {
      const textMatch = rawMessage.match(/retry in\s+([0-9hmsh.\s]+)/i) || rawMessage.match(/retry after\s+approximately\s+(\d+)\s+hours/i);
      if (textMatch) {
        retryAfterFriendly = textMatch[1].trim();
      }
    }

    if (retryAfterSeconds && !retryAfterFriendly) {
      if (retryAfterSeconds >= 3600) {
        retryAfterFriendly = `approximately ${Math.ceil(retryAfterSeconds / 3600)} hours`;
      } else if (retryAfterSeconds >= 60) {
        retryAfterFriendly = `approximately ${Math.ceil(retryAfterSeconds / 60)} minutes`;
      } else {
        retryAfterFriendly = `approximately ${retryAfterSeconds} seconds`;
      }
    }

    return new GeminiApiError({
      message: 'Gemini free-tier quota exceeded.',
      statusCode: 429,
      errorType: 'QUOTA_EXHAUSTED',
      retryAfterSeconds,
      retryAfterFriendly: retryAfterFriendly || 'approximately 6 hours',
    });
  }

  // 2. Auth / Invalid API Key detection (401, 403, API_KEY_INVALID)
  const isAuth =
    status === 401 ||
    status === 403 ||
    status === 'UNAUTHENTICATED' ||
    status === 'PERMISSION_DENIED' ||
    combinedText.includes('api_key_invalid') ||
    combinedText.includes('invalid api key') ||
    combinedText.includes('unauthenticated');

  if (isAuth) {
    return new GeminiApiError({
      message: 'Invalid or unauthorized Gemini API key.',
      statusCode: 401,
      errorType: 'INVALID_API_KEY',
    });
  }

  // 3. Model Not Found / Retired (404, NOT_FOUND)
  const isNotFound =
    status === 404 ||
    status === 'NOT_FOUND' ||
    combinedText.includes('not found') ||
    combinedText.includes('is no longer available') ||
    combinedText.includes('models/');

  if (isNotFound) {
    return new GeminiApiError({
      message: 'Requested Gemini model not found or unavailable.',
      statusCode: 404,
      errorType: 'MODEL_NOT_FOUND',
    });
  }

  // 4. Default / Service Unavailable
  const cleanMessage = String(innerError?.message || rawMessage || 'Gemini AI service unavailable.')
    .replace(/AQ\.[0-9A-Za-z-_]+/g, '[REDACTED]')
    .replace(/AIza[0-9A-Za-z-_]{35}/g, '[REDACTED]');

  return new GeminiApiError({
    message: cleanMessage,
    statusCode: typeof status === 'number' && status >= 400 && status < 600 ? status : 503,
    errorType: 'SERVICE_UNAVAILABLE',
  });
}

export class GeminiService {
  constructor() {
    // Modern supported model with active quota and ordered failover chain
    this.defaultModel = 'gemini-3.5-flash-lite';
    this.fallbackModels = [
      'gemini-3.5-flash-lite',
      'gemini-3.1-flash-lite',
      'gemini-flash-lite-latest',
      'gemini-flash-latest',
      'gemini-3.5-flash',
    ];
    this.quotaExhaustedUntil = null;
    this.quotaRetryFriendly = null;
  }

  /**
   * Reset in-memory quota lockout cache (for testing or configuration changes)
   */
  resetQuotaLock() {
    this.quotaExhaustedUntil = null;
    this.quotaRetryFriendly = null;
  }

  /**
   * Check if circuit breaker is currently active for quota exhaustion
   */
  checkQuotaCircuitBreaker() {
    if (this.quotaExhaustedUntil && Date.now() < this.quotaExhaustedUntil) {
      const remainingSeconds = Math.max(1, Math.ceil((this.quotaExhaustedUntil - Date.now()) / 1000));
      throw new GeminiApiError({
        message: 'Gemini free-tier quota is currently exhausted. Requests paused to respect rate limits.',
        statusCode: 429,
        errorType: 'QUOTA_EXHAUSTED',
        retryAfterSeconds: remainingSeconds,
        retryAfterFriendly: this.quotaRetryFriendly || 'approximately 6 hours',
      });
    }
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
   * Dynamically fetch configured model name (normalized)
   * @returns {string}
   */
  getModelName() {
    const raw = process.env.GEMINI_MODEL;
    if (raw && typeof raw === 'string') {
      const trimmed = raw.trim();
      if (trimmed) {
        return trimmed.replace(/^models\//, '').replace(/\s+/g, '-').toLowerCase();
      }
    }
    return this.defaultModel;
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
      throw new GeminiApiError({
        message: 'Gemini API key is not configured in server/.env. Please provide a valid GEMINI_API_KEY.',
        statusCode: 503,
        errorType: 'INVALID_API_KEY',
      });
    }
    return new GoogleGenAI({ apiKey });
  }

  /**
   * Robust model call with quota awareness and multi-model failover
   * @private
   */
  async _generateContentWithFallback(ai, requestConfig) {
    this.checkQuotaCircuitBreaker();
    const requestedModel = this.getModelName();
    const candidates = Array.from(
      new Set([requestedModel, this.defaultModel, ...this.fallbackModels].filter(Boolean))
    );

    let lastParsedError = null;
    let allQuotaExhausted = true;

    for (const model of candidates) {
      try {
        const response = await ai.models.generateContent({
          ...requestConfig,
          model,
        });
        response._modelUsed = model;
        return response;
      } catch (err) {
        const parsedErr = parseGeminiError(err);
        lastParsedError = parsedErr;

        if (parsedErr.errorType === 'INVALID_API_KEY') {
          throw parsedErr;
        }

        if (parsedErr.errorType !== 'QUOTA_EXHAUSTED') {
          allQuotaExhausted = false;
        }

        console.warn(
          `⚠️  Gemini model "${model}" failed (${parsedErr.statusCode} ${parsedErr.errorType}). Trying next fallback if available...`
        );
      }
    }

    // Brief single retry on primary/default model when transient 503 occurred across models
    if (lastParsedError?.statusCode === 503 && !requestConfig._isRetry) {
      await new Promise((resolve) => setTimeout(resolve, 750));
      try {
        const retryResponse = await ai.models.generateContent({
          ...requestConfig,
          model: requestedModel,
        });
        retryResponse._modelUsed = requestedModel;
        return retryResponse;
      } catch (retryErr) {
        lastParsedError = parseGeminiError(retryErr);
        if (lastParsedError.errorType !== 'QUOTA_EXHAUSTED') {
          allQuotaExhausted = false;
        }
      }
    }

    if (allQuotaExhausted && lastParsedError?.errorType === 'QUOTA_EXHAUSTED') {
      const lockoutMs = (lastParsedError.retryAfterSeconds || 300) * 1000;
      this.quotaExhaustedUntil = Date.now() + Math.min(lockoutMs, 24 * 3600 * 1000);
      this.quotaRetryFriendly = lastParsedError.retryAfterFriendly;
      console.warn(
        `⚠️  All Gemini models hit quota limit (429 RESOURCE_EXHAUSTED). Retry: ${lastParsedError.retryAfterFriendly}`
      );
    }

    throw lastParsedError;
  }

  /**
   * Extract structured clinical readings and generate an educational explanation
   * from a raw file buffer (PDF, JPEG, PNG).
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
5. EXPLAIN PHYSIOLOGY: Explain what each marker measures in the body and compare the result against the provided reference range.
6. MANDATORY DISCLAIMER: Remind the user to discuss these findings with their licensed physician.

You MUST respond strictly with a valid JSON object matching this schema:
{
  "summary": "A 2-4 sentence plain-language overview of the test panel and what was evaluated.",
  "findings": ["Array of notable observations described purely educationally without diagnostic claims."],
  "values": [
    {
      "label": "Name of test/marker",
      "value": "Measured reading",
      "unit": "Unit of measurement if specified",
      "referenceRange": "Standard reference range if printed"
    }
  ],
  "unreadableOrMissing": ["Descriptions of any illegible numbers or missing ranges."],
  "educationalExplanation": "A comprehensive patient-friendly explanation of the report."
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
      let parsed = {};
      try {
        parsed = JSON.parse(rawText);
      } catch {
        // Strip markdown code fences or leading/trailing commentary if model wrapped JSON
        const stripped = rawText
          .replace(/^```(?:json)?\s*/i, '')
          .replace(/\s*```$/i, '')
          .trim();
        try {
          parsed = JSON.parse(stripped);
        } catch {
          const firstBrace = stripped.indexOf('{');
          const lastBrace = stripped.lastIndexOf('}');
          if (firstBrace !== -1 && lastBrace > firstBrace) {
            try {
              parsed = JSON.parse(stripped.slice(firstBrace, lastBrace + 1));
            } catch {
              parsed = {};
            }
          }
        }
      }

      let values = Array.isArray(parsed.values)
        ? parsed.values.map((v) => ({
            label: String(v.label || 'Unknown Test').slice(0, 120),
            value: String(v.value || 'N/A').slice(0, 200),
            unit: String(v.unit || '').slice(0, 50),
            referenceRange: String(v.referenceRange || '').slice(0, 100),
          }))
        : [];

      // Safe fallback if document contains text or scan without structured table values
      if (values.length === 0) {
        values = [
          {
            label: 'Extracted Content',
            value: parsed.summary || 'Document scanned for health markers',
            unit: '',
            referenceRange: 'Not specified',
          },
        ];
      }

      return {
        summary: parsed.summary || 'Lab report document processed.',
        findings: Array.isArray(parsed.findings) ? parsed.findings : [],
        values,
        unreadableOrMissing: Array.isArray(parsed.unreadableOrMissing) ? parsed.unreadableOrMissing : [],
        educationalExplanation: parsed.educationalExplanation || parsed.summary || 'Educational explanation generated.',
        modelUsed: response._modelUsed || this.getModelName(),
      };
    } catch (error) {
      const parsedErr = parseGeminiError(error);
      console.error('❌  Gemini document extraction error:', parsedErr.message);
      throw parsedErr;
    }
  }

  /**
   * Generate an educational explanation for an existing report with extracted values
   */
  async generateReportExplanation(report) {
    const ai = this.ensureClient();

    const systemInstruction = `You are MediGuide AI, an educational health literacy assistant.
Explain the provided laboratory report measurements in plain, accessible, and reassuring language.

SAFETY RULES:
- Never diagnose any disease or clinical condition.
- Never suggest medications or treatments.
- Explain what each marker does in normal physiology.
- Clearly note if any value appears outside typical reference intervals in general educational terms.
- Always include an educational disclaimer that only a licensed medical doctor can interpret results in clinical context.
- Keep sentences conversational and speech-friendly: avoid excessive markdown symbols like asterisks (** or *), hashes (###), and bullet points so the audio assistant can read it aloud smoothly.`;

    const reportData = {
      filename: report.originalFilename,
      summary: report.extractedData?.summary,
      findings: report.extractedData?.findings,
      values: (report.extractedData?.values || []).slice(0, 25),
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
      const parsedErr = parseGeminiError(error);
      console.error('❌  Gemini explanation error:', parsedErr.message);
      throw parsedErr;
    }
  }

  /**
   * Generate a report-grounded conversational response to a user question
   */
  async chatWithReportContext({ report, conversationHistory = [], userQuestion }) {
    if (!userQuestion || typeof userQuestion !== 'string' || !userQuestion.trim()) {
      throw new GeminiApiError({
        message: 'User question cannot be empty.',
        statusCode: 400,
        errorType: 'VALIDATION_ERROR',
      });
    }

    const trimmedQuestion = userQuestion.trim();
    if (trimmedQuestion.length > 4000) {
      throw new GeminiApiError({
        message: 'Question exceeds maximum allowed length.',
        statusCode: 400,
        errorType: 'VALIDATION_ERROR',
      });
    }

    const ai = this.ensureClient();

    // Optimize tokens: concise verified lab values (max 30)
    const limitedValues = (report.extractedData?.values || [])
      .slice(0, 30)
      .map((v) => `- ${String(v.label || '').slice(0, 80)}: ${String(v.value || '').slice(0, 50)} ${String(v.unit || '').slice(0, 20)} (Range: ${String(v.referenceRange || 'Not specified').slice(0, 40)})`)
      .join('\n');

    const reportContext = `
=== REPORT CONTEXT ===
Document: ${String(report.originalFilename || 'report').slice(0, 100)}
Summary: ${String(report.extractedData?.summary || 'Not available').slice(0, 300)}
Observed Findings: ${(report.extractedData?.findings || []).slice(0, 5).join('; ') || 'None listed'}
Lab Values:
${limitedValues || 'No numerical readings extracted'}
======================`;

    const systemInstruction = `You are MediGuide AI, an educational health literacy assistant answering questions about a user's medical report.

SAFETY AND COMPLIANCE RULES:
1. STRICTLY EDUCATIONAL: You are answering questions to help the user understand biological terminology, lab units, and general health literacy.
2. NO CLINICAL DIAGNOSES: Never say "You have X disease", "Your result means you are sick", or make diagnostic assertions.
3. NO TREATMENT OR MEDICATION ADVICE: Never advise starting, stopping, or altering medications or treatments.
4. GROUNDED IN REPORT: Only refer to the tests and values present in the REPORT CONTEXT. If the user asks about tests or symptoms not in this report, state clearly that this report does not contain that information.
5. MISSING/UNREADABLE DATA: If a user asks about an unreadable or unlisted value, clearly state that it is not available in the report.
6. EMPOWERMENT & PHYSICIAN CONSULTATION: Encourage the user to bring informed questions to their healthcare provider.
7. MULTILINGUAL & STRICT LANGUAGE MATCHING:
   - Always reply in the EXACT SAME LANGUAGE and DIALECT that the user asks their question in.
   - If the user asks in Hindi (Devanagari: e.g. "क्या मेरी रिपोर्ट सामान्य है?"), reply in pure, reassuring Hindi.
   - If the user asks in Hinglish (Hindi written in English/Latin letters: e.g. "kya meri report theek hai?", "sugar level kitna hai?"), reply in natural, friendly Hinglish.
   - If the user asks in Gujarati, Spanish, Bengali, Marathi, Tamil, Telugu, etc., reply in that respective language.
   - NEVER default or switch back to English when the user communicates in another language.
8. SPEECH-FRIENDLY & CLEAN TEXT (NO AWKWARD SYMBOLS):
   - Your response is directly read aloud by an automated text-to-speech audio assistant.
   - DO NOT use markdown formatting symbols such as hash headings (#, ##, ###), bullet asterisks (*), bold asterisks (**), underscores, or table markers.
   - Write in clear, flowing, spoken-friendly sentences with natural periods and commas so it sounds natural when spoken aloud.`;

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

    // Efficient sliding window: last 6 messages (3 conversation turns), capped length
    const recentHistory = (Array.isArray(conversationHistory) ? conversationHistory : []).slice(-6);
    for (const msg of recentHistory) {
      if (msg && typeof msg.content === 'string' && msg.content.trim()) {
        contents.push({
          role: msg.role === 'assistant' ? 'model' : 'user',
          parts: [{ text: msg.content.slice(0, 600) }],
        });
      }
    }

    // Append current user question
    contents.push({
      role: 'user',
      parts: [{ text: trimmedQuestion }],
    });

    try {
      const response = await this._generateContentWithFallback(ai, {
        contents,
        config: {
          systemInstruction,
          temperature: 0.3,
        },
      });

      return (
        response.text?.trim() ||
        'I could not generate an answer at this time. Please try rephrasing your question.'
      );
    } catch (error) {
      const parsedErr = parseGeminiError(error);
      console.error('❌  Gemini report chat error:', parsedErr.message);
      throw parsedErr;
    }
  }
}

export const geminiService = new GeminiService();
export default geminiService;
