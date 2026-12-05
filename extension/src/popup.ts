/// <reference types="chrome" />
import firebaseConfig from '../../firebase-applet-config.json';

interface ExtensionConfig {
  serverUrl: string;
  idToken: string;
}

interface ExtensionAnalyzeReport {
  title: string;
  company: string;
  riskLevel: 'low' | 'medium' | 'high' | 'unverified';
  summary: string;
  findings: { title: string; severity: string }[];
  recommendedActions: string[];
  extractedDetails: {
    compensation?: string;
    deadline?: string;
  };
}

let currentUrl = '';
let currentTitle = '';
let lastReport: ExtensionAnalyzeReport | null = null;

function el<T extends HTMLElement>(id: string): T {
  const node = document.getElementById(id);
  if (!node) throw new Error(`Missing element: ${id}`);
  return node as T;
}

function showError(msg: string, showRefreshToken = false) {
  const box = el<HTMLDivElement>('errorBox');
  box.textContent = msg;
  box.classList.remove('hidden');
  const refreshBtn = el<HTMLButtonElement>('refreshTokenBtn');
  if (showRefreshToken) {
    refreshBtn.classList.remove('hidden');
  } else {
    refreshBtn.classList.add('hidden');
  }
}

function clearError() {
  const box = el<HTMLDivElement>('errorBox');
  box.textContent = '';
  box.classList.add('hidden');
  el<HTMLButtonElement>('refreshTokenBtn').classList.add('hidden');
}

async function getConfig(): Promise<ExtensionConfig> {
  const stored = await chrome.storage.local.get(['serverUrl', 'idToken']);
  return {
    serverUrl: typeof stored.serverUrl === 'string' ? stored.serverUrl : '',
    idToken: typeof stored.idToken === 'string' ? stored.idToken : '',
  };
}

async function init() {
  const cfg = await getConfig();
  el<HTMLInputElement>('serverUrlInput').value = cfg.serverUrl;
  el<HTMLTextAreaElement>('tokenInput').value = cfg.idToken;
  if (!cfg.serverUrl || !cfg.idToken) {
    el<HTMLElement>('settingsPanel').classList.remove('hidden');
  }
}

el<HTMLButtonElement>('toggleSettingsBtn').addEventListener('click', () => {
  el<HTMLElement>('settingsPanel').classList.toggle('hidden');
});

el<HTMLButtonElement>('cancelSettingsBtn').addEventListener('click', () => {
  el<HTMLElement>('settingsPanel').classList.add('hidden');
});

el<HTMLButtonElement>('refreshTokenBtn').addEventListener('click', async () => {
  const cfg = await getConfig();
  const baseUrl =
    cfg.serverUrl ||
    el<HTMLInputElement>('serverUrlInput').value.trim().replace(/\/+$/, '');
  if (!baseUrl || !/^https?:\/\//i.test(baseUrl)) {
    el<HTMLElement>('settingsPanel').classList.remove('hidden');
    return;
  }
  await chrome.tabs.create({ url: `${baseUrl}/?section=settings` });
});

el<HTMLButtonElement>('saveConfigBtn').addEventListener('click', async () => {
  const rawServerUrl = el<HTMLInputElement>('serverUrlInput').value.trim();
  const idToken = el<HTMLTextAreaElement>('tokenInput').value.trim();

  let serverUrl = '';
  try {
    const parsed = new URL(rawServerUrl);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      serverUrl = parsed.origin;
    }
  } catch {
    serverUrl = '';
  }

  if (!serverUrl) {
    el<HTMLDivElement>('settingsStatus').textContent =
      'Please enter a valid http:// or https:// Jevild server URL.';
    return;
  }

  el<HTMLInputElement>('serverUrlInput').value = serverUrl;
  await chrome.storage.local.set({ serverUrl, idToken });
  el<HTMLDivElement>('settingsStatus').textContent = 'Connection saved.';
  clearError();
  setTimeout(() => {
    el<HTMLElement>('settingsPanel').classList.add('hidden');
  }, 500);
});

