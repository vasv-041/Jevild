import { useState } from 'react';
import {
  AlertCircle,
  Check,
  CheckSquare,
  ExternalLink,
  Plus,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import { RiskIndicator } from '../components/RiskBadge';
import { useAuth } from '../context/AuthContext';
import {
  createApplicationRecord,
  deleteOpportunity,
  saveOpportunity,
  updateOpportunity,
} from '../services/firestoreService';
import type {
  ApplicationRecord,
  RoleType,
  SavedOpportunityRecord,
  WorkMode,
} from '../types/jevild';

function isHttpUrl(raw: string): boolean {
  try {
    const parsed = new URL(raw);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export function SavedOpportunitiesView({
  opportunities,
  applications,
  searchQuery,
  onScanText,
  onOpenApplications,
}: {
  opportunities: SavedOpportunityRecord[];
  applications: ApplicationRecord[];
  searchQuery: string;
  onScanText: (content: string, url: string) => void;
  onOpenApplications: () => void;
}) {
  const { user } = useAuth();
  const [filter, setFilter] = useState<'all' | 'low' | 'review' | 'high'>('all');
  const [showAddForm, setShowAddForm] = useState(false);

  // Manual Add Form state
  const [title, setTitle] = useState('');
  const [company, setCompany] = useState('');
  const [roleType, setRoleType] = useState<RoleType>('internship');
  const [workMode, setWorkMode] = useState<WorkMode>('remote');
  const [location, setLocation] = useState('');
  const [deadline, setDeadline] = useState('');
  const [sourceUrl, setSourceUrl] = useState('');
  const [description, setDescription] = useState('');
  const [isAdding, setIsAdding] = useState(false);
  const [trackingId, setTrackingId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [editingDeadlineId, setEditingDeadlineId] = useState<string | null>(null);
  const [deadlineDrafts, setDeadlineDrafts] = useState<Record<string, string>>({});
  const [savedDeadlineId, setSavedDeadlineId] = useState<string | null>(null);

  const trackedOppIds = new Set(applications.map((a) => a.opportunityId));

  const q = searchQuery.trim().toLowerCase();
  const filtered = opportunities.filter((opp) => {
    if (filter === 'low' && opp.riskLevel !== 'low') return false;
    if (
      filter === 'review' &&
      opp.riskLevel !== 'medium' &&
      opp.riskLevel !== 'unverified'
    ) {
      return false;
    }
    if (filter === 'high' && opp.riskLevel !== 'high') return false;
    if (
      q &&
      !opp.title.toLowerCase().includes(q) &&
      !opp.company.toLowerCase().includes(q)
    ) {
      return false;
    }
    return true;
  });

  const handleManualAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !title.trim() || !company.trim()) return;
    setActionError(null);

    const trimmedUrl = sourceUrl.trim();
    if (trimmedUrl && !isHttpUrl(trimmedUrl)) {
      setActionError('Official Source URL must start with http:// or https://.');
      return;
    }

    setIsAdding(true);
    try {
      await saveOpportunity({
        uid: user.uid,
        title: title.trim(),
        company: company.trim(),
        roleType,
        description: description.trim(),
        sourceUrl: trimmedUrl,
        location: location.trim(),
        workMode,
        stipendOrSalary: '',
        deadline: deadline.trim(),
        riskLevel: 'unverified',
        source: 'manual',
      });
      setTitle('');
      setCompany('');
      setLocation('');
      setDeadline('');
      setSourceUrl('');
      setDescription('');
      setShowAddForm(false);
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'Unable to save opportunity right now.',
      );
    } finally {
      setIsAdding(false);
    }
  };

  const handleStartTracking = async (opp: SavedOpportunityRecord) => {
    if (!user || trackedOppIds.has(opp.id)) return;
    setActionError(null);
    setTrackingId(opp.id);
    try {
      await createApplicationRecord({
        uid: user.uid,
        opportunityId: opp.id,
        roleTitle: opp.title,
        company: opp.company,
        status: 'interested',
        notes: '',
        deadline: opp.deadline,
      });
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'Unable to start tracking this application.',
      );
    } finally {
      setTrackingId(null);
    }
  };

  const handleSaveDeadline = async (opp: SavedOpportunityRecord) => {
    setActionError(null);
    setEditingDeadlineId(opp.id);
    try {
      const nextDeadline = (deadlineDrafts[opp.id] ?? opp.deadline).trim();
      await updateOpportunity(opp.id, { deadline: nextDeadline });
      setSavedDeadlineId(opp.id);
      setTimeout(() => setSavedDeadlineId((cur) => (cur === opp.id ? null : cur)), 2000);
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'Failed to update opportunity deadline.',
      );
    } finally {
      setEditingDeadlineId(null);
    }
  };

  const handleDelete = async (oppId: string) => {
    setActionError(null);
    try {
      await deleteOpportunity(oppId);
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'Failed to remove saved opportunity.',
      );
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-[#111111]">Saved Opportunities</h1>
          <p className="text-sm text-neutral-600 mt-1">
            Your bookmarked roles, risk classifications, deadlines, and application entry points.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setShowAddForm((prev) => !prev);
            setActionError(null);
          }}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-medium bg-[#111111] text-white rounded-lg hover:bg-neutral-800 whitespace-nowrap self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          {showAddForm ? 'Close Form' : 'Add Opportunity'}
        </button>
      </div>

      {actionError && (
        <div className="p-3.5 bg-red-50 border border-red-200 rounded-lg text-sm text-red-800 flex items-start gap-2.5">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{actionError}</span>
        </div>
      )}

      {showAddForm && (
        <form
          onSubmit={handleManualAdd}
          className="bg-white border border-neutral-200 rounded-xl p-6 space-y-4"
        >
          <h2 className="text-lg font-bold text-[#111111]">Save New Opportunity</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-neutral-700 mb-1">
                Role Title *
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Software Engineering Intern"
                className="w-full px-3 py-2 text-sm border border-neutral-300 rounded-lg focus:outline-none focus:border-[#111111]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-neutral-700 mb-1">
                Company / Organisation *
              </label>
              <input
                type="text"
                required
                value={company}
                onChange={(e) => setCompany(e.target.value)}
                placeholder="Company Name"
                className="w-full px-3 py-2 text-sm border border-neutral-300 rounded-lg focus:outline-none focus:border-[#111111]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-neutral-700 mb-1">
                Role Type
              </label>
              <select
                value={roleType}
                onChange={(e) => setRoleType(e.target.value as RoleType)}
                className="w-full px-3 py-2 text-sm border border-neutral-300 rounded-lg bg-white"
              >
                <option value="internship">Internship</option>
                <option value="full_time">Full-Time</option>
                <option value="contract">Contract</option>
                <option value="other">Other</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-neutral-700 mb-1">
                Work Mode
              </label>
              <select
                value={workMode}
                onChange={(e) => setWorkMode(e.target.value as WorkMode)}
                className="w-full px-3 py-2 text-sm border border-neutral-300 rounded-lg bg-white"
              >
                <option value="remote">Remote</option>
                <option value="hybrid">Hybrid</option>
                <option value="onsite">On-site</option>
                <option value="unspecified">Unspecified</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-neutral-700 mb-1">
                Location
              </label>
              <input
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="Bengaluru / Remote"
                className="w-full px-3 py-2 text-sm border border-neutral-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-neutral-700 mb-1">
                Application Deadline
              </label>
              <input
                type="date"
                value={deadline}
                onChange={(e) => setDeadline(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-neutral-300 rounded-lg"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-neutral-700 mb-1">
              Official Source URL
            </label>
            <input
              type="url"
              value={sourceUrl}
              onChange={(e) => setSourceUrl(e.target.value)}
              placeholder="https://company.example/careers/role"
              className="w-full px-3 py-2 text-sm border border-neutral-300 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-neutral-700 mb-1">
              Notes / Listing Summary
            </label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Paste key details or notes..."
              className="w-full px-3 py-2 text-sm border border-neutral-300 rounded-lg"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowAddForm(false)}
              className="px-4 py-2 text-xs font-medium border border-neutral-300 rounded-lg text-neutral-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isAdding}
              className="px-4 py-2 text-xs font-medium bg-[#111111] text-white rounded-lg hover:bg-neutral-800 disabled:opacity-60"
            >
              {isAdding ? 'Saving...' : 'Save Opportunity'}
            </button>
          </div>
        </form>
      )}

      {/* Filter Tabs */}
      <div className="flex flex-wrap items-center gap-1 p-1 bg-neutral-100 rounded-lg w-fit">
        {(
          [
            ['all', `All (${opportunities.length})`],
            ['low', 'Low Risk'],
            ['review', 'Needs Review / Unverified'],
            ['high', 'High Risk'],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setFilter(id)}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
              filter === id
                ? 'bg-white text-[#111111] shadow-sm'
                : 'text-neutral-600 hover:text-[#111111]'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Saved List */}
      {filtered.length === 0 ? (
        <div className="bg-white border border-neutral-200 rounded-xl p-8 text-center text-sm text-neutral-500">
          No saved opportunities in this view. Save opportunities from Discover, Safety Centre, or the Chrome Extension.
        </div>
      ) : (
        <div className="divide-y divide-neutral-200 bg-white border border-neutral-200 rounded-xl overflow-hidden">
          {filtered.map((opp) => {
            const isTracked = trackedOppIds.has(opp.id);
            const currentDeadline = deadlineDrafts[opp.id] ?? opp.deadline;
            return (
              <div
                key={opp.id}
                className="p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
              >
                <div className="space-y-2 min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <h2 className="text-lg font-bold text-[#111111]">{opp.title}</h2>
                    <RiskIndicator riskLevel={opp.riskLevel} compact />
                  </div>
                  <div className="text-xs text-neutral-500 flex flex-wrap items-center gap-1.5">
                    <span className="font-medium text-neutral-800">{opp.company}</span>
                    <span>·</span>
                    <span className="capitalize">{opp.roleType.replace('_', '-')}</span>
                    {opp.location && (
                      <>
                        <span>·</span>
                        <span>{opp.location}</span>
                      </>
                    )}
                    <span>·</span>
                    <span className="capitalize">Source: {opp.source.replace('_', ' ')}</span>
                  </div>
                  {opp.description && (
                    <p className="text-sm text-neutral-700 line-clamp-2 max-w-3xl">
                      {opp.description}
                    </p>
                  )}

                  {/* Inline Deadline Quick-Editor */}
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <label className="text-[11px] font-medium text-neutral-500">
                      Deadline:
                    </label>
                    <input
                      type="date"
                      value={currentDeadline}
                      onChange={(e) =>
                        setDeadlineDrafts((prev) => ({
                          ...prev,
                          [opp.id]: e.target.value,
                        }))
                      }
                      className="px-2 py-1 text-xs border border-neutral-300 rounded-md tabular-nums bg-white"
                    />
                    {currentDeadline !== opp.deadline && (
                      <button
                        type="button"
                        onClick={() => handleSaveDeadline(opp)}
                        disabled={editingDeadlineId === opp.id}
                        className="px-2.5 py-1 text-[11px] font-medium bg-[#111111] text-white rounded-md hover:bg-neutral-800"
                      >
                        {editingDeadlineId === opp.id ? 'Saving...' : 'Save Date'}
                      </button>
                    )}
                    {savedDeadlineId === opp.id && (
                      <span className="inline-flex items-center gap-1 text-[11px] text-emerald-700 font-medium">
                        <Check className="w-3 h-3" />
                        Date saved
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  {opp.sourceUrl && isHttpUrl(opp.sourceUrl) && (
                    <a
                      href={opp.sourceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 px-3 py-2 text-xs font-medium border border-neutral-300 rounded-lg text-[#111111] hover:bg-neutral-50"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      Link
                    </a>
                  )}
                  <button
                    type="button"
                    onClick={() =>
                      onScanText(
                        `${opp.title} at ${opp.company}\n${opp.description}`,
                        opp.sourceUrl,
                      )
                    }
                    className="inline-flex items-center gap-1 px-3 py-2 text-xs font-medium border border-neutral-300 rounded-lg text-[#111111] hover:bg-neutral-50"
                  >
                    <ShieldCheck className="w-3.5 h-3.5" />
                    Re-Scan
                  </button>
                  {isTracked ? (
                    <button
                      type="button"
                      onClick={onOpenApplications}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-lg hover:bg-emerald-100 whitespace-nowrap"
                    >
                      <CheckSquare className="w-3.5 h-3.5" />
                      Tracked →
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleStartTracking(opp)}
                      disabled={trackingId === opp.id}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium bg-[#111111] text-white rounded-lg hover:bg-neutral-800 whitespace-nowrap"
                    >
                      <CheckSquare className="w-3.5 h-3.5" />
                      {trackingId === opp.id ? 'Adding...' : 'Track Application'}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => handleDelete(opp.id)}
                    className="p-2 text-neutral-400 hover:text-red-700 transition-colors"
                    title="Remove saved opportunity"
                    aria-label="Remove saved opportunity"
                  >
                    <Trash2 className="w-4 h-4" />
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
