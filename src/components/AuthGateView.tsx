import { AlertCircle, CheckCircle2, Lock, Shield, ShieldCheck } from 'lucide-react';

export function AuthGateView({
  onSignIn,
  authError,
}: {
  onSignIn: () => void;
  authError: string | null;
}) {
  return (
    <div className="min-h-screen bg-[#FAFAFA] text-[#111111] flex flex-col">
      <header className="bg-white border-b border-neutral-200 px-6 sm:px-12 h-16 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <Shield className="w-6 h-6 text-[#111111]" />
          <span className="font-heading text-xl font-bold tracking-tight">Jevild</span>
        </div>
        <button
          type="button"
          onClick={onSignIn}
          className="px-4 py-2 text-sm font-medium bg-[#111111] text-white rounded-lg hover:bg-neutral-800 transition-colors whitespace-nowrap"
        >
          Sign in with Google
        </button>
      </header>

      <main className="flex-1 max-w-5xl w-full mx-auto px-6 py-12 sm:py-16 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
        <div className="lg:col-span-7 space-y-6">
          <p className="text-xs font-medium text-neutral-500">
            Recruitment Fraud Prevention · Opportunity Intelligence
          </p>
          <h1 className="text-4xl sm:text-5xl font-bold leading-tight text-[#111111]">
            Think. Verify. Apply.
          </h1>
          <p className="text-base text-neutral-600 leading-relaxed max-w-xl">
            Evaluate internships, job listings, and unsolicited recruiter messages before paying registration fees, clicking suspicious links, or sharing identity documents.
          </p>

          {authError && (
            <div className="p-3.5 bg-red-50 border border-red-200 rounded-lg text-sm text-red-800 flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <div className="space-y-1.5">
                <p>{authError}</p>
                {authError.includes('Authorized domains') && (
                  <a
                    href="https://console.firebase.google.com/project/gen-lang-client-0146287726/authentication/settings"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-block text-xs font-semibold underline text-red-900 hover:text-red-700"
                  >
                    Open Firebase Authentication Settings →
                  </a>
                )}
              </div>
            </div>
          )}

          <div className="flex flex-wrap items-center gap-4 pt-2">
            <button
              type="button"
              onClick={onSignIn}
              className="px-6 py-3 text-sm font-medium bg-[#111111] text-white rounded-lg hover:bg-neutral-800 transition-colors inline-flex items-center gap-2 whitespace-nowrap"
            >
              <ShieldCheck className="w-4 h-4" />
              Sign in with Google to Open Safety Centre
            </button>
          </div>

          <div className="pt-4 grid grid-cols-1 sm:grid-cols-3 gap-4 border-t border-neutral-200 text-xs text-neutral-600">
            <div className="flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
              <span>5-stage Gemini fraud & evidence extraction pipeline</span>
            </div>
            <div className="flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
              <span>Honest separation of verified facts vs unknown claims</span>
            </div>
            <div className="flex items-start gap-2">
              <Lock className="w-4 h-4 text-[#111111] shrink-0 mt-0.5" />
              <span>Private Firestore history isolated to your account</span>
            </div>
          </div>
        </div>

        <div className="lg:col-span-5 bg-white border border-neutral-200 rounded-xl p-6 space-y-4">
          <h2 className="text-lg font-bold text-[#111111]">
            How Jevild Protects Job Seekers
          </h2>
          <ol className="space-y-3 text-sm text-neutral-700">
            <li className="pb-3 border-b border-neutral-100">
              <span className="font-semibold text-[#111111]">01. Content & Fee Detection</span>
              <p className="text-xs text-neutral-600 mt-0.5">
                Extracts company, recruiter, compensation, and flags upfront registration or training charges.
              </p>
            </li>
            <li className="pb-3 border-b border-neutral-100">
              <span className="font-semibold text-[#111111]">02. Domain & Contact Checks</span>
              <p className="text-xs text-neutral-600 mt-0.5">
                Inspects public DNS records, HTTPS transport, and free webmail vs corporate domains.
              </p>
            </li>
            <li>
              <span className="font-semibold text-[#111111]">03. Evidence-Based Actions</span>
              <p className="text-xs text-neutral-600 mt-0.5">
                Quotes exact evidence from the listing and lists what remains unverified—never guaranteeing safety.
              </p>
            </li>
          </ol>
        </div>
      </main>
    </div>
  );
}
