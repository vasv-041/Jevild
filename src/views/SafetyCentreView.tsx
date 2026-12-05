import { useEffect, useState } from 'react';
import {
  AlertCircle,
  Chrome,
  FileText,
  Globe,
  Loader2,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import { RiskIndicator } from '../components/RiskBadge';
import { ScanReportPanel } from '../components/ScanReportPanel';
import { useAuth } from '../context/AuthContext';
import { HACKATHON_SCENARIOS } from '../data/scenarios';
import {
  deleteScanReport,
  saveOpportunity,
  saveScanReport,
} from '../services/firestoreService';
import type {
  AnalyzeApiResponse,
  FraudScanRecord,
  InputType,
  SavedOpportunityRecord,
} from '../types/jevild';

function isValidHttpUrl(raw: string): boolean {
  try {
    const parsed = new URL(raw);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export function SafetyCentreView({
  scans,
  opportunities,
  selectedScan,
  onSelectScan,
  prefillContent,
  prefillUrl,
  onClearPrefill,
}: {
  scans: FraudScanRecord[];
  opportunities: SavedOpportunityRecord[];
  selectedScan: FraudScanRecord | null;
  onSelectScan: (scan: FraudScanRecord | null) => void;
  prefillContent?: string;
  prefillUrl?: string;
  onClearPrefill?: () => void;
}) {
  const { user, profile, getFreshIdToken } = useAuth();
  const [inputMode, setInputMode] = useState<InputType>(
    prefillUrl && !prefillContent ? 'url' : 'text',
  );
  const [textInput, setTextInput] = useState(prefillContent || '');
  const [urlInput, setUrlInput] = useState(prefillUrl || '');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isSavingOpp, setIsSavingOpp] = useState(false);
  const [savedScanIds, setSavedScanIds] = useState<Record<string, boolean>>({});
  const [deletingId, setDeletingId] = useState<string | null>(null);

  useEffect(() => {
    if (prefillContent !== undefined || prefillUrl !== undefined) {
      setInputMode(prefillUrl && !prefillContent ? 'url' : 'text');
      if (prefillContent !== undefined) setTextInput(prefillContent);
      if (prefillUrl !== undefined) setUrlInput(prefillUrl);
      setErrorMsg(null);
    }
  }, [prefillContent, prefillUrl]);

  const handleLoadScenario = (scenarioId: 'A' | 'B' | 'C') => {
    const scenario = HACKATHON_SCENARIOS.find((s) => s.id === scenarioId);
    if (!scenario) return;
    setInputMode('text');
    setTextInput(scenario.content);
    setUrlInput(scenario.sourceUrl);
    setErrorMsg(null);
    onClearPrefill?.();
  };

  const handleClearInputs = () => {
    setTextInput('');
    setUrlInput('');
    setErrorMsg(null);
    onClearPrefill?.();
  };

  const handleRunAnalysis = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    setErrorMsg(null);
    const trimmedUrl = urlInput.trim();
    const trimmedText = textInput.trim();

    if (inputMode === 'url') {
      if (!trimmedUrl || !isValidHttpUrl(trimmedUrl)) {
        setErrorMsg('Please enter a valid http:// or https:// job listing URL.');
        return;
      }
    } else {
      if (trimmedText.length < 15) {
        setErrorMsg(
          'Please paste at least 15 characters of the job post, internship, or recruiter message.',
        );
        return;
      }
      if (trimmedUrl && !isValidHttpUrl(trimmedUrl)) {
        setErrorMsg('Optional Source URL must begin with http:// or https://.');
        return;
      }
    }

    setIsAnalyzing(true);
    try {
      const token = await getFreshIdToken();
      const requestInit: RequestInit = {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          inputType: inputMode,
          content: inputMode === 'url' ? '' : trimmedText,
          sourceUrl: trimmedUrl,
        }),
      };

      let response = await fetch('/api/analyze', requestInit);
      let rawText = await response.text();
      let contentType = (response.headers.get('content-type') || '').toLowerCase();

      // If hosted on a static SPA proxy (e.g. Shared preview or static CDN) where /api/analyze returns index.html,
      // fall back cleanly to the live Vercel serverless API endpoint.
      const looksLikeHtml =
        contentType.includes('text/html') || rawText.trimStart().startsWith('<');
      if (
        looksLikeHtml &&
        typeof window !== 'undefined' &&
        window.location.origin !== 'https://jevild.vercel.app'
      ) {
        response = await fetch('https://jevild.vercel.app/api/analyze', requestInit);
        rawText = await response.text();
        contentType = (response.headers.get('content-type') || '').toLowerCase();
      }

      let payload: (AnalyzeApiResponse & { error?: string }) | null = null;
      try {
        payload = JSON.parse(rawText) as AnalyzeApiResponse & { error?: string };
      } catch {
        const isHtml =
          contentType.includes('text/html') || rawText.trimStart().startsWith('<');
        throw new Error(
          isHtml
            ? `The analysis API endpoint returned an HTML page instead of JSON (HTTP ${response.status}). Ensure the Jevild backend server is running.`
            : `Unexpected response from analysis service (HTTP ${response.status}). Please retry.`,
        );
      }

      if (!response.ok || !payload?.report) {
        throw new Error(payload?.error || 'Analysis failed. Please try again.');
      }

      const scanId = await saveScanReport({
        uid: user.uid,
        inputType: payload.inputType,
        submittedContent: payload.submittedContent,
        sourceUrl: payload.sourceUrl,
        report: payload.report,
        createNotification: profile?.notificationsEnabled ?? true,
      });

      const createdRecord: FraudScanRecord = {
        ...payload.report,
        id: scanId,
        userId: user.uid,
        inputType: payload.inputType,
        submittedContent: payload.submittedContent,
        sourceUrl: payload.sourceUrl,
        status: 'completed',
        createdAt: new Date(),
      };

      onSelectScan(createdRecord);
      onClearPrefill?.();
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Unable to reach the analysis service. Please retry.',
      );
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleSaveAnalyzedOpportunity = async (scan: FraudScanRecord) => {
    if (!user) return;
    setErrorMsg(null);
    setIsSavingOpp(true);
    try {
      const isIntern = scan.title.toLowerCase().includes('intern');
      await saveOpportunity({
        uid: user.uid,
        title: scan.title,
        company: scan.company,
        roleType: isIntern ? 'internship' : 'full_time',
        description: scan.summary,
        sourceUrl: scan.sourceUrl,
        location: '',
        workMode: 'unspecified',
        stipendOrSalary:
          scan.extractedDetails.compensation !== 'Not specified'
            ? scan.extractedDetails.compensation
            : '',
        deadline:
          scan.extractedDetails.deadline &&
          /^\d{4}-\d{2}-\d{2}$/.test(scan.extractedDetails.deadline)
            ? scan.extractedDetails.deadline
            : '',
        riskLevel: scan.riskLevel,
        scanId: scan.id,
        source: scan.inputType === 'extension' ? 'extension' : 'safety_centre',
      });
      setSavedScanIds((prev) => ({ ...prev, [scan.id]: true }));
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Failed to save opportunity to your account.',
      );
    } finally {
      setIsSavingOpp(false);
    }
  };

  const handleDeleteScan = async (scanId: string) => {
    setErrorMsg(null);
    setDeletingId(scanId);
    try {
      await deleteScanReport(scanId);
      if (selectedScan?.id === scanId) {
        onSelectScan(null);
      }
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Failed to delete scan report.',
      );
    } finally {
      setDeletingId(null);
    }
  };

  const isSelectedScanSaved = selectedScan
    ? Boolean(savedScanIds[selectedScan.id]) ||
      opportunities.some((o) => o.scanId === selectedScan.id)
    : false;

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold text-[#111111]">Safety Centre</h1>
        <p className="text-sm text-neutral-600 mt-1">
          Submit any job post, internship message, or listing URL for multi-stage fraud and verification analysis.
        </p>
      </div>

      {/* Submission Workspace + How It Works */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <form
          onSubmit={handleRunAnalysis}
          className="lg:col-span-8 bg-white border border-neutral-200 rounded-xl p-6 space-y-5"
        >
          {/* Mode Tabs */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1 p-1 bg-neutral-100 rounded-lg w-fit">
              <button
                type="button"
                onClick={() => {
                  setInputMode('text');
                  setErrorMsg(null);
                }}
                className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  inputMode === 'text'
                    ? 'bg-white text-[#111111] shadow-sm'
                    : 'text-neutral-600 hover:text-[#111111]'
                }`}
              >
                <FileText className="w-3.5 h-3.5" />
                Paste Text
              </button>
              <button
                type="button"
                onClick={() => {
                  setInputMode('url');
                  setErrorMsg(null);
                }}
                className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  inputMode === 'url'
                    ? 'bg-white text-[#111111] shadow-sm'
                    : 'text-neutral-600 hover:text-[#111111]'
                }`}
              >
                <Globe className="w-3.5 h-3.5" />
                Enter URL
              </button>
              <button
                type="button"
                onClick={() => {
                  setInputMode('extension');
                  setErrorMsg(null);
                }}
                className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  inputMode === 'extension'
                    ? 'bg-white text-[#111111] shadow-sm'
                    : 'text-neutral-600 hover:text-[#111111]'
                }`}
              >
                <Chrome className="w-3.5 h-3.5" />
                Extension Page Extract
              </button>
            </div>

            {(textInput || urlInput) && (
              <button
                type="button"
                onClick={handleClearInputs}
                className="text-xs text-neutral-500 hover:text-[#111111] px-2 py-1"
              >
                Clear Inputs
              </button>
            )}
          </div>

          {/* Hackathon Demo Scenario Quick-Loaders */}
          <div className="p-3.5 bg-neutral-50 border border-neutral-200 rounded-lg space-y-2">
            <div className="text-xs font-medium text-neutral-700">
              Demonstration Test Inputs (clearly labelled synthetic test cases, not real companies):
            </div>
            <div className="flex flex-wrap gap-2">
              {HACKATHON_SCENARIOS.map((sc) => (
                <button
                  key={sc.id}
                  type="button"
                  onClick={() => handleLoadScenario(sc.id)}
                  className="px-3 py-1.5 text-xs font-medium bg-white border border-neutral-300 rounded-md text-[#111111] hover:bg-neutral-100 transition-colors whitespace-nowrap"
                >
                  {sc.label}
                </button>
              ))}
            </div>
          </div>

          {inputMode === 'url' ? (
            <div className="space-y-2">
              <label className="block text-xs font-medium text-neutral-700">
                Public Job or Internship Webpage URL
              </label>
              <input
                type="url"
                value={urlInput}
                onChange={(e) => setUrlInput(e.target.value)}
                placeholder="https://example.com/careers/software-intern"
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-neutral-300 rounded-lg focus:outline-none focus:border-[#111111]"
              />
              <p className="text-xs text-neutral-500">
                Jevild safely fetches public HTML pages and inspects DNS/domain transport. Sites requiring sign-in or blocking bots should be pasted manually in the Paste Text tab.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-neutral-700 mb-1.5">
                  {inputMode === 'extension'
                    ? 'Visible Page Content (extracted via Jevild Chrome Extension or previewed below)'
                    : 'Job Description, Internship Listing, or Recruiter Message'}
                </label>
                <textarea
                  rows={8}
                  value={textInput}
                  onChange={(e) => setTextInput(e.target.value)}
                  placeholder="Paste the job description, email, or WhatsApp/LinkedIn recruitment message here..."
                  className="w-full px-3.5 py-3 text-sm bg-white border border-neutral-300 rounded-lg focus:outline-none focus:border-[#111111] leading-relaxed"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-neutral-700 mb-1.5">
                  Optional Source URL (for DNS & domain inspection)
                </label>
                <input
                  type="url"
                  value={urlInput}
                  onChange={(e) => setUrlInput(e.target.value)}
                  placeholder="https://company.example/careers/role"
                  className="w-full px-3.5 py-2 text-sm bg-white border border-neutral-300 rounded-lg focus:outline-none focus:border-[#111111]"
                />
              </div>
            </div>
          )}

          {errorMsg && (
            <div className="p-3.5 bg-red-50 border border-red-200 rounded-lg text-sm text-red-800 flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          <div className="flex items-center justify-between gap-4 pt-1">
            <span className="text-xs text-neutral-500">
              Submitted text is treated strictly as untrusted data and persisted only to your account.
            </span>
            <button
              type="submit"
              disabled={isAnalyzing}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium bg-[#111111] text-white rounded-lg hover:bg-neutral-800 disabled:opacity-60 transition-colors whitespace-nowrap shrink-0"
            >
              {isAnalyzing ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Analysing...
                </>
              ) : (
                <>
                  <ShieldCheck className="w-4 h-4" />
                  Run Analysis →
                </>
              )}
            </button>
          </div>
        </form>

        {/* How It Works */}
        <aside className="lg:col-span-4 bg-white border border-neutral-200 rounded-xl p-6 space-y-4">
          <h2 className="text-lg font-bold text-[#111111]">
            5-Stage Intelligence Pipeline
          </h2>
          <ol className="space-y-3 text-xs text-neutral-600">
            <li className="pb-2.5 border-b border-neutral-100">
              <span className="font-semibold text-[#111111] block">
                1. Content Intelligence
              </span>
              Extracts role, company, recruiter, compensation, URLs, and deadlines.
            </li>
            <li className="pb-2.5 border-b border-neutral-100">
              <span className="font-semibold text-[#111111] block">
                2. Fraud Intelligence
              </span>
              Flags upfront fees, guaranteed placements, urgency, and sensitive data requests.
            </li>
            <li className="pb-2.5 border-b border-neutral-100">
              <span className="font-semibold text-[#111111] block">
                3. Verification Intelligence
              </span>
              Checks DNS, HTTPS, and contact email MX records without fabricating company registry results.
            </li>
            <li className="pb-2.5 border-b border-neutral-100">
              <span className="font-semibold text-[#111111] block">
                4. Risk Assessment
              </span>
              Classifies as Low, Medium, High, or Unverified based strictly on evidence.
            </li>
            <li>
              <span className="font-semibold text-[#111111] block">
                5. User Explanation
              </span>
              Provides clear reasoning, unknowns, and protective next actions.
            </li>
          </ol>
        </aside>
      </div>

      {/* Selected / Latest Scan Report */}
      {selectedScan && (
        <ScanReportPanel
          report={selectedScan}
          sourceUrl={selectedScan.sourceUrl}
          createdAt={selectedScan.createdAt}
          onSaveOpportunity={() => handleSaveAnalyzedOpportunity(selectedScan)}
          isSavingOpportunity={isSavingOpp}
          opportunitySaved={isSelectedScanSaved}
        />
      )}

      {/* Scan History Table */}
      <section className="bg-white border border-neutral-200 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-neutral-200 flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold text-[#111111]">Scan History</h2>
            <p className="text-xs text-neutral-500">
              Private immutable scan reports saved to your Firestore account.
            </p>
          </div>
          <span className="text-xs text-neutral-500 tabular-nums">
            {scans.length} report{scans.length === 1 ? '' : 's'}
          </span>
        </div>

        {scans.length === 0 ? (
          <div className="p-8 text-center text-sm text-neutral-500">
            No scans recorded yet. Run an analysis above to save your first report.
          </div>
        ) : (
          <div className="divide-y divide-neutral-200">
            {scans.map((scan) => {
              const isSelected = selectedScan?.id === scan.id;
              return (
                <div
                  key={scan.id}
                  className={`px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                    isSelected ? 'bg-neutral-50' : 'hover:bg-neutral-50/70'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => onSelectScan(scan)}
                    className="flex-1 text-left min-w-0"
                  >
                    <div className="text-sm font-semibold text-[#111111] truncate">
                      {scan.title}
                    </div>
                    <div className="text-xs text-neutral-500 mt-0.5 truncate">
                      {scan.company}
                      <span className="mx-1.5">·</span>
                      <span className="capitalize">{scan.inputType}</span>
                      {scan.createdAt && (
                        <>
                          <span className="mx-1.5">·</span>
                          <span className="tabular-nums">
                            {scan.createdAt.toLocaleString()}
                          </span>
                        </>
                      )}
                    </div>
                  </button>

                  <div className="flex items-center gap-3 shrink-0">
                    <RiskIndicator riskLevel={scan.riskLevel} compact />
                    <button
                      type="button"
                      disabled={deletingId === scan.id}
                      onClick={() => handleDeleteScan(scan.id)}
                      className="p-1.5 text-neutral-400 hover:text-red-700 disabled:opacity-40 transition-colors"
                      title="Delete scan report"
                      aria-label="Delete scan report"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
