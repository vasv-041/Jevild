import { useState } from 'react';
import { AlertCircle, Check, Chrome, Copy, KeyRound, ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { updateUserProfile } from '../services/firestoreService';

export function SettingsView() {
  const { user, profile, setProfile, getFreshIdToken } = useAuth();
  const [savingPrefs, setSavingPrefs] = useState(false);
  const [prefsError, setPrefsError] = useState<string | null>(null);
  const [extensionToken, setExtensionToken] = useState<string>('');
  const [copiedToken, setCopiedToken] = useState(false);
  const [copiedUrl, setCopiedUrl] = useState(false);
  const [tokenError, setTokenError] = useState<string | null>(null);

  const apiBaseUrl =
    typeof window !== 'undefined' ? window.location.origin : '';

  const handleToggleSetting = async (
    field: 'notificationsEnabled' | 'strictVerificationMode',
    value: boolean,
  ) => {
    if (!user || !profile) return;
    setPrefsError(null);
    setSavingPrefs(true);
    try {
      await updateUserProfile(user.uid, { [field]: value });
      setProfile({ ...profile, [field]: value, updatedAt: new Date() });
    } catch (err) {
      setPrefsError(
        err instanceof Error ? err.message : 'Unable to save preference setting.',
      );
    } finally {
      setSavingPrefs(false);
    }
  };

  const handleGenerateToken = async () => {
    setTokenError(null);
    try {
      const token = await getFreshIdToken();
      setExtensionToken(token);
    } catch (err) {
      setTokenError(
        err instanceof Error ? err.message : 'Could not retrieve session token.',
      );
    }
  };

  const copyText = async (text: string, which: 'token' | 'url') => {
    setTokenError(null);
    try {
      await navigator.clipboard.writeText(text);
      if (which === 'token') {
        setCopiedToken(true);
        setTimeout(() => setCopiedToken(false), 2000);
      } else {
        setCopiedUrl(true);
        setTimeout(() => setCopiedUrl(false), 2000);
      }
    } catch {
      setTokenError('Clipboard access was blocked by the browser. Select and copy the text manually.');
    }
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="text-3xl font-bold text-[#111111]">Settings</h1>
        <p className="text-sm text-neutral-600 mt-1">
          Configure safety alert preferences and connect the Manifest V3 Chrome Extension.
        </p>
      </div>

      {/* Safety Preferences */}
      <section className="bg-white border border-neutral-200 rounded-xl p-6 space-y-4">
        <h2 className="text-lg font-bold text-[#111111]">
          Safety & Notification Preferences
        </h2>

        {prefsError && (
          <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-xs text-red-800 flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{prefsError}</span>
          </div>
        )}

        <div className="flex items-start justify-between gap-4 py-3 border-b border-neutral-100">
          <div>
            <div className="text-sm font-medium text-[#111111]">
              High-Risk Scan Alerts
            </div>
            <div className="text-xs text-neutral-500 mt-0.5">
              Automatically record an alert notification when a scan detects High Risk indicators such as upfront fees or sensitive data requests.
            </div>
          </div>
          <input
            type="checkbox"
            disabled={savingPrefs}
            checked={profile?.notificationsEnabled ?? true}
            onChange={(e) =>
              handleToggleSetting('notificationsEnabled', e.target.checked)
            }
            className="w-4 h-4 accent-[#111111] mt-1"
          />
        </div>

        <div className="flex items-start justify-between gap-4 py-2">
          <div>
            <div className="text-sm font-medium text-[#111111]">
              Strict Verification Transparency
            </div>
            <div className="text-xs text-neutral-500 mt-0.5">
              Always highlight missing corporate registry checks and unverified recruiter identities in every report.
            </div>
          </div>
          <input
            type="checkbox"
            disabled={savingPrefs}
            checked={profile?.strictVerificationMode ?? true}
            onChange={(e) =>
              handleToggleSetting('strictVerificationMode', e.target.checked)
            }
            className="w-4 h-4 accent-[#111111] mt-1"
          />
        </div>
      </section>

      {/* Chrome Extension Companion Connection */}
      <section className="bg-white border border-neutral-200 rounded-xl p-6 space-y-5">
        <div className="flex items-start gap-3">
          <Chrome className="w-5 h-5 text-[#111111] shrink-0 mt-0.5" />
          <div>
            <h2 className="text-lg font-bold text-[#111111]">
              Chrome Extension (Manifest V3) Companion Setup
            </h2>
            <p className="text-xs text-neutral-600 mt-1 leading-relaxed">
              The Jevild browser extension requires explicit user activation on a webpage—it never monitors browsing history or private inboxes in the background. Connect it to your signed-in account using your personal session token below (no Gemini API key is ever stored in the extension).
            </p>
          </div>
        </div>

        <div className="p-4 bg-neutral-50 border border-neutral-200 rounded-lg space-y-3">
          <div>
            <div className="text-xs font-medium text-neutral-700 mb-1">
              1. Backend Server URL
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                readOnly
                value={apiBaseUrl}
                className="flex-1 px-3 py-1.5 text-xs font-mono bg-white border border-neutral-300 rounded-lg"
              />
              <button
                type="button"
                onClick={() => copyText(apiBaseUrl, 'url')}
                className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium bg-white border border-neutral-300 rounded-lg hover:bg-neutral-100"
              >
                {copiedUrl ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                {copiedUrl ? 'Copied' : 'Copy URL'}
              </button>
            </div>
          </div>

          <div>
            <div className="text-xs font-medium text-neutral-700 mb-1">
              2. Short-Lived Firebase Session Token (for Extension Authorization)
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={handleGenerateToken}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium bg-[#111111] text-white rounded-lg hover:bg-neutral-800"
              >
                <KeyRound className="w-3.5 h-3.5" />
                Generate Session Token
              </button>
              {extensionToken && (
                <button
                  type="button"
                  onClick={() => copyText(extensionToken, 'token')}
                  className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium bg-white border border-neutral-300 rounded-lg hover:bg-neutral-100"
                >
                  {copiedToken ? (
                    <Check className="w-3.5 h-3.5" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                  {copiedToken ? 'Copied Token' : 'Copy Token'}
                </button>
              )}
            </div>
            {extensionToken && (
              <textarea
                readOnly
                rows={2}
                value={extensionToken}
                className="w-full mt-2 px-3 py-2 text-[11px] font-mono bg-white border border-neutral-300 rounded-lg"
              />
            )}
            {tokenError && (
              <p className="text-xs text-red-700 mt-1">{tokenError}</p>
            )}
          </div>
        </div>

        <div className="text-xs text-neutral-600 space-y-1.5">
          <div className="font-semibold text-[#111111]">
            How to Load the Extension Locally in Chrome:
          </div>
          <ol className="list-decimal list-inside space-y-1">
            <li>Run <code className="font-mono bg-neutral-100 px-1 rounded">npm run build:extension</code> to compile the Manifest V3 bundle into <code className="font-mono bg-neutral-100 px-1 rounded">extension/dist</code>.</li>
            <li>Open <code className="font-mono bg-neutral-100 px-1 rounded">chrome://extensions</code> and enable <strong>Developer mode</strong>.</li>
            <li>Click <strong>Load unpacked</strong> and select the <code className="font-mono bg-neutral-100 px-1 rounded">extension/dist</code> folder.</li>
            <li>Open the Jevild extension popup, paste the Backend Server URL and Session Token above, then click <strong>Extract Page Content</strong> on any job listing.</li>
          </ol>
        </div>
      </section>

      {/* Account & Security Summary */}
      <section className="bg-white border border-neutral-200 rounded-xl p-6 flex items-start gap-3">
        <ShieldCheck className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" />
        <div className="text-xs text-neutral-600 space-y-1">
          <div className="text-sm font-semibold text-[#111111]">
            Account Isolation & Data Protection
          </div>
          <p>
            Signed in as <span className="font-medium text-[#111111]">{user?.email}</span> (UID: <span className="font-mono">{user?.uid}</span>). All Firestore scan reports, saved opportunities, applications, and profile preferences are strictly restricted to your verified UID.
          </p>
        </div>
      </section>
    </div>
  );
}
