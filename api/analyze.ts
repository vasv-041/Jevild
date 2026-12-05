import type { IncomingMessage, ServerResponse } from 'node:http';
import { z } from 'zod';
import { verifyFirebaseIdToken } from '../server/firebaseTokenVerifier.ts';
import { runFraudIntelligencePipeline } from '../server/geminiPipeline.ts';
import { fetchUrlContentForAnalysis } from '../server/verificationService.ts';

const AnalyzeRequestSchema = z
  .object({
    inputType: z.enum(['text', 'url', 'extension']),
    content: z.string().max(15000).optional().default(''),
    sourceUrl: z.string().max(1000).optional().default(''),
  })
  .superRefine((val, ctx) => {
    if (val.inputType === 'url' && !val.sourceUrl.trim()) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'A valid http:// or https:// URL is required when inputType is "url".',
      });
    }
    if (val.inputType !== 'url' && val.content.trim().length < 15) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Please provide at least 15 characters of recruitment content to analyse.',
      });
    }
  });

function sendJson(res: ServerResponse, statusCode: number, body: unknown) {
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json');
  res.end(JSON.stringify(body));
}

async function readJsonBody(req: IncomingMessage & { body?: unknown }): Promise<unknown> {
  if (req.body !== undefined && req.body !== null) {
    if (typeof req.body === 'string') {
      return JSON.parse(req.body);
    }
    return req.body;
  }

  const chunks: Buffer[] = [];
  let totalSize = 0;
  for await (const chunk of req) {
    const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
    totalSize += buf.length;
    if (totalSize > 65536) {
      throw new Error('PAYLOAD_TOO_LARGE');
    }
    chunks.push(buf);
  }
  const raw = Buffer.concat(chunks).toString('utf8').trim();
  return raw ? JSON.parse(raw) : {};
}

function isAllowedCorsOrigin(origin: string, host?: string): boolean {
  if (origin.startsWith('chrome-extension://')) return true;
  if (host && origin === `https://${host}`) return true;
  if (process.env.APP_URL && origin === process.env.APP_URL) return true;
  if (/^https:\/\/ais-[a-z0-9-]+\.[a-z0-9-]+\.run\.app$/i.test(origin)) return true;
  if (origin === 'https://jevild.vercel.app') return true;
  return false;
}

export default async function handler(
  req: IncomingMessage & { body?: unknown },
  res: ServerResponse,
) {
  try {
    const origin = req.headers.origin;
    const host = req.headers.host;
    if (origin && isAllowedCorsOrigin(origin, host)) {
      res.setHeader('Access-Control-Allow-Origin', origin);
      res.setHeader('Vary', 'Origin');
      res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
      res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
    }

    if (req.method === 'OPTIONS') {
      res.statusCode = 204;
      res.end();
      return;
    }

    if (req.method !== 'POST') {
      sendJson(res, 405, { error: 'Method not allowed.' });
      return;
    }

    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      sendJson(res, 401, {
        error: 'Authentication required. Please sign in with your Jevild account.',
      });
      return;
    }

    const token = authHeader.slice('Bearer '.length).trim();
    if (!token || token.length > 8192) {
      sendJson(res, 401, { error: 'Invalid authentication token format.' });
      return;
    }

    try {
      const verified = await verifyFirebaseIdToken(token);
      if (!verified.emailVerified) {
        sendJson(res, 403, {
          error: 'Verified email is required before running security analyses.',
        });
        return;
      }
    } catch {
      sendJson(res, 401, {
        error: 'Your session token is invalid or expired. Please sign in again.',
      });
      return;
    }

    let rawBody: unknown;
    try {
      rawBody = await readJsonBody(req);
    } catch (err) {
      if (err instanceof Error && err.message === 'PAYLOAD_TOO_LARGE') {
        sendJson(res, 413, { error: 'Request payload exceeds 64KB limit.' });
        return;
      }
      sendJson(res, 400, { error: 'Malformed JSON request body.' });
      return;
    }

    const parsed = AnalyzeRequestSchema.safeParse(rawBody);
    if (!parsed.success) {
      sendJson(res, 400, {
        error: parsed.error.issues[0]?.message || 'Invalid submission payload.',
      });
      return;
    }

    const { inputType } = parsed.data;
    let submittedContent = parsed.data.content.trim();
    let sourceUrl = parsed.data.sourceUrl.trim();

    if (inputType === 'url') {
      try {
        const fetched = await fetchUrlContentForAnalysis(sourceUrl);
        sourceUrl = fetched.normalizedUrl;
        submittedContent = fetched.extractedText;
      } catch (err) {
        sendJson(res, 422, {
          error:
            err instanceof Error
              ? err.message
              : 'Unable to fetch the submitted URL. Please paste the listing text manually.',
        });
        return;
      }
    }

    try {
      const report = await runFraudIntelligencePipeline({
        submittedContent,
        sourceUrl,
        inputType,
      });

      sendJson(res, 200, {
        report,
        submittedContent: submittedContent.slice(0, 15000),
        sourceUrl: sourceUrl.slice(0, 1000),
        inputType,
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      console.error('Vercel analysis pipeline failure:', message);

      if (message === 'GEMINI_API_KEY_MISSING') {
        sendJson(res, 503, {
          error:
            'GEMINI_API_KEY is not configured in Vercel Environment Variables. Add GEMINI_API_KEY in Vercel Project Settings and redeploy.',
        });
        return;
      }

      if (message.startsWith('AI_GATEWAY_VERIFICATION_REQUIRED')) {
        sendJson(res, 402, {
          error: message.replace('AI_GATEWAY_VERIFICATION_REQUIRED: ', ''),
        });
        return;
      }

      if (message.includes('429') || message.includes('RESOURCE_EXHAUSTED')) {
        sendJson(res, 429, {
          error: 'AI analysis quota is temporarily exhausted. Please try again shortly.',
        });
        return;
      }

      sendJson(res, 502, {
        error: 'Unable to complete AI fraud analysis right now. Please try again.',
      });
    }
  } catch (unexpectedErr) {
    console.error('Unhandled /api/analyze error:', unexpectedErr);
    if (!res.writableEnded) {
      sendJson(res, 500, {
        error: 'Internal server error while processing analysis request.',
      });
    }
  }
}
