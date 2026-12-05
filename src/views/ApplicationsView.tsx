import { useState } from 'react';
import { AlertCircle, Check, Lock, Trash2 } from 'lucide-react';
import {
  deleteApplicationRecord,
  updateApplicationRecord,
} from '../services/firestoreService';
import type {
  ApplicationRecord,
  ApplicationStatus,
  SavedOpportunityRecord,
} from '../types/jevild';

const STATUS_ORDER: { id: ApplicationStatus; label: string }[] = [
  { id: 'discovered', label: 'Discovered' },
  { id: 'interested', label: 'Interested' },
  { id: 'applied', label: 'Applied' },
  { id: 'assessment', label: 'Assessment' },
  { id: 'interview', label: 'Interview' },
  { id: 'selected', label: 'Selected' },
  { id: 'rejected', label: 'Rejected' },
];

export function ApplicationsView({
  applications,
  opportunities,
  searchQuery,
  onOpenSaved,
}: {
  applications: ApplicationRecord[];
  opportunities: SavedOpportunityRecord[];
  searchQuery: string;
  onOpenSaved: () => void;
}) {
  const [statusFilter, setStatusFilter] = useState<'all' | ApplicationStatus>('all');
  const [editingNotes, setEditingNotes] = useState<Record<string, string>>({});
  const [editingDeadlines, setEditingDeadlines] = useState<Record<string, string>>({});
  const [savingId, setSavingId] = useState<string | null>(null);
  const [savedToastId, setSavedToastId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const oppMap = new Map(opportunities.map((o) => [o.id, o]));

  const q = searchQuery.trim().toLowerCase();
  const filtered = applications.filter((app) => {
    if (statusFilter !== 'all' && app.status !== statusFilter) return false;
    if (
      q &&
      !app.roleTitle.toLowerCase().includes(q) &&
      !app.company.toLowerCase().includes(q)
    ) {
      return false;
    }
    return true;
  });

  const handleStatusChange = async (
    app: ApplicationRecord,
    nextStatus: ApplicationStatus,
  ) => {
    setActionError(null);
    setSavingId(app.id);
    try {
      await updateApplicationRecord({
        applicationId: app.id,
        existingStatus: app.status,
        updates: { status: nextStatus },
      });
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'Unable to update application status.',
      );
    } finally {
      setSavingId(null);
    }
  };

  const handleSaveDetails = async (app: ApplicationRecord) => {
    setActionError(null);
    setSavingId(app.id);
    try {
      await updateApplicationRecord({
        applicationId: app.id,
        existingStatus: app.status,
        updates: {
          notes: editingNotes[app.id] ?? app.notes,
          deadline: editingDeadlines[app.id] ?? app.deadline,
        },
      });
      setSavedToastId(app.id);
      setTimeout(() => setSavedToastId((cur) => (cur === app.id ? null : cur)), 2000);
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'Unable to save notes or deadline.',
      );
    } finally {
      setSavingId(null);
    }
  };

  const handleDelete = async (applicationId: string) => {
    setActionError(null);
    try {
      await deleteApplicationRecord(applicationId);
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'Unable to delete application record.',
      );
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-[#111111]">Application Tracker</h1>
          <p className="text-sm text-neutral-600 mt-1">
            Organise progress from discovery to final decision across your saved opportunities.
          </p>
        </div>
        <button
          type="button"
          onClick={onOpenSaved}
          className="px-4 py-2 text-xs font-medium bg-white border border-neutral-300 text-[#111111] rounded-lg hover:bg-neutral-50 whitespace-nowrap self-start sm:self-auto"
        >
          Track from Saved Opportunities →
        </button>
      </div>

      {actionError && (
        <div className="p-3.5 bg-red-50 border border-red-200 rounded-lg text-sm text-red-800 flex items-start gap-2.5">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{actionError}</span>
        </div>
      )}

      {/* Status Filter Bar */}
      <div className="flex flex-wrap items-center gap-1 p-1 bg-neutral-100 rounded-lg w-fit">
        <button
          type="button"
          onClick={() => setStatusFilter('all')}
          className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
            statusFilter === 'all'
              ? 'bg-white text-[#111111] shadow-sm'
              : 'text-neutral-600 hover:text-[#111111]'
          }`}
        >
          All ({applications.length})
        </button>
        {STATUS_ORDER.map((st) => {
          const count = applications.filter((a) => a.status === st.id).length;
          return (
            <button
              key={st.id}
              type="button"
              onClick={() => setStatusFilter(st.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                statusFilter === st.id
                  ? 'bg-white text-[#111111] shadow-sm'
                  : 'text-neutral-600 hover:text-[#111111]'
              }`}
            >
              {st.label} ({count})
            </button>
          );
        })}
      </div>

      {filtered.length === 0 ? (
        <div className="bg-white border border-neutral-200 rounded-xl p-8 text-center space-y-3">
          <p className="text-sm text-neutral-600">
            No applications match this filter yet. Open Saved Opportunities and click “Track Application” on any role.
          </p>
          <button
            type="button"
            onClick={onOpenSaved}
            className="px-4 py-2 text-xs font-medium bg-[#111111] text-white rounded-lg"
          >
            Go to Saved Opportunities
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((app) => {
            const isTerminal =
              app.status === 'selected' || app.status === 'rejected';
            const linkedOpp = oppMap.get(app.opportunityId);
            const currentNotes = editingNotes[app.id] ?? app.notes;
            const currentDeadline = editingDeadlines[app.id] ?? app.deadline;

            return (
              <div
                key={app.id}
                className="bg-white border border-neutral-200 rounded-xl p-6 space-y-4"
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                  <div>
                    <h2 className="text-lg font-bold text-[#111111]">
                      {app.roleTitle}
                    </h2>
                    <div className="text-xs text-neutral-500 mt-0.5 flex flex-wrap items-center gap-1.5">
                      <span className="font-medium text-neutral-800">
                        {app.company}
                      </span>
                      {linkedOpp && (
                        <>
                          <span>·</span>
                          <span className="capitalize">
                            Risk: {linkedOpp.riskLevel}
                          </span>
                        </>
                      )}
                      {app.appliedAt && (
                        <>
                          <span>·</span>
                          <span className="tabular-nums">
                            Applied {app.appliedAt}
                          </span>
                        </>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {isTerminal ? (
                      <span
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border ${
                          app.status === 'selected'
                            ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                            : 'bg-red-50 text-red-800 border-red-200'
                        }`}
                      >
                        <Lock className="w-3.5 h-3.5" />
                        <span className="capitalize">{app.status} (Final)</span>
                      </span>
                    ) : (
                      <select
                        value={app.status}
                        disabled={savingId === app.id}
                        onChange={(e) =>
                          handleStatusChange(
                            app,
                            e.target.value as ApplicationStatus,
                          )
                        }
                        className="px-3 py-1.5 text-xs font-medium bg-white border border-neutral-300 rounded-lg text-[#111111] focus:outline-none focus:border-[#111111]"
                      >
                        {STATUS_ORDER.map((s) => (
                          <option key={s.id} value={s.id}>
                            {s.label}
                          </option>
                        ))}
                      </select>
                    )}

                    <button
                      type="button"
                      onClick={() => handleDelete(app.id)}
                      className="p-2 text-neutral-400 hover:text-red-700 transition-colors"
                      title="Delete application record"
                      aria-label="Delete application record"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Progress Stepper (Visual Timeline) */}
                <div className="grid grid-cols-3 sm:grid-cols-6 gap-2 pt-1">
                  {STATUS_ORDER.slice(0, 6).map((step, index) => {
                    const currentIndex = STATUS_ORDER.findIndex(
                      (s) => s.id === app.status,
                    );
                    const reached =
                      app.status !== 'rejected' && currentIndex >= index;
                    return (
                      <div
                        key={step.id}
                        className={`px-2.5 py-1.5 rounded border text-[11px] font-medium text-center ${
                          reached
                            ? 'bg-[#111111] text-white border-[#111111]'
                            : 'bg-neutral-50 text-neutral-500 border-neutral-200'
                        }`}
                      >
                        {step.label}
                      </div>
                    );
                  })}
                </div>

                {/* Notes & Deadline Editor */}
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 pt-2 border-t border-neutral-100">
                  <div className="sm:col-span-3">
                    <label className="block text-[11px] font-medium text-neutral-500 mb-1">
                      Deadline
                    </label>
                    <input
                      type="date"
                      value={currentDeadline}
                      onChange={(e) =>
                        setEditingDeadlines((prev) => ({
                          ...prev,
                          [app.id]: e.target.value,
                        }))
                      }
                      className="w-full px-3 py-1.5 text-xs border border-neutral-300 rounded-lg tabular-nums"
                    />
                  </div>
                  <div className="sm:col-span-7">
                    <label className="block text-[11px] font-medium text-neutral-500 mb-1">
                      Application Notes
                    </label>
                    <input
                      type="text"
                      value={currentNotes}
                      onChange={(e) =>
                        setEditingNotes((prev) => ({
                          ...prev,
                          [app.id]: e.target.value,
                        }))
                      }
                      placeholder="Recruiter follow-up dates, interview topics, or verification notes..."
                      className="w-full px-3 py-1.5 text-xs border border-neutral-300 rounded-lg"
                    />
                  </div>
                  <div className="sm:col-span-2 flex items-end">
                    <button
                      type="button"
                      onClick={() => handleSaveDetails(app)}
                      disabled={savingId === app.id}
                      className="w-full inline-flex items-center justify-center gap-1 px-3 py-1.5 text-xs font-medium bg-neutral-900 text-white rounded-lg hover:bg-neutral-800 whitespace-nowrap"
                    >
                      {savedToastId === app.id ? (
                        <>
                          <Check className="w-3.5 h-3.5" />
                          Saved
                        </>
                      ) : (
                        'Save Notes'
                      )}
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
