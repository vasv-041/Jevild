import { useState } from 'react';
import { Calendar as CalendarIcon, ChevronLeft, ChevronRight } from 'lucide-react';
import type {
  ApplicationRecord,
  SavedOpportunityRecord,
} from '../types/jevild';

interface DeadlineEvent {
  id: string;
  date: string;
  title: string;
  company: string;
  kind: string;
}

export function CalendarView({
  opportunities,
  applications,
}: {
  opportunities: SavedOpportunityRecord[];
  applications: ApplicationRecord[];
}) {
  const now = new Date();
  const [viewYear, setViewYear] = useState(now.getFullYear());
  const [viewMonth, setViewMonth] = useState(now.getMonth());

  const events: DeadlineEvent[] = [
    ...opportunities
      .filter((o) => /^\d{4}-\d{2}-\d{2}$/.test(o.deadline))
      .map((o) => ({
        id: `opp-${o.id}`,
        date: o.deadline,
        title: o.title,
        company: o.company,
        kind: 'Saved Opportunity',
      })),
    ...applications
      .filter((a) => /^\d{4}-\d{2}-\d{2}$/.test(a.deadline))
      .map((a) => ({
        id: `app-${a.id}`,
        date: a.deadline,
        title: a.roleTitle,
        company: a.company,
        kind: `Application (${a.status})`,
      })),
  ].sort((a, b) => a.date.localeCompare(b.date));

  const firstDayOfMonth = new Date(viewYear, viewMonth, 1).getDay();
  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
  const monthLabel = new Date(viewYear, viewMonth, 1).toLocaleDateString(
    undefined,
    { month: 'long', year: 'numeric' },
  );

  const prevMonth = () => {
    if (viewMonth === 0) {
      setViewMonth(11);
      setViewYear((y) => y - 1);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const nextMonth = () => {
    if (viewMonth === 11) {
      setViewMonth(0);
      setViewYear((y) => y + 1);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const todayIso = now.toISOString().slice(0, 10);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-[#111111]">Calendar & Deadlines</h1>
        <p className="text-sm text-neutral-600 mt-1">
          Track submission cutoffs across your saved opportunities and active applications.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Month Grid */}
        <section className="lg:col-span-8 bg-white border border-neutral-200 rounded-xl p-6">
          <div className="flex items-center justify-between mb-5">
            <h2 className="text-lg font-bold text-[#111111]">{monthLabel}</h2>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={prevMonth}
                className="p-2 border border-neutral-200 rounded-lg hover:bg-neutral-50"
                aria-label="Previous month"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={nextMonth}
                className="p-2 border border-neutral-200 rounded-lg hover:bg-neutral-50"
                aria-label="Next month"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-7 text-center text-xs font-medium text-neutral-500 mb-2">
            {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
              <div key={d} className="py-1.5">
                {d}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1.5">
            {Array.from({ length: firstDayOfMonth }).map((_, idx) => (
              <div key={`empty-${idx}`} className="h-20 bg-neutral-50/50 rounded-lg" />
            ))}
            {Array.from({ length: daysInMonth }).map((_, idx) => {
              const day = idx + 1;
              const iso = `${viewYear}-${String(viewMonth + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
              const dayEvents = events.filter((e) => e.date === iso);
              const isToday = iso === todayIso;

              return (
                <div
                  key={iso}
                  className={`h-20 p-1.5 rounded-lg border text-left overflow-hidden ${
                    isToday
                      ? 'border-[#111111] bg-neutral-50'
                      : 'border-neutral-200 bg-white'
                  }`}
                >
                  <div
                    className={`text-xs font-medium tabular-nums ${
                      isToday ? 'text-[#111111] font-bold' : 'text-neutral-600'
                    }`}
                  >
                    {day}
                  </div>
                  <div className="mt-1 space-y-0.5">
                    {dayEvents.slice(0, 2).map((ev) => (
                      <div
                        key={ev.id}
                        title={`${ev.title} — ${ev.company}`}
                        className="text-[10px] px-1 py-0.5 rounded bg-[#111111] text-white truncate"
                      >
                        {ev.title}
                      </div>
                    ))}
                    {dayEvents.length > 2 && (
                      <div className="text-[10px] text-neutral-500">
                        +{dayEvents.length - 2} more
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Chronological Deadlines Agenda */}
        <section className="lg:col-span-4 bg-white border border-neutral-200 rounded-xl p-6 space-y-4">
          <div className="flex items-center gap-2">
            <CalendarIcon className="w-4 h-4 text-[#111111]" />
            <h2 className="text-lg font-bold text-[#111111]">Deadline Schedule</h2>
          </div>

          {events.length === 0 ? (
            <p className="text-sm text-neutral-500">
              No deadlines recorded yet. Add a target date to any saved opportunity or application.
            </p>
          ) : (
            <div className="divide-y divide-neutral-200">
              {events.map((ev) => {
                const isPast = ev.date < todayIso;
                return (
                  <div key={ev.id} className="py-3 first:pt-0 last:pb-0">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-mono font-medium tabular-nums text-[#111111]">
                        {ev.date}
                      </span>
                      <span
                        className={`text-[11px] font-medium ${
                          isPast ? 'text-red-700' : 'text-emerald-700'
                        }`}
                      >
                        {isPast ? 'Past due' : 'Upcoming'}
                      </span>
                    </div>
                    <div className="text-sm font-semibold text-[#111111] mt-1">
                      {ev.title}
                    </div>
                    <div className="text-xs text-neutral-500">
                      {ev.company} · {ev.kind}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