// Explicit user-triggered page extraction on activeTab only
el<HTMLButtonElement>('extractBtn').addEventListener('click', async () => {
  clearError();
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (!tab?.id || !tab.url || !/^https?:\/\//i.test(tab.url)) {
      showError(
        'Cannot inspect browser internal or extension tabs. Navigate to an active https:// job listing page first.',
      );
      return;
    }

    currentUrl = tab.url;
    currentTitle = tab.title || 'Webpage Listing';
    el<HTMLDivElement>('pageUrl').textContent = currentUrl;

    const results = await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      func: () => {
        const title = document.title || '';
        const text = (document.body?.innerText || '')
          .replace(/\s+\n/g, '\n')
          .replace(/\n{3,}/g, '\n\n')
          .trim()
          .slice(0, 12000);
        return { title, text };
      },
    });

    const extracted = results[0]?.result;
    if (!extracted || extracted.text.length < 20) {
      showError(
        'Could not extract enough visible text from this page. Try scrolling down or copy-pasting the listing into the Jevild Safety Centre.',
      );
      return;
    }

    el<HTMLTextAreaElement>('previewText').value =
      `Page Title: ${extracted.title}\n\n${extracted.text}`;
    el<HTMLElement>('previewCard').classList.remove('hidden');
  } catch (err) {
    showError(
      err instanceof Error
        ? err.message
        : 'Unable to extract content from this tab.',
    );
  }
});

