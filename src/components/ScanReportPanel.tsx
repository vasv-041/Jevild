import { useState } from 'react';
import {
  AlertCircle,
  BookmarkPlus,
  Check,
  CheckCircle2,
  Copy,
  Download,
  ExternalLink,
  HelpCircle,
  Info,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import type { AnalysisReport, VerificationCheck } from '../types/jevild';
import { RiskIndicator } from './RiskBadge';

function isSafeHttpUrl(raw: string): boolean {
  try {
    const parsed = new URL(raw);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

function VerificationStatusLabel({ status }: { status: VerificationCheck['status'] }) {
  if (status === 'verified') {
    return (
      <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700">
        <CheckCircle2 className="w-3.5 h-3.5" />
        Checked (Technical Pass)
      </span>
    );
  }
  if (status === 'contradictory') {
    return (
      <span className="inline-flex items-center gap-1 text-xs font-medium text-amber-700">
        <AlertCircle className="w-3.5 h-3.5" />
        Warning Signal
      </span>
    );
  }
  if (status === 'unavailable') {
    return (
      <span className="inline-flex items-center gap-1 text-xs font-medium text-blue-700">
        <Info className="w-3.5 h-3.5" />
        Source Unavailable
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 text-xs font-medium text-neutral-600">
      <HelpCircle className="w-3.5 h-3.5" />
      Unknown
    </span>
  );
}

const BANNER_STYLES = {
  low: 'bg-emerald-50 border-emerald-200 text-emerald-950',
  medium: 'bg-amber-50 border-amber-200 text-amber-950',
  high: 'bg-red-50 border-red-200 text-red-950',
  unverified: 'bg-blue-50 border-blue-200 text-blue-950',
};

export function ScanReportPanel({
  report,
  sourceUrl,
  createdAt,
  onSaveOpportunity,
  isSavingOpportunity = false,
  opportunitySaved = false,
}: {
  report: AnalysisReport;
  sourceUrl?: string;
  createdAt?: Date | null;
  onSaveOpportunity?: () => void;
  isSavingOpportunity?: boolean;
  opportunitySaved?: boolean;
}) {
  const [copiedSummary, setCopiedSummary] = useState(false);
  const details = report.extractedDetails;

  const handleCopySummary = async () => {
    const lines = [
      `Jevild Fraud & Verification Report`,
      `Role: ${report.title}`,
      `Organisation: ${report.company}`,
      `Risk Level: ${report.riskLevel.toUpperCase()}`,
      sourceUrl ? `Source URL: ${sourceUrl}` : '',
      ``,
      `Summary: ${report.summary}`,
      ``,
      `Findings (${report.findings.length}):`,
      ...(report.findings.length > 0
        ? report.findings.map((f) => `- [${f.severity.toUpperCase()}] ${f.title}: ${f.description}`)
        : ['- No specific fraud indicators flagged in submitted text.']),
      ``,
      `Recommended Actions:`,
      ...report.recommendedActions.map((a, idx) => `${idx + 1}. ${a}`),
    ]
      .filter((line) => line !== undefined)
      .join('\n');

    try {
      await navigator.clipboard.writeText(lines);
      setCopiedSummary(true);
      setTimeout(() => setCopiedSummary(false), 2000);
    } catch {
      // Clipboard may be blocked in restricted contexts
    }
  };

  const handleExportJson = () => {
    const blob = new Blob(
      [
        JSON.stringify(
          {
            exportedAt: new Date().toISOString(),
            sourceUrl: sourceUrl || '',
            report,
          },
          null,
          2,
        ),
      ],
      { type: 'application/json' },
    );
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    const safeSlug = report.title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 40) || 'jevild-report';
    anchor.download = `${safeSlug}-report.json`;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="bg-white border border-neutral-200 rounded-xl overflow-hidden">
      {/* Header */}
      <div className="p-6 border-b border-neutral-200 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-3 mb-2">
            <RiskIndicator riskLevel={report.riskLevel} />
            {createdAt && (
              <span className="text-xs text-neutral-500 tabular-nums">
                Scanned {createdAt.toLocaleString()}
              </span>
            )}
          </div>
          <h2 className="text-2xl font-bold text-[#111111] leading-snug">
            {report.title}
          </h2>
          <p className="text-sm text-neutral-600 mt-1">
            Organisation: <span className="font-medium text-[#111111]">{report.company}</span>
            {details.compensation && details.compensation !== 'Not specified' && (
              <>
                <span className="mx-2 text-neutral-300">·</span>
                <span>{details.compensation}</span>
              </>
            )}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {sourceUrl && isSafeHttpUrl(sourceUrl) && (
            <a
              href={sourceUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#111111] bg-white border border-neutral-300 rounded-lg hover:bg-neutral-50 transition-colors whitespace-nowrap"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              Source Link
            </a>
          )}
          <button
            type="button"
            onClick={handleCopySummary}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#111111] bg-white border border-neutral-300 rounded-lg hover:bg-neutral-50 transition-colors whitespace-nowrap"
          >
            {copiedSummary ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-700" />
                Copied
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" />
                Copy Summary
              </>
            )}
          </button>
          <button
            type="button"
            onClick={handleExportJson}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#111111] bg-white border border-neutral-300 rounded-lg hover:bg-neutral-50 transition-colors whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            Export JSON
          </button>
          {onSaveOpportunity && (
            <button
              type="button"
              onClick={onSaveOpportunity}
              disabled={isSavingOpportunity || opportunitySaved}
              className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-lg transition-colors whitespace-nowrap ${
                opportunitySaved
                  ? 'bg-emerald-700 text-white cursor-default'
                  : 'bg-[#111111] text-white hover:bg-neutral-800 disabled:opacity-50'
              }`}
            >
              {opportunitySaved ? (
                <>
                  <Check className="w-3.5 h-3.5" />
                  Saved to Opportunities
                </>
              ) : (
                <>
                  <BookmarkPlus className="w-3.5 h-3.5" />
                  {isSavingOpportunity ? 'Saving...' : 'Save Opportunity'}
                </>
              )}
            </button>
          )}
        </div>
      </div>

      {/* Executive Summary Banner */}
      <div className="p-6 border-b border-neutral-200">
        <div className={`p-4 rounded-lg border ${BANNER_STYLES[report.riskLevel]}`}>
          <div className="flex items-start gap-3">
            {report.riskLevel === 'high' ? (
              <ShieldAlert className="w-5 h-5 shrink-0 mt-0.5 text-red-700" />
            ) : report.riskLevel === 'low' ? (
              <ShieldCheck className="w-5 h-5 shrink-0 mt-0.5 text-emerald-700" />
            ) : (
              <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
            )}
            <div>
              <h3 className="text-sm font-semibold mb-1 font-sans">
                Assessment Summary
              </h3>
              <p className="text-sm leading-relaxed">{report.summary}</p>
              <p className="text-xs opacity-80 mt-2">
                Advisory notice: Jevild risk classifications are evidence-based assessments, not a guarantee of legitimacy or proof of criminal fraud. Always verify through official channels.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Extracted Details Grid */}
      <div className="p-6 border-b border-neutral-200">
        <h3 className="text-base font-bold text-[#111111] mb-3">
          Extracted Recruitment Entities
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-sm">
          <div className="p-3 bg-neutral-50 border border-neutral-200 rounded-lg">
            <div className="text-xs text-neutral-500 mb-1">Recruiter</div>
            <div className="font-medium text-[#111111] break-words">
              {details.recruiterName || 'Not specified'}
            </div>
          </div>
          <div className="p-3 bg-neutral-50 border border-neutral-200 rounded-lg">
            <div className="text-xs text-neutral-500 mb-1">Contact Details</div>
            <div className="font-medium text-[#111111] break-words">
              {details.contactInfo || 'Not specified'}
            </div>
          </div>
          <div className="p-3 bg-neutral-50 border border-neutral-200 rounded-lg">
            <div className="text-xs text-neutral-500 mb-1">Deadline</div>
            <div className="font-medium text-[#111111] tabular-nums">
              {details.deadline || 'Not specified'}
            </div>
          </div>
          <div className="p-3 bg-neutral-50 border border-neutral-200 rounded-lg">
            <div className="text-xs text-neutral-500 mb-1">Sensitive / Fee Signals</div>
            <div className="font-medium text-[#111111]">
              {details.paymentRequested
                ? 'Payment Requested'
                : details.sensitiveDataRequested
                  ? 'Sensitive Data Requested'
                  : 'None Detected'}
            </div>
          </div>
        </div>
      </div>

      {/* Findings & Evidence */}
      <div className="p-6 border-b border-neutral-200">
        <h3 className="text-base font-bold text-[#111111] mb-3">
          Detected Indicators & Supporting Evidence
        </h3>
        {report.findings.length === 0 ? (
          <p className="text-sm text-neutral-600 bg-neutral-50 border border-neutral-200 rounded-lg p-4">
            No specific fraud indicators were detected in the submitted text. Review the Verification Checks and Unverified Information sections below before taking action.
          </p>
        ) : (
          <div className="divide-y divide-neutral-200 border border-neutral-200 rounded-lg">
            {report.findings.map((finding, idx) => (
              <div key={`${finding.category}-${idx}`} className="p-4">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                  <span className="text-sm font-semibold text-[#111111]">
                    {finding.title}
                  </span>
                  <span
                    className={`text-xs font-medium px-2 py-0.5 rounded border ${
                      finding.severity === 'high'
                        ? 'bg-red-50 text-red-800 border-red-200'
                        : finding.severity === 'medium'
                          ? 'bg-amber-50 text-amber-800 border-amber-200'
                          : 'bg-blue-50 text-blue-800 border-blue-200'
                    }`}
                  >
                    {finding.severity.toUpperCase()} · {finding.category.replace(/_/g, ' ')}
                  </span>
                </div>
                <p className="text-sm text-neutral-700 leading-relaxed mb-2">
                  {finding.description}
                </p>
                <div className="text-xs text-neutral-600 bg-neutral-50 border border-neutral-200 rounded px-3 py-2 font-mono">
                  Evidence: “{finding.evidence}”
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Verification Checks & Unknowns */}
      <div className="p-6 border-b border-neutral-200 grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div>
          <h3 className="text-base font-bold text-[#111111] mb-3">
            Verification Checks Performed
          </h3>
          <div className="space-y-3">
            {report.verificationResults.map((check, idx) => (
              <div
                key={`${check.checkName}-${idx}`}
                className="p-3.5 border border-neutral-200 rounded-lg bg-neutral-50"
              >
                <div className="flex items-center justify-between gap-2 mb-1">
                  <span className="text-xs font-semibold text-[#111111]">
                    {check.checkName}
                  </span>
                  <VerificationStatusLabel status={check.status} />
                </div>
                <p className="text-xs text-neutral-700 leading-relaxed">{check.details}</p>
                <p className="text-[11px] text-neutral-500 mt-1.5">
                  Source: {check.source} · Limitation: {check.limitations}
                </p>
              </div>
            ))}
          </div>
        </div>

        <div className="space-y-6">
          <div>
            <h3 className="text-base font-bold text-[#111111] mb-3">
              Information That Could Not Be Verified
            </h3>
            {report.unknowns.length === 0 ? (
              <p className="text-sm text-neutral-600">
                No additional unverified claims listed.
              </p>
            ) : (
              <ul className="space-y-2 border border-neutral-200 rounded-lg p-4 bg-neutral-50">
                {report.unknowns.map((item, idx) => (
                  <li key={idx} className="text-sm text-neutral-700 flex items-start gap-2">
                    <HelpCircle className="w-4 h-4 text-blue-700 shrink-0 mt-0.5" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div>
            <h3 className="text-base font-bold text-[#111111] mb-3">
              Recommended Protective Actions
            </h3>
            <ul className="space-y-2 border border-neutral-200 rounded-lg p-4 bg-white">
              {report.recommendedActions.map((action, idx) => (
                <li key={idx} className="text-sm text-[#111111] flex items-start gap-2">
                  <span className="font-mono text-xs font-semibold text-neutral-500 mt-0.5 tabular-nums">
                    0{idx + 1}.
                  </span>
                  <span>{action}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      {/* Pipeline Stages Audit Trail */}
      {report.pipelineStages && report.pipelineStages.length > 0 && (
        <div className="px-6 py-4 bg-neutral-50 text-xs text-neutral-600">
          <div className="font-semibold text-[#111111] mb-2">
            Analysis Pipeline Stages
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2">
            {report.pipelineStages.map((s) => (
              <div
                key={s.stage}
                className="p-2 bg-white border border-neutral-200 rounded"
              >
                <div className="font-medium text-[#111111]">{s.stage}</div>
                <div className="text-[11px] text-neutral-500 mt-0.5">{s.note}</div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
