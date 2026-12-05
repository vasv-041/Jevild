import { useState } from 'react';
import { AlertCircle, BookmarkPlus, Check, ExternalLink, ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import {
  computeProfileRelevance,
  DISCOVER_OPPORTUNITIES,
} from '../data/scenarios';
import { saveOpportunity } from '../services/firestoreService';
import type {
  DiscoverOpportunityTemplate,
  SavedOpportunityRecord,
} from '../types/jevild';

export function DiscoverView({
  opportunities,
  searchQuery,
  onScanOpportunity,
  onOpenProfile,
}: {
  opportunities: SavedOpportunityRecord[];
  searchQuery: string;
  onScanOpportunity: (opp: DiscoverOpportunityTemplate) => void;
  onOpenProfile: () => void;
}) {
  const { user, profile } = useAuth();
  const [tab, setTab] = useState<'relevant' | 'all' | 'internships' | 'full_time'>('relevant');
  const [workFilter, setWorkFilter] = useState<'all' | 'remote' | 'hybrid' | 'onsite'>('all');
  const [savedIds, setSavedIds] = useState<Record<string, boolean>>({});
  const [savingId, setSavingId] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);

  const enriched = DISCOVER_OPPORTUNITIES.map((opp) => ({
    opp,
    relevance: computeProfileRelevance(opp, profile),
  })).sort((a, b) => b.relevance.score - a.relevance.score);

  const q = searchQuery.trim().toLowerCase();

  const filtered = enriched.filter(({ opp, relevance }) => {
    if (tab === 'relevant' && profile && profile.skills.length > 0 && relevance.score === 0) {
      return false;
    }
    if (tab === 'internships' && opp.roleType !== 'internship') return false;
    if (tab === 'full_time' && opp.roleType !== 'full_time') return false;
    if (workFilter !== 'all' && opp.workMode !== workFilter) return false;
    if (
      q &&
      !opp.title.toLowerCase().includes(q) &&
      !opp.company.toLowerCase().includes(q) &&
      !opp.skills.some((s) => s.toLowerCase().includes(q))
    ) {
      return false;
    }
    return true;
  });

  const isAlreadySaved = (opp: DiscoverOpportunityTemplate) =>
    Boolean(savedIds[opp.id]) ||
    opportunities.some(
      (o) =>
        o.title.toLowerCase() === opp.title.toLowerCase() &&
        o.company.toLowerCase() === opp.company.toLowerCase(),
    );

  const handleSave = async (opp: DiscoverOpportunityTemplate) => {
    if (!user || isAlreadySaved(opp)) return;
    setSaveError(null);
    setSavingId(opp.id);
    try {
      await saveOpportunity({
        uid: user.uid,
        title: opp.title,
        company: opp.company,
        roleType: opp.roleType,
        description: opp.description,
        sourceUrl: opp.portalUrl,
        location: opp.location,
        workMode: opp.workMode,
        stipendOrSalary: opp.stipendOrSalary,
        deadline: '',
        riskLevel: 'unverified',
        source: 'discover',
      });
      setSavedIds((prev) => ({ ...prev, [opp.id]: true }));
    } catch (err) {
      setSaveError(
        err instanceof Error ? err.message : 'Unable to save this listing right now.',
      );
    } finally {
      setSavingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-[#111111]">Discover Opportunities</h1>
          <p className="text-sm text-neutral-600 mt-1">
            Official corporate career portal listings matched against your skills and preferences. Always verify role availability directly on the official portal.
          </p>
        </div>
        {(!profile || profile.skills.length === 0) && (
          <button
            type="button"
            onClick={onOpenProfile}
            className="px-4 py-2 text-xs font-medium border border-neutral-300 bg-white text-[#111111] rounded-lg hover:bg-neutral-50 whitespace-nowrap self-start sm:self-auto"
          >
            Add Profile Skills for Matching →
          </button>
        )}
      </div>

      {saveError && (
        <div className="p-3.5 bg-red-50 border border-red-200 rounded-lg text-sm text-red-800 flex items-start gap-2.5">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{saveError}</span>
        </div>
      )}

      {/* Filter Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-1 p-1 bg-neutral-100 rounded-lg">
          {(
            [
              ['relevant', 'Relevant'],
              ['all', 'All Listings'],
              ['internships', 'Internships'],
              ['full_time', 'Full-Time'],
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

        <div className="flex items-center gap-2">
          <label className="text-xs text-neutral-500">Work Mode:</label>
          <select
            value={workFilter}
            onChange={(e) => setWorkFilter(e.target.value as typeof workFilter)}
            className="px-3 py-1.5 text-xs bg-white border border-neutral-300 rounded-lg text-[#111111] focus:outline-none focus:border-[#111111]"
          >
            <option value="all">All Modes</option>
            <option value="remote">Remote</option>
            <option value="hybrid">Hybrid</option>
            <option value="onsite">On-site</option>
          </select>
        </div>
      </div>

      {/* Opportunities List */}
      {filtered.length === 0 ? (
        <div className="bg-white border border-neutral-200 rounded-xl p-8 text-center space-y-3">
          <p className="text-sm text-neutral-600">
            No listings matched your current filter or profile preferences.
          </p>
          <button
            type="button"
            onClick={() => {
              setTab('all');
              setWorkFilter('all');
            }}
            className="px-4 py-2 text-xs font-medium bg-[#111111] text-white rounded-lg"
          >
            Show All Listings
          </button>
        </div>
      ) : (
        <div className="divide-y divide-neutral-200 bg-white border border-neutral-200 rounded-xl overflow-hidden">
          {filtered.map(({ opp, relevance }) => {
            const saved = isAlreadySaved(opp);
            return (
              <div
                key={opp.id}
                className="p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
              >
                <div className="space-y-1.5 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-lg font-bold text-[#111111]">{opp.title}</h2>
                  </div>
                  <div className="text-xs text-neutral-500 flex flex-wrap items-center gap-1.5">
                    <span className="font-semibold text-neutral-800">{opp.company}</span>
                    <span>·</span>
                    <span className="capitalize">{opp.workMode}</span>
                    <span>·</span>
                    <span>{opp.location}</span>
                    <span>·</span>
                    <span className="capitalize">{opp.roleType.replace('_', '-')}</span>
                    <span>·</span>
                    <span>{opp.skills.join(', ')}</span>
                  </div>
                  <p className="text-sm text-neutral-700 leading-relaxed max-w-3xl">
                    {opp.description}
                  </p>
                  <div className="text-xs text-neutral-500">
                    {opp.verificationNote}
                    {relevance.reasons.length > 0 && (
                      <span className="text-emerald-700 font-medium ml-2">
                        · Relevance: {relevance.reasons.join(' · ')}
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <a
                    href={opp.portalUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium bg-white border border-neutral-300 text-[#111111] rounded-lg hover:bg-neutral-50 whitespace-nowrap"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    Official Portal
                  </a>
                  <button
                    type="button"
                    onClick={() => onScanOpportunity(opp)}
                    className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium bg-white border border-neutral-300 text-[#111111] rounded-lg hover:bg-neutral-50 whitespace-nowrap"
                  >
                    <ShieldCheck className="w-3.5 h-3.5" />
                    Scan Text
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSave(opp)}
                    disabled={savingId === opp.id || saved}
                    className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-lg transition-colors whitespace-nowrap ${
                      saved
                        ? 'bg-emerald-700 text-white cursor-default'
                        : 'bg-[#111111] text-white hover:bg-neutral-800'
                    }`}
                  >
                    {saved ? (
                      <>
                        <Check className="w-3.5 h-3.5" />
                        Saved
                      </>
                    ) : (
                      <>
                        <BookmarkPlus className="w-3.5 h-3.5" />
                        {savingId === opp.id ? 'Saving...' : 'Save'}
                      </>
                    )}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
