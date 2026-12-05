import dotenv from 'dotenv';
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { z } from 'zod';
import { requireFirebaseAuth, type AuthenticatedRequest } from './server/authMiddleware.ts';
import { runFraudIntelligencePipeline } from './server/geminiPipeline.ts';
import { fetchUrlContentForAnalysis } from './server/verificationService.ts';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT || 3000);

// In-memory rate limiter per authenticated UID (25 scans per 15 minutes)
const rateLimitMap = new Map<string, { count: number; resetAt: number }>();
const RATE_WINDOW_MS = 15 * 60 * 1000;
const RATE_MAX_REQUESTS = 25;

function checkRateLimit(uid: string): boolean {
  const now = Date.now();
  const entry = rateLimitMap.get(uid);
  if (!entry || entry.resetAt <= now) {
    rateLimitMap.set(uid, { count: 1, resetAt: now + RATE_WINDOW_MS });
    return true;
  }
  if (entry.count >= RATE_MAX_REQUESTS) {
    return false;
  }
  entry.count += 1;
  return true;
}

// Strict CORS: allow same-origin and Chrome Extension origins only (no wildcard * on auth endpoints)
app.use((req, res, next) => {
  const origin = req.headers.origin;
  if (origin && (origin.startsWith('chrome-extension://') || origin === process.env.APP_URL)) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  }
  if (req.method === 'OPTIONS') {
    res.status(204).end();
    return;
  }
  next();
});

app.use(express.json({ limit: '64kb' }));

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

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', service: 'jevild-api' });
});

app.post('/api/analyze', requireFirebaseAuth, async (req: AuthenticatedRequest, res) => {
  const uid = req.authUser?.uid;
  if (!uid) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }

  if (!checkRateLimit(uid)) {
    res.status(429).json({
      error: 'Analysis rate limit reached. Please wait a few minutes before running another scan.',
    });
    return;
  }

  const parsed = AnalyzeRequestSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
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
      res.status(422).json({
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

    res.json({
      report,
      submittedContent: submittedContent.slice(0, 15000),
      sourceUrl: sourceUrl.slice(0, 1000),
      inputType,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    console.error('Analysis pipeline failure:', message);

    if (message === 'GEMINI_API_KEY_MISSING') {
      res.status(503).json({
        error: 'Gemini analysis service is not configured. Please check GEMINI_API_KEY in Secrets.',
      });
      return;
    }

    if (message.startsWith('AI_GATEWAY_VERIFICATION_REQUIRED')) {
      res.status(402).json({
        error: message.replace('AI_GATEWAY_VERIFICATION_REQUIRED: ', ''),
      });
      return;
    }

    if (message.includes('429') || message.includes('RESOURCE_EXHAUSTED')) {
      res.status(429).json({
        error: 'AI analysis quota is temporarily exhausted. Please try again shortly.',
      });
      return;
    }

    if (message.includes('AI_INVALID_JSON') || message.includes('AI_SCHEMA_VALIDATION_FAILED')) {
      res.status(502).json({
        error: 'Analysis engine returned an incomplete structure. Please retry the scan.',
      });
      return;
    }

    res.status(502).json({
      error: 'Unable to complete AI fraud analysis right now. Please try again.',
    });
  }
});

app.use('/api', (_req, res) => {
  res.status(404).json({ error: 'API endpoint not found.' });
});

app.use(
  (
    err: unknown,
    req: express.Request,
    res: express.Response,
    next: express.NextFunction,
  ) => {
    if (req.path.startsWith('/api')) {
      const status =
        typeof (err as { status?: number })?.status === 'number'
          ? (err as { status: number }).status
          : 400;
      const msg =
        err instanceof Error ? err.message : 'Invalid API request.';
      res.status(status).json({ error: msg });
      return;
    }
    next(err);
  },
);

async function startServer() {
  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Jevild server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