// User-initiated analysis via secure Jevild backend
el<HTMLButtonElement>('analyzeBtn').addEventListener('click', async () => {
  clearError();
  const cfg = await getConfig();
  if (!cfg.serverUrl || !cfg.idToken) {
    el<HTMLElement>('settingsPanel').classList.remove('hidden');
    showError('Please connect your Jevild Server URL and Session Token in Settings first.');
    return;
  }

  let baseOrigin = cfg.serverUrl;
  try {
    baseOrigin = new URL(cfg.serverUrl).origin;
  } catch {
    showError('Configured Server URL is invalid. Please update it in Settings.');
    return;
  }

  const content = el<HTMLTextAreaElement>('previewText').value.trim();
  if (content.length < 15) {
    showError('Please extract or enter at least 15 characters to analyse.');
    return;
  }

  const analyzeBtn = el<HTMLButtonElement>('analyzeBtn');
  analyzeBtn.disabled = true;
  analyzeBtn.textContent = 'Analysing...';

  try {
    const response = await fetch(`${baseOrigin}/api/analyze`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${cfg.idToken}`,
      },
      body: JSON.stringify({
        inputType: 'extension',
        content,
        sourceUrl: currentUrl,
      }),
    });

    const rawText = await response.text();
    let data: { error?: string; report?: ExtensionAnalyzeReport } | null = null;
    try {
      data = JSON.parse(rawText) as { error?: string; report?: ExtensionAnalyzeReport };
    } catch {
      const isHtml = rawText.trimStart().startsWith('<');
      throw new Error(
        isHtml
          ? 'The Server URL returned an HTML page instead of the Jevild API. Ensure Server URL is set to your root Jevild backend URL (e.g. https://jevild.vercel.app).'
          : `Unexpected server response (HTTP ${response.status}).`,
      );
    }

    if (response.status === 401) {
      el<HTMLElement>('settingsPanel').classList.remove('hidden');
      showError(
        'Your Jevild session token expired (Firebase tokens expire every hour). Click below to copy a fresh token from Jevild Settings.',
        true,
      );
      return;
    }
    if (!response.ok || !data?.report) {
      throw new Error(data?.error || 'Analysis failed.');
    }

    const report: ExtensionAnalyzeReport = data.report;
    lastReport = report;
    renderResult(report);
  } catch (err) {
    showError(
      err instanceof Error
        ? err.message
        : 'Unable to reach Jevild analysis server.',
    );
  } finally {
    analyzeBtn.disabled = false;
    analyzeBtn.textContent = 'Analyse with Jevild';
  }
});

function renderResult(report: ExtensionAnalyzeReport) {
  const banner = el<HTMLDivElement>('riskBanner');
  banner.className = `risk-banner risk-${report.riskLevel}`;

  const labels: Record<ExtensionAnalyzeReport['riskLevel'], string> = {
    low: 'Low Risk — No major fraud indicators found',
    medium: 'Medium Risk — Needs investigation',
    high: 'High Risk — Significant warning signs detected',
    unverified: 'Unverified — Insufficient evidence',
  };

  el<HTMLDivElement>('riskTitle').textContent = labels[report.riskLevel];
  el<HTMLDivElement>('riskSummary').textContent = report.summary;
  el<HTMLSpanElement>('detailCompany').textContent = report.company;
  el<HTMLSpanElement>('detailRisk').textContent = report.riskLevel.toUpperCase();

  const list = el<HTMLUListElement>('findingsList');
  list.innerHTML = '';
  if (report.findings.length === 0) {
    const li = document.createElement('li');
    li.textContent = 'No specific fraud indicators flagged in visible text.';
    list.appendChild(li);
  } else {
    report.findings.slice(0, 4).forEach((f) => {
      const li = document.createElement('li');
      li.textContent = f.title;
      list.appendChild(li);
    });
  }

  el<HTMLParagraphElement>('nextAction').textContent =
    report.recommendedActions[0] ||
    'Verify this role directly on the organisation’s official careers website.';
  el<HTMLElement>('resultCard').classList.remove('hidden');
}

el<HTMLButtonElement>('openWebBtn').addEventListener('click', async () => {
  const cfg = await getConfig();
  if (!cfg.serverUrl) return;
  const params = new URLSearchParams({
    section: 'safety-centre',
    url: currentUrl,
    title: lastReport?.title || currentTitle,
    summary: el<HTMLTextAreaElement>('previewText').value.slice(0, 1500),
  });
  await chrome.tabs.create({ url: `${cfg.serverUrl}/?${params.toString()}` });
});

// Save opportunity directly to Firestore using user's Firebase ID token (enforced by firestore.rules)
el<HTMLButtonElement>('saveOppBtn').addEventListener('click', async () => {
  const cfg = await getConfig();
  if (!cfg.idToken || !lastReport) return;

  const statusEl = el<HTMLDivElement>('saveStatus');
  statusEl.textContent = 'Saving to Jevild...';

  try {
    // Decode UID from JWT payload without verifying signature (Firestore REST verifies it server-side)
    const jwtParts = cfg.idToken.split('.');
    if (jwtParts.length < 2) {
      throw new Error('Invalid session token format.');
    }
    const payloadJson = JSON.parse(atob(jwtParts[1].replace(/-/g, '+').replace(/_/g, '/')));
    const uid = payloadJson.user_id || payloadJson.sub;
    const nowIso = new Date().toISOString();
    const oppId = `opp_ext_${Date.now()}`;

    const endpoint = `https://firestore.googleapis.com/v1/projects/${firebaseConfig.projectId}/databases/${firebaseConfig.firestoreDatabaseId}/documents/opportunities?documentId=${oppId}`;
    const body = {
      fields: {
        userId: { stringValue: uid },
        title: { stringValue: lastReport.title.slice(0, 180) },
        company: { stringValue: lastReport.company.slice(0, 160) },
        roleType: {
          stringValue: lastReport.title.toLowerCase().includes('intern')
            ? 'internship'
            : 'full_time',
        },
        description: { stringValue: lastReport.summary.slice(0, 5000) },
        sourceUrl: { stringValue: currentUrl.slice(0, 1000) },
        location: { stringValue: '' },
        workMode: { stringValue: 'unspecified' },
        stipendOrSalary: {
          stringValue: (lastReport.extractedDetails.compensation || '').slice(0, 120),
        },
        deadline: { stringValue: '' },
        riskLevel: { stringValue: lastReport.riskLevel },
        scanId: { stringValue: '' },
        source: { stringValue: 'extension' },
        createdAt: { timestampValue: nowIso },
        updatedAt: { timestampValue: nowIso },
      },
    };

    const res = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${cfg.idToken}`,
      },
      body: JSON.stringify(body),
    });

    if (res.status === 401) {
      statusEl.textContent = 'Session token expired. Refresh it in Jevild Settings to save.';
      return;
    }
    if (!res.ok) {
      throw new Error('Could not save directly (permission or validation error).');
    }
    statusEl.textContent = 'Saved to your Jevild Saved Opportunities.';
  } catch (err) {
    statusEl.textContent =
      err instanceof Error ? err.message : 'Save failed. Open in Web App to save.';
  }
});

void init();
