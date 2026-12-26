import { Trash2 } from "lucide-react";
import { dayNames, hm, todayOfWeek } from "../lib/format";
import { Empty } from "./ui";

export interface WeekLesson {
  scheduleDetailId: string;
  dayOfWeek: number;
  startTime: string;
  finishTime: string;
  subjectName: string;
  timeRange?: string;
  teacherName?: string;
  className?: string;
  roomName?: string;
}

const colors = [
  "border-blue-500 bg-blue-50",
  "border-violet-500 bg-violet-50",
  "border-teal-500 bg-teal-50",
  "border-orange-500 bg-orange-50",
  "border-rose-500 bg-rose-50",
  "border-amber-500 bg-amber-50",
];

const colorOf = (name: string) => colors[[...name].reduce((sum, c) => sum + c.charCodeAt(0), 0) % colors.length];

/** Thời khoá biểu dạng cột theo thứ */
export default function WeekGrid<T extends WeekLesson>({ lessons, onDelete }: { lessons: T[]; onDelete?: (lesson: T) => void }) {
  if (lessons.length === 0) return <Empty text="Chưa có tiết học nào" />;
  // Chủ nhật backend trả 0 hoặc 7 đều coi là 7
  const day = (l: T) => l.dayOfWeek || 7;
  const days = [1, 2, 3, 4, 5, 6, 7].filter((d) => d <= 6 || lessons.some((l) => day(l) === d));
  return (
    <div className="overflow-x-auto pb-2">
      <div className="grid gap-2" style={{ gridTemplateColumns: `repeat(${days.length}, minmax(130px, 1fr))` }}>
        {days.map((d) => (
          <div key={d} className="space-y-2">
            <p className={`rounded-lg py-1.5 text-center text-xs font-bold ${d === todayOfWeek() ? "bg-brand-600 text-white" : "bg-slate-100 text-slate-600"}`}>{dayNames[d]}</p>
            {lessons
              .filter((l) => day(l) === d)
              .sort((a, b) => a.startTime.localeCompare(b.startTime))
              .map((l) => (
                <div key={l.scheduleDetailId} className={`group relative rounded-xl border-l-4 p-2.5 ${colorOf(l.subjectName)}`}>
                  <p className="text-[11px] font-semibold text-slate-500">
                    {hm(l.startTime)} – {hm(l.finishTime)}
                  </p>
                  <p className="text-sm font-semibold text-slate-800">{l.subjectName}</p>
                  <p className="text-xs text-slate-500">{[l.className, l.teacherName, l.roomName].filter(Boolean).join(" · ")}</p>
                  {onDelete && (
                    <button onClick={() => onDelete(l)} aria-label="Xoá tiết" className="absolute top-1.5 right-1.5 rounded p-1 text-rose-500 opacity-0 group-hover:opacity-100 focus:opacity-100">
                      <Trash2 size={14} />
                    </button>
                  )}
                </div>
              ))}
          </div>
        ))}
      </div>
    </div>
  );
}
