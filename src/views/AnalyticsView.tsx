import { useState } from 'react';
import type {
  ApplicationRecord,
  FraudScanRecord,
  SavedOpportunityRecord,
} from '../types/jevild';

export function AnalyticsView({
  scans,
  opportunities,
  applications,
}: {
  scans: FraudScanRecord[];
  opportunities: SavedOpportunityRecord[];
  applications: ApplicationRecord[];
}) {
  const [tab, setTab] = useState<'overview' | 'risks' | 'applications'>('overview');

  const totalScans = scans.length;
  const lowCount = scans.filter((s) => s.riskLevel === 'low').length;
  const medCount = scans.filter((s) => s.riskLevel === 'medium').length;
  const highCount = scans.filter((s) => s.riskLevel === 'high').length;
  const unverifiedCount = scans.filter((s) => s.riskLevel === 'unverified').length;

  // Group scans by day (last 7 active scan dates) strictly from real records
  const dateBuckets = new Map<
    string,
    { low: number; medium: number; high: number; unverified: number }
  >();

  [...scans].reverse().forEach((scan) => {
    const key = scan.createdAt
      ? scan.createdAt.toISOString().slice(0, 10)
      : 'Unknown';
    const cur = dateBuckets.get(key) || { low: 0, medium: 0, high: 0, unverified: 0 };
    cur[scan.riskLevel] += 1;
    dateBuckets.set(key, cur);
  });

  const timeline = Array.from(dateBuckets.entries()).slice(-7);
  const maxDayTotal = Math.max(
    1,
    ...timeline.map(([, v]) => v.low + v.medium + v.high + v.unverified),
  );

  // Indicator frequency across real findings
  const indicatorCounts = new Map<string, number>();
  scans.forEach((s) => {
    s.findings.forEach((f) => {
      const label = f.category.replace(/_/g, ' ');
      indicatorCounts.set(label, (indicatorCounts.get(label) || 0) + 1);
    });
  });
  const topIndicators = Array.from(indicatorCounts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6);

  // Application pipeline breakdown
  const pipelineStages = [
    'discovered',
    'interested',
    'applied',
    'assessment',
    'interview',
    'selected',
    'rejected',
  ] as const;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-[#111111]">Analytics</h1>
          <p className="text-sm text-neutral-600 mt-1">
            Metrics calculated exclusively from your stored scan reports, saved roles, and application records.
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-neutral-100 rounded-lg w-fit">
          {(
            [
              ['overview', 'Overview'],
              ['risks', 'Risk Indicators'],
              ['applications', 'Applications'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                tab === id
                  ? 'bg-white text-[#111111] shadow-sm'
                  : 'text-neutral-600 hover:text-[#111111]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Top Real-Data Summary */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-neutral-200 rounded-xl p-5">
          <div className="text-xs text-neutral-500">Total Completed Scans</div>
          <div className="text-2xl font-bold text-[#111111] mt-1 tabular-nums">
            {totalScans}
          </div>
        </div>
        <div className="bg-white border border-neutral-200 rounded-xl p-5">
          <div className="text-xs text-neutral-500">High-Risk Flagged</div>
          <div className="text-2xl font-bold text-red-700 mt-1 tabular-nums">
            {highCount}
          </div>
        </div>
        <div className="bg-white border border-neutral-200 rounded-xl p-5">
          <div className="text-xs text-neutral-500">Saved Opportunities</div>
          <div className="text-2xl font-bold text-[#111111] mt-1 tabular-nums">
            {opportunities.length}
          </div>
        </div>
        <div className="bg-white border border-neutral-200 rounded-xl p-5">
          <div className="text-xs text-neutral-500">Tracked Applications</div>
          <div className="text-2xl font-bold text-[#111111] mt-1 tabular-nums">
            {applications.length}
          </div>
        </div>
      </div>

      {tab === 'overview' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <section className="lg:col-span-7 bg-white border border-neutral-200 rounded-xl p-6">
            <h2 className="text-lg font-bold text-[#111111] mb-1">
              Scan Activity by Date
            </h2>
            <p className="text-xs text-neutral-500 mb-6">
              Stacked counts from your recorded Firestore scan timestamps.
            </p>
            {timeline.length === 0 ? (
              <div className="py-12 text-center text-sm text-neutral-500 border border-dashed border-neutral-200 rounded-lg">
                No scan activity yet. Run analyses in the Safety Centre to generate real trend bars.
              </div>
            ) : (
              <div className="space-y-3">
                {timeline.map(([date, counts]) => {
                  const sum =
                    counts.low + counts.medium + counts.high + counts.unverified;
                  return (
                    <div key={date} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-mono text-neutral-600 tabular-nums">
                          {date}
                        </span>
                        <span className="text-neutral-700 tabular-nums">
                          {sum} scan{sum === 1 ? '' : 's'}
                        </span>
                      </div>
                      <div className="h-3 w-full bg-neutral-100 rounded overflow-hidden flex">
                        {counts.low > 0 && (
                          <div
                            style={{ width: `${(counts.low / maxDayTotal) * 100}%` }}
                            className="bg-emerald-600 h-full"
                            title={`Low Risk: ${counts.low}`}
                          />
                        )}
                        {counts.medium > 0 && (
                          <div
                            style={{
                              width: `${(counts.medium / maxDayTotal) * 100}%`,
                            }}
                            className="bg-amber-500 h-full"
                            title={`Medium Risk: ${counts.medium}`}
                          />
                        )}
                        {counts.unverified > 0 && (
                          <div
                            style={{
                              width: `${(counts.unverified / maxDayTotal) * 100}%`,
                            }}
                            className="bg-blue-600 h-full"
                            title={`Unverified: ${counts.unverified}`}
                          />
                        )}
                        {counts.high > 0 && (
                          <div
                            style={{ width: `${(counts.high / maxDayTotal) * 100}%` }}
                            className="bg-red-600 h-full"
                            title={`High Risk: ${counts.high}`}
                          />
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          <section className="lg:col-span-5 bg-white border border-neutral-200 rounded-xl p-6 space-y-4">
            <h2 className="text-lg font-bold text-[#111111]">
              Risk Classification Breakdown
            </h2>
            {totalScans === 0 ? (
              <p className="text-sm text-neutral-500">
                No completed scans available.
              </p>
            ) : (
              <div className="space-y-3 text-sm">
                {[
                  { label: 'Low Risk', count: lowCount, color: 'bg-emerald-600' },
                  { label: 'Medium Risk', count: medCount, color: 'bg-amber-500' },
                  { label: 'High Risk', count: highCount, color: 'bg-red-600' },
                  {
                    label: 'Unverified / Insufficient Evidence',
                    count: unverifiedCount,
                    color: 'bg-blue-600',
                  },
                ].map((row) => {
                  const pct = Math.round((row.count / totalScans) * 100);
                  return (
                    <div key={row.label} className="space-y-1">
                      <div className="flex justify-between text-xs">
                        <span className="text-neutral-700">{row.label}</span>
                        <span className="font-semibold tabular-nums text-[#111111]">
                          {row.count} ({pct}%)
                        </span>
                      </div>
                      <div className="h-2 bg-neutral-100 rounded overflow-hidden">
                        <div
                          className={`h-full ${row.color}`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      )}

      {tab === 'risks' && (
        <section className="bg-white border border-neutral-200 rounded-xl p-6">
          <h2 className="text-lg font-bold text-[#111111] mb-4">
            Most Frequent Warning Categories Detected
          </h2>
          {topIndicators.length === 0 ? (
            <p className="text-sm text-neutral-500">
              No warning indicators recorded across your scans yet.
            </p>
          ) : (
            <div className="divide-y divide-neutral-200">
              {topIndicators.map(([category, count]) => (
                <div
                  key={category}
                  className="py-3 flex items-center justify-between text-sm"
                >
                  <span className="capitalize font-medium text-[#111111]">
                    {category}
                  </span>
                  <span className="font-mono text-xs text-neutral-700 tabular-nums">
                    {count} occurrence{count === 1 ? '' : 's'}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {tab === 'applications' && (
        <section className="bg-white border border-neutral-200 rounded-xl p-6">
          <h2 className="text-lg font-bold text-[#111111] mb-4">
            Application Funnel Counts
          </h2>
          {applications.length === 0 ? (
            <p className="text-sm text-neutral-500">
              No tracked applications yet.
            </p>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
              {pipelineStages.map((stage) => {
                const count = applications.filter((a) => a.status === stage).length;
                return (
                  <div
                    key={stage}
                    className="p-4 border border-neutral-200 rounded-lg text-center"
                  >
                    <div className="text-2xl font-bold text-[#111111] tabular-nums">
                      {count}
                    </div>
                    <div className="text-xs text-neutral-600 capitalize mt-1">
                      {stage}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
