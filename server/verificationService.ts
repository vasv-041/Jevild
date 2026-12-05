import dns from 'node:dns/promises';
import net from 'node:net';
import type { VerificationCheck } from '../src/types/jevild.ts';

const FREE_WEBMAIL_DOMAINS = new Set([
  'gmail.com',
  'googlemail.com',
  'yahoo.com',
  'yahoo.co.in',
  'ymail.com',
  'outlook.com',
  'hotmail.com',
  'live.com',
  'proton.me',
  'protonmail.com',
  'rediffmail.com',
  'icloud.com',
]);

function isPrivateOrReservedIp(ip: string): boolean {
  if (net.isIPv4(ip)) {
    const parts = ip.split('.').map(Number);
    if (parts.length !== 4 || parts.some((n) => Number.isNaN(n))) return true;
    const [a, b] = parts;
    if (a === 0) return true; // 0.0.0.0/8
    if (a === 10) return true; // 10.0.0.0/8
    if (a === 127) return true; // 127.0.0.0/8 loopback
    if (a === 169 && b === 254) return true; // 169.254.0.0/16 link-local / metadata
    if (a === 172 && b >= 16 && b <= 31) return true; // 172.16.0.0/12
    if (a === 192 && b === 168) return true; // 192.168.0.0/16
    if (a === 100 && b >= 64 && b <= 127) return true; // 100.64.0.0/10 CGNAT
    if (a >= 224) return true; // multicast / reserved
    return false;
  }

  if (net.isIPv6(ip)) {
    const lower = ip.toLowerCase();
    if (
      lower === '::1' ||
      lower === '::' ||
      lower.startsWith('fe80:') ||
      lower.startsWith('fc') ||
      lower.startsWith('fd') ||
      lower.startsWith('::ffff:127.') ||
      lower.startsWith('::ffff:10.') ||
      lower.startsWith('::ffff:169.254.') ||
      lower.startsWith('::ffff:192.168.')
    ) {
      return true;
    }
    return false;
  }

  return true;
}

export async function validateSafePublicUrl(rawUrl: string): Promise<URL> {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl.trim());
  } catch {
    throw new Error('The submitted URL is malformed.');
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new Error('Only http:// and https:// URLs are supported.');
  }

  const hostname = parsed.hostname.toLowerCase();
  if (
    !hostname ||
    hostname === 'localhost' ||
    hostname.endsWith('.localhost') ||
    hostname.endsWith('.local') ||
    hostname.endsWith('.internal')
  ) {
    throw new Error('Local or internal hostnames cannot be analysed.');
  }

  if (net.isIP(hostname) && isPrivateOrReservedIp(hostname)) {
    throw new Error('Private or reserved IP addresses cannot be accessed.');
  }

  const records = await dns.lookup(hostname, { all: true }).catch(() => []);
  if (records.length === 0) {
    throw new Error(`Domain "${hostname}" could not be resolved via public DNS.`);
  }

  for (const record of records) {
    if (isPrivateOrReservedIp(record.address)) {
      throw new Error('Target domain resolves to a restricted private network address.');
    }
  }

  return parsed;
}

function stripHtmlToVisibleText(html: string): { title: string; text: string } {
  const titleMatch = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  const title = titleMatch ? titleMatch[1].replace(/\s+/g, ' ').trim() : '';

  const cleaned = html
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<noscript[\s\S]*?<\/noscript>/gi, ' ')
    .replace(/<svg[\s\S]*?<\/svg>/gi, ' ')
    .replace(/<[^>]+>/g, '\n')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/[ \t]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();

  return {
    title,
    text: cleaned.slice(0, 12000),
  };
}

export async function fetchUrlContentForAnalysis(rawUrl: string): Promise<{
  normalizedUrl: string;
  extractedText: string;
}> {
  let currentUrl = await validateSafePublicUrl(rawUrl);

  for (let hop = 0; hop < 3; hop++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 7000);

    try {
      const response = await fetch(currentUrl.toString(), {
        method: 'GET',
        redirect: 'manual',
        signal: controller.signal,
        headers: {
          'User-Agent': 'JevildSafetyVerifier/1.0 (+https://jevild.app)',
          Accept: 'text/html,application/xhtml+xml,text/plain;q=0.9',
        },
      });

      if (response.status >= 300 && response.status < 400) {
        const location = response.headers.get('location');
        if (!location) {
          throw new Error('Target URL returned an incomplete redirect.');
        }
        const nextUrl = new URL(location, currentUrl);
        currentUrl = await validateSafePublicUrl(nextUrl.toString());
        continue;
      }

      if (!response.ok) {
        throw new Error(
          `The webpage returned HTTP ${response.status} and could not be read automatically. Please copy and paste the visible listing text manually.`,
        );
      }

      const contentType = (response.headers.get('content-type') || '').toLowerCase();
      if (!contentType.includes('text/html') && !contentType.includes('text/plain')) {
        throw new Error(
          'Unsupported URL content format. Only HTML or plain-text job pages can be fetched automatically; please paste the listing text instead.',
        );
      }

      const rawBody = await response.text();
      const limitedBody = rawBody.slice(0, 250000);
      const { title, text } = contentType.includes('text/html')
        ? stripHtmlToVisibleText(limitedBody)
        : { title: '', text: limitedBody.slice(0, 12000).trim() };

      if (text.length < 40) {
        throw new Error(
          'Very little readable text was found on that page (it may require sign-in or JavaScript rendering). Please copy and paste the listing text manually.',
        );
      }

      const combined = title ? `Page Title: ${title}\n\n${text}` : text;
      return {
        normalizedUrl: currentUrl.toString(),
        extractedText: combined.slice(0, 14000),
      };
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') {
        throw new Error(
          'Timed out while fetching that webpage. Please copy and paste the listing text manually.',
        );
      }
      throw err;
    } finally {
      clearTimeout(timer);
    }
  }

  throw new Error('Too many redirects while fetching the target URL.');
}

