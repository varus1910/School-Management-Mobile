import { CalendarCheck, CalendarClock, NotebookPen, TriangleAlert } from "lucide-react";
import Welcome from "../components/Welcome";
import Lessons, { type Lesson } from "../components/Lessons";
import { Card, Empty, ErrorBox, Loading, Stat } from "../components/ui";
import { get } from "../lib/api";
import { date, percent, todayOfWeek } from "../lib/format";
import { submittedStatuses } from "../lib/options";
import { useLoad } from "../lib/useLoad";
import { useConfig } from "../store/config";

interface Assignment {
  assignmentId: string;
  title: string;
  subjectName: string;
  finishTime: string;
  status: string | null;
}

interface Attendance {
  totalPresent: number;
  totalAbsent: number;
  percentage: number;
}


export default function StudentHome() {
  const { schoolYear, term } = useConfig();
  const { data, error, loading, reload } = useLoad(async () => {
    const now = new Date();
    // API bài tập lọc theo lớp nên phải biết lớp của học sinh trước
    const myClass = await get<{ classYearId: string; className: string }>("/class-years/my-class", { SchoolYear: schoolYear }).catch(() => null);
    const [schedule, assignments, attendance] = await Promise.all([
      get<Lesson[]>("/schedules/classes/me", { Term: term, SchoolYear: schoolYear }),
      myClass
        ? get<{ items: Assignment[] }>("/assignments/my", { ClassYearId: myClass.classYearId, PageSize: 100 })
        : { items: [] as Assignment[] },
      get<Attendance>("/attendances/student/me", { Month: now.getMonth() + 1, Year: now.getFullYear() }).catch(() => null),
    ]);
    return { schedule, assignments: assignments.items, attendance, className: myClass?.className };
  }, [schoolYear, term]);

  if (error) return <ErrorBox message={error} onRetry={reload} />;
  if (loading || !data) return (
    <>
      <Welcome />
      <Loading />
    </>
  );

  const today = data.schedule.filter((l) => l.dayOfWeek === todayOfWeek());
  const todo = data.assignments
    .filter((a) => !submittedStatuses.includes(a.status ?? ""))
    .sort((a, b) => a.finishTime.localeCompare(b.finishTime));
  const overdue = todo.filter((a) => new Date(a.finishTime) < new Date()).length;
  const { attendance } = data;

  return (
    <div className="space-y-6">
      <Welcome detail={data.className ? `Lớp ${data.className}` : undefined}>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Tiết học hôm nay" value={today.length} icon={CalendarClock} />
        <Stat label="Bài tập cần làm" value={todo.length} icon={NotebookPen} tone="amber" />
        <Stat label="Bài quá hạn" value={overdue} icon={TriangleAlert} tone="rose" />
        <Stat
          label="Chuyên cần tháng này"
          value={attendance && attendance.totalPresent + attendance.totalAbsent > 0 ? percent(attendance.percentage) : "–"}
          hint={attendance ? `${attendance.totalPresent} có mặt · ${attendance.totalAbsent} vắng` : undefined}
          icon={CalendarCheck}
          tone="green"
        />
      </div>
      </Welcome>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card title="Hôm nay bạn học">
          <Lessons lessons={today} empty="Hôm nay không có tiết học" />
        </Card>
        <Card title="Bài tập cần làm">
          {todo.length === 0 ? (
            <Empty text="Bạn đã làm hết bài tập" />
          ) : (
            <ul className="divide-y divide-slate-100">
              {todo.slice(0, 6).map((a) => {
                const late = new Date(a.finishTime) < new Date();
                return (
                  <li key={a.assignmentId} className="flex items-center gap-3 py-3">
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-semibold">{a.title}</span>
                      <span className="block text-xs text-slate-500">{a.subjectName}</span>
                    </span>
                    <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${late ? "bg-rose-50 text-rose-600" : "bg-amber-50 text-amber-700"}`}>
                      {late ? "Quá hạn" : "Hạn"} {date(a.finishTime)}
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>
      </div>
    </div>
  );
}
