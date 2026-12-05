# Jevild — Recruitment Fraud Prevention & Opportunity Intelligence

Jevild helps students and job seekers evaluate recruitment offers before sharing sensitive documents, clicking suspicious links, or paying upfront registration or training fees.

## Architecture

- **Web Application (`src/`)**: React 19 + TypeScript + Tailwind CSS v4 with 9 sections (Dashboard, Discover, Safety Centre, Saved Opportunities, Application Tracker, Calendar & Deadlines, Analytics, Profile, Settings).
- **Backend Intelligence (`server.ts`, `api/analyze.ts`, `server/`)**:
  - Verifies Firebase ID tokens server-side (`server/firebaseTokenVerifier.ts`).
  - Fetches submitted public URLs with SSRF protections and performs deterministic DNS, HTTPS, and MX email-domain checks (`server/verificationService.ts`).
  - Runs the 5-stage Gemini fraud intelligence pipeline (`server/geminiPipeline.ts`) using `@google/genai` (`gemini-4-hydrogen`) with strict Zod schema validation and prompt-injection isolation.
- **Database & Auth (`firebase-blueprint.json`, `firestore.rules`)**:
  - Firebase Authentication (Google Sign-In).
  - Cloud Firestore collections (`users`, `scans`, `opportunities`, `applications`, `notifications`) strictly isolated per verified UID.
- **Chrome Extension (`extension/`)**:
  - Manifest V3 with minimal permissions (`activeTab`, `scripting`, `storage`).
  - Requires explicit user activation—never performs passive background browsing surveillance or private inbox scraping.

## Local Development

```bash
npm install
npm run dev
```

Build the Chrome Extension unpacked bundle into `extension/dist`:

```bash
npm run build:extension
```

Load `extension/dist` via `chrome://extensions` (Developer mode → Load unpacked) and connect it using the Server URL and Session Token from **Settings** in the Jevild web app.

## Deployment (Vercel)

- `vercel.json` configures the Vite SPA build (`dist/`) and `/api/*` Node serverless functions (`api/health.ts`, `api/analyze.ts`).
- Required Vercel environment variable:
  - `GEMINI_API_KEY` (Server-side only — never exposed to client or extension).
- Add your production domain to **Firebase Console → Authentication → Settings → Authorized domains** to enable Google Sign-In.

## Hackathon Demonstration Scenarios

Available as one-click test inputs in **Safety Centre**:
1. **Scenario A — Suspicious Internship**: Upfront ₹999 registration fee, guaranteed placement claims, urgency pressure, and webmail contact.
2. **Scenario B — Legitimate-Looking Opportunity**: Consistent role/company details with no payment request, explicitly highlighting verification boundaries without guaranteeing safety.
3. **Scenario C — Vague Recruitment Message**: Unknown recruiter and missing company details flagged as requiring verification before sharing personal info.