function extractEmailsFromText(text: string): string[] {
  const matches = text.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g) || [];
  return Array.from(new Set(matches.map((m) => m.toLowerCase()))).slice(0, 5);
}

function extractUrlsFromText(text: string, sourceUrl?: string): string[] {
  const matches = text.match(/https?:\/\/[^\s<>"')\]]+/gi) || [];
  const all = sourceUrl ? [sourceUrl, ...matches] : matches;
  return Array.from(new Set(all)).slice(0, 5);
}

export async function runVerificationChecks(params: {
  text: string;
  sourceUrl?: string;
  extractedCompany?: string;
}): Promise<VerificationCheck[]> {
  const now = new Date().toISOString();
  const checks: VerificationCheck[] = [];
  const urls = extractUrlsFromText(params.text, params.sourceUrl);
  const emails = extractEmailsFromText(params.text);

  // 1. URL & Domain DNS Reachability Check
  if (urls.length > 0) {
    const primaryUrl = urls[0];
    try {
      const parsed = await validateSafePublicUrl(primaryUrl);
      const hostname = parsed.hostname.toLowerCase();
      const usesHttps = parsed.protocol === 'https:';
      const hasMx = await dns
        .resolveMx(hostname)
        .then((mx) => mx.length > 0)
        .catch(() => false);

      checks.push({
        checkName: `Domain DNS & Transport Check (${hostname})`,
        source: 'Public DNS & URL Inspector',
        status: usesHttps ? 'verified' : 'contradictory',
        details: usesHttps
          ? `Domain "${hostname}" resolves publicly via DNS over HTTPS${hasMx ? ' and publishes mail exchanger (MX) records' : ''}.`
          : `Domain "${hostname}" resolves via DNS, but uses unencrypted HTTP rather than HTTPS.`,
        checkedAt: now,
        limitations:
          'DNS resolution and HTTPS confirm the domain exists technically; they do NOT confirm the listing is authorized by the named organisation.',
      });
    } catch (err) {
      checks.push({
        checkName: `Domain DNS & Transport Check (${primaryUrl})`,
        source: 'Public DNS & URL Inspector',
        status: 'contradictory',
        details:
          err instanceof Error
            ? err.message
            : 'Target domain failed public URL/DNS validation.',
        checkedAt: now,
        limitations:
          'A failed or unresolvable domain check is a warning indicator, though typos or shortened links can also trigger resolution failures.',
      });
    }
  } else {
    checks.push({
      checkName: 'Official Website / URL Check',
      source: 'Submitted Content Inspection',
      status: 'unknown',
      details: 'No webpage URL was provided or found in the submitted text.',
      checkedAt: now,
      limitations: 'Without a domain or official portal URL, website authenticity cannot be checked.',
    });
  }

  // 2. Contact Email Domain Inspection
  if (emails.length > 0) {
    const primaryEmail = emails[0];
    const domain = primaryEmail.split('@')[1] || '';
    const isFreeWebmail = FREE_WEBMAIL_DOMAINS.has(domain);
    const hasMx = !isFreeWebmail
      ? await dns
          .resolveMx(domain)
          .then((mx) => mx.length > 0)
          .catch(() => false)
      : true;

    checks.push({
      checkName: `Contact Email Domain Check (${primaryEmail})`,
      source: 'Domain & MX Record Inspector',
      status: isFreeWebmail ? 'contradictory' : hasMx ? 'verified' : 'contradictory',
      details: isFreeWebmail
        ? `Contact address "${primaryEmail}" uses a free public webmail provider (${domain}) rather than an official corporate domain.`
        : hasMx
          ? `Contact address uses domain "${domain}", which has active MX mail records.`
          : `Contact address uses domain "${domain}", which has no detectable MX mail records.`,
      checkedAt: now,
      limitations:
        'Even a corporate-looking domain can be newly registered or spoofed; confirm the domain matches the organisation’s official website.',
    });
  } else {
    checks.push({
      checkName: 'Recruiter Email Domain Check',
      source: 'Submitted Content Inspection',
      status: 'unknown',
      details: 'No email address was detected in the submitted text.',
      checkedAt: now,
      limitations: 'Recruiter email domain consistency could not be evaluated.',
    });
  }

  // 3. Authoritative Corporate / Recruiter Registry Check (honest boundary)
  checks.push({
    checkName: 'Corporate Registration & Recruiter Employment Verification',
    source: 'External Official Registries',
    status: 'unavailable',
    details: params.extractedCompany
      ? `No live corporate registry or HR directory API is connected to confirm "${params.extractedCompany}" or verify recruiter employment.`
      : 'No live corporate registry or HR directory API is connected in this environment.',
    checkedAt: now,
    limitations:
      'Jevild never fabricates company registration or recruiter verification. Always cross-check on the organisation’s official careers page.',
  });

  return checks;
}
