import { ArrowRight, BarChart2, Briefcase, Calendar, ShieldCheck, Trash2 } from 'lucide-react';
import { RiskIndicator } from '../components/RiskBadge';
import type { NavSection } from '../components/AppLayout';
import type {
  ApplicationRecord,
  FraudScanRecord,
  SavedOpportunityRecord,
} from '../types/jevild';

export function DashboardView({
  displayName,
  scans,
  opportunities,
  applications,
  searchQuery,
  onNavigate,
  onSelectScan,
}: {
  displayName: string;
  scans: FraudScanRecord[];
  opportunities: SavedOpportunityRecord[];
  applications: ApplicationRecord[];
  searchQuery: string;
  onNavigate: (section: NavSection) => void;
  onSelectScan: (scan: FraudScanRecord) => void;
}) {
  const firstName = displayName.split(' ')[0] || 'there';

  const totalScans = scans.length;
  const lowRiskScans = scans.filter((s) => s.riskLevel === 'low').length;
  const mediumRiskScans = scans.filter((s) => s.riskLevel === 'medium').length;
  const unverifiedScans = scans.filter((s) => s.riskLevel === 'unverified').length;
  const highRiskScans = scans.filter((s) => s.riskLevel === 'high').length;
  const clearRate =
    totalScans > 0 ? Math.round((lowRiskScans / totalScans) * 100) : null;

  const todayIso = new Date().toISOString().slice(0, 10);
  const upcomingDeadlines = [
    ...opportunities
      .filter((o) => o.deadline && o.deadline >= todayIso)
      .map((o) => ({
        id: o.id,
        title: o.title,
        company: o.company,
        deadline: o.deadline,
        source: 'Saved Opportunity',
      })),
    ...applications
      .filter(
        (a) =>
          a.deadline &&
          a.deadline >= todayIso &&
          a.status !== 'selected' &&
          a.status !== 'rejected',
      )
      .map((a) => ({
        id: a.id,
        title: a.roleTitle,
        company: a.company,
        deadline: a.deadline,
        source: `Application · ${a.status}`,
      })),
  ].sort((a, b) => a.deadline.localeCompare(b.deadline));

  const q = searchQuery.trim().toLowerCase();
  const filteredScans = q
    ? scans.filter(
        (s) =>
          s.title.toLowerCase().includes(q) ||
          s.company.toLowerCase().includes(q) ||
          s.summary.toLowerCase().includes(q),
      )
    : scans;

  const recentScans = filteredScans.slice(0, 5);

  // SVG Donut math from actual scans across all 4 risk categories
  const radius = 44;
  const circumference = 2 * Math.PI * radius;
  const lowArc = totalScans > 0 ? (lowRiskScans / totalScans) * circumference : 0;
  const medArc = totalScans > 0 ? (mediumRiskScans / totalScans) * circumference : 0;
  const unvArc = totalScans > 0 ? (unverifiedScans / totalScans) * circumference : 0;
  const highArc = totalScans > 0 ? (highRiskScans / totalScans) * circumference : 0;

  return (
    <div className="space-y-6">
      {/* Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-[#111111]">
            Welcome back, {firstName}.
          </h1>
          <p className="text-sm text-neutral-600 mt-1">
            Stay informed. Stay safe. Review your real-time scan history and application deadlines.
          </p>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('safety-centre')}
          className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium bg-[#111111] text-white rounded-lg hover:bg-neutral-800 transition-colors whitespace-nowrap self-start sm:self-auto"
        >
          <span>Run a Scan</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>

      {/* 4-Column KPI Strip (real Firestore counts only) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-neutral-200 rounded-xl p-5">
          <div className="flex items-center justify-between text-neutral-500 mb-3">
            <span className="text-xs font-medium">Low-Risk Scan Rate</span>
            <ShieldCheck className="w-4 h-4 text-emerald-700" />
          </div>
          <div className="text-3xl font-bold text-[#111111] tabular-nums">
            {clearRate !== null ? `${clearRate}%` : '—'}
          </div>
          <div className="text-xs text-neutral-500 mt-1 tabular-nums">
            {totalScans > 0
              ? `${lowRiskScans} of ${totalScans} completed scans`
              : 'No scans completed yet'}
          </div>
        </div>

        <div className="bg-white border border-neutral-200 rounded-xl p-5">
          <div className="flex items-center justify-between text-neutral-500 mb-3">
            <span className="text-xs font-medium">Saved Opportunities</span>
            <Briefcase className="w-4 h-4 text-[#111111]" />
          </div>
          <div className="text-3xl font-bold text-[#111111] tabular-nums">
            {opportunities.length}
          </div>
          <div className="text-xs text-neutral-500 mt-1 tabular-nums">
            {applications.length} tracked application{applications.length === 1 ? '' : 's'}
          </div>
        </div>

        <div className="bg-white border border-neutral-200 rounded-xl p-5">
          <div className="flex items-center justify-between text-neutral-500 mb-3">
            <span className="text-xs font-medium">Upcoming Deadlines</span>
            <Calendar className="w-4 h-4 text-amber-700" />
          </div>
          <div className="text-3xl font-bold text-[#111111] tabular-nums">
            {upcomingDeadlines.length}
          </div>
          <div className="text-xs text-neutral-500 mt-1">
            {upcomingDeadlines[0]
              ? `Next: ${upcomingDeadlines[0].deadline}`
              : 'No upcoming dates'}
          </div>
        </div>

        <div className="bg-white border border-neutral-200 rounded-xl p-5">
          <div className="flex items-center justify-between text-neutral-500 mb-3">
            <span className="text-xs font-medium">Total Scans</span>
            <BarChart2 className="w-4 h-4 text-[#111111]" />
          </div>
          <div className="text-3xl font-bold text-[#111111] tabular-nums">
            {totalScans}
          </div>
          <div className="text-xs text-neutral-500 mt-1 tabular-nums">
            {highRiskScans} high-risk flagged
          </div>
        </div>
      </div>

      {/* Main Split Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Recent Scan Results */}
        <section className="lg:col-span-7 bg-white border border-neutral-200 rounded-xl flex flex-col">
          <div className="px-6 py-4 border-b border-neutral-200 flex items-center justify-between">
            <h2 className="text-lg font-bold text-[#111111]">Recent Scan Results</h2>
            <button
              type="button"
              onClick={() => onNavigate('safety-centre')}
              className="text-xs font-medium text-[#111111] hover:underline whitespace-nowrap"
            >
              View all →
            </button>
          </div>

          {recentScans.length === 0 ? (
            <div className="p-8 text-center space-y-3">
              <p className="text-sm text-neutral-600">
                {q
                  ? 'No scan records match your search query.'
                  : 'No recruitment listings have been analysed yet. Paste a job offer or test one of the demonstration scenarios in the Safety Centre.'}
              </p>
              <button
                type="button"
                onClick={() => onNavigate('safety-centre')}
                className="px-4 py-2 text-xs font-medium bg-[#111111] text-white rounded-lg hover:bg-neutral-800 transition-colors"
              >
                Open Safety Centre
              </button>
            </div>
          ) : (
            <div className="divide-y divide-neutral-200">
              {recentScans.map((scan) => (
                <button
                  key={scan.id}
                  type="button"
                  onClick={() => onSelectScan(scan)}
                  className="w-full text-left px-6 py-4 hover:bg-neutral-50 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="min-w-0">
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
                            {scan.createdAt.toLocaleDateString()}
                          </span>
                        </>
                      )}
                    </div>
                  </div>
                  <RiskIndicator riskLevel={scan.riskLevel} compact />
                </button>
              ))}
            </div>
          )}
        </section>

        {/* Safety Overview Donut */}
        <section className="lg:col-span-5 bg-white border border-neutral-200 rounded-xl p-6 flex flex-col justify-between">
          <div>
            <h2 className="text-lg font-bold text-[#111111] mb-1">
              Your Safety Overview
            </h2>
            <p className="text-xs text-neutral-500 mb-6">
              Distribution calculated strictly from your completed scans.
            </p>
          </div>

          {totalScans === 0 ? (
            <div className="py-10 text-center text-sm text-neutral-500 border border-dashed border-neutral-200 rounded-lg">
              Run your first scan to populate your risk distribution.
            </div>
          ) : (
            <div className="flex flex-col sm:flex-row items-center gap-6">
              <div className="relative w-32 h-32 shrink-0 flex items-center justify-center">
                <svg className="w-32 h-32 -rotate-90" viewBox="0 0 112 112">
                  <circle
                    cx="56"
                    cy="56"
                    r={radius}
                    fill="none"
                    stroke="#E5E5E5"
                    strokeWidth="12"
                  />
                  {lowArc > 0 && (
                    <circle
                      cx="56"
                      cy="56"
                      r={radius}
                      fill="none"
                      stroke="#15803D"
                      strokeWidth="12"
                      strokeDasharray={`${lowArc} ${circumference}`}
                      strokeDashoffset={0}
                    />
                  )}
                  {medArc > 0 && (
                    <circle
                      cx="56"
                      cy="56"
                      r={radius}
                      fill="none"
                      stroke="#D97706"
                      strokeWidth="12"
                      strokeDasharray={`${medArc} ${circumference}`}
                      strokeDashoffset={-lowArc}
                    />
                  )}
                  {unvArc > 0 && (
                    <circle
                      cx="56"
                      cy="56"
                      r={radius}
                      fill="none"
                      stroke="#2563EB"
                      strokeWidth="12"
                      strokeDasharray={`${unvArc} ${circumference}`}
                      strokeDashoffset={-(lowArc + medArc)}
                    />
                  )}
                  {highArc > 0 && (
                    <circle
                      cx="56"
                      cy="56"
                      r={radius}
                      fill="none"
                      stroke="#DC2626"
                      strokeWidth="12"
                      strokeDasharray={`${highArc} ${circumference}`}
                      strokeDashoffset={-(lowArc + medArc + unvArc)}
                    />
                  )}
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span className="text-xl font-bold text-[#111111] tabular-nums">
                    {clearRate}%
                  </span>
                  <span className="text-[11px] text-neutral-500">Low Risk</span>
                </div>
              </div>

              <div className="flex-1 w-full space-y-2 text-sm">
                <div className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-2 text-neutral-700">
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-700 shrink-0" />
                    Low Risk
                  </span>
                  <span className="font-semibold text-emerald-700 tabular-nums">
                    {lowRiskScans} ({Math.round((lowRiskScans / totalScans) * 100)}%)
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-2 text-neutral-700">
                    <span className="w-2.5 h-2.5 rounded-full bg-amber-600 shrink-0" />
                    Medium Risk
                  </span>
                  <span className="font-semibold text-amber-700 tabular-nums">
                    {mediumRiskScans} ({Math.round((mediumRiskScans / totalScans) * 100)}%)
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-2 text-neutral-700">
                    <span className="w-2.5 h-2.5 rounded-full bg-blue-600 shrink-0" />
                    Unverified
                  </span>
                  <span className="font-semibold text-blue-700 tabular-nums">
                    {unverifiedScans} ({Math.round((unverifiedScans / totalScans) * 100)}%)
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-2 text-neutral-700">
                    <span className="w-2.5 h-2.5 rounded-full bg-red-600 shrink-0" />
                    High Risk
                  </span>
                  <span className="font-semibold text-red-700 tabular-nums">
                    {highRiskScans} ({Math.round((highRiskScans / totalScans) * 100)}%)
                  </span>
                </div>
              </div>
            </div>
          )}

          <div className="mt-6 pt-4 border-t border-neutral-200 flex items-center justify-between">
            <span className="text-xs text-neutral-500">
              View charts & pipeline trends
            </span>
            <button
              type="button"
              onClick={() => onNavigate('analytics')}
              className="text-xs font-medium text-[#111111] hover:underline"
            >
              Open Analytics →
            </button>
          </div>
        </section>
      </div>

      {/* Bottom Row: Deadlines & Banner */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section className="lg:col-span-5 bg-white border border-neutral-200 rounded-xl p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-bold text-[#111111]">Upcoming Deadlines</h2>
            <button
              type="button"
              onClick={() => onNavigate('calendar')}
              className="text-xs font-medium text-[#111111] hover:underline"
            >
              Calendar →
            </button>
          </div>
          {upcomingDeadlines.length === 0 ? (
            <p className="text-sm text-neutral-500">
              No upcoming deadlines saved yet. Add a deadline when saving an opportunity or updating an application.
            </p>
          ) : (
            <div className="space-y-3">
              {upcomingDeadlines.slice(0, 4).map((item) => (
                <div
                  key={`${item.source}-${item.id}`}
                  className="flex items-center justify-between gap-3 py-2 border-b border-neutral-100 last:border-0"
                >
                  <div className="min-w-0">
                    <div className="text-sm font-medium text-[#111111] truncate">
                      {item.title}
                    </div>
                    <div className="text-xs text-neutral-500 truncate">
                      {item.company} · {item.source}
                    </div>
                  </div>
                  <span className="text-xs font-mono text-neutral-700 tabular-nums shrink-0">
                    {item.deadline}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="lg:col-span-7 bg-[#111111] text-white rounded-xl p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
          <div>
            <h2 className="text-2xl font-bold text-white">
              Think. Verify. Apply.
            </h2>
            <p className="text-sm text-neutral-300 mt-1.5 max-w-md">
              Not every opportunity is what it seems. Check registration fee claims, suspicious links, and vague recruiter messages before sharing documents.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('safety-centre')}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium bg-white text-[#111111] rounded-lg hover:bg-neutral-100 transition-colors whitespace-nowrap shrink-0 self-start sm:self-auto"
          >
            <span>Scan a Job Post</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </section>
      </div>
    </div>
  );
}
