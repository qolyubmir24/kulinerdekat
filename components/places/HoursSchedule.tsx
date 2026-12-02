// Jadwal buka mingguan — PRD F5, DESIGN §3.4. Server component (tanpa state).
import { buildWeeklySchedule, summarizeDay } from "@/lib/hours/schedule";
import type { PlaceHours } from "@/lib/hours/schedule";

export interface HoursScheduleProps {
  hours: PlaceHours | null;
}

export function HoursSchedule({ hours }: HoursScheduleProps) {
  if (!hours) {
    return (
      <p className="rounded-md border border-border bg-surface px-3 py-2 text-sm text-muted">
        Jadwal buka belum tersedia untuk tempat ini.
      </p>
    );
  }

  const schedule = buildWeeklySchedule(hours);

  return (
    <dl className="divide-y divide-border rounded-md border border-border">
      {schedule.map((day) => {
        const summary = summarizeDay(day);
        const closed = day.ranges.length === 0;
        return (
          <div
            key={day.day}
            className="flex items-baseline justify-between gap-4 px-3 py-2 text-sm"
          >
            <dt className="font-medium">{day.label}</dt>
            <dd
              className={`tabular-nums ${closed ? "text-muted" : "text-text"}`}
            >
              {summary}
            </dd>
          </div>
        );
      })}
    </dl>
  );
}
