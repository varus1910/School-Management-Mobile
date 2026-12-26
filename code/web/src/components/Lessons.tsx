import { Empty } from "./ui";

export interface Lesson {
  scheduleDetailId: string;
  subjectName: string;
  dayOfWeek: number;
  startTime: string;
  timeRange: string;
  teacherName?: string;
  className?: string;
  roomName?: string;
}

export default function Lessons({ lessons, empty }: { lessons: Lesson[]; empty: string }) {
  if (lessons.length === 0) return <Empty text={empty} />;
  return (
    <ul className="space-y-2">
      {[...lessons]
        .sort((a, b) => a.startTime.localeCompare(b.startTime))
        .map((l) => (
          <li key={l.scheduleDetailId} className="flex items-center gap-4 rounded-xl border-l-4 border-brand-600 bg-brand-50/60 px-4 py-3">
            <span className="w-28 shrink-0 text-sm font-semibold text-brand-700">{l.timeRange}</span>
            <span className="min-w-0">
              <span className="block truncate text-sm font-semibold text-slate-800">{l.subjectName}</span>
              <span className="block truncate text-xs text-slate-500">
                {[l.className && `Lớp ${l.className}`, l.teacherName, l.roomName].filter(Boolean).join(" · ")}
              </span>
            </span>
          </li>
        ))}
    </ul>
  );
}
