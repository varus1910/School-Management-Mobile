import { Building2, CalendarClock, Star, Users } from "lucide-react";
import Welcome from "../components/Welcome";
import Lessons, { type Lesson } from "../components/Lessons";
import { Card, Empty, ErrorBox, Loading, Stat } from "../components/ui";
import { get } from "../lib/api";
import { todayOfWeek } from "../lib/format";
import { useLoad } from "../lib/useLoad";
import { useConfig } from "../store/config";

interface ClassSummary {
  classYearId: string;
  className: string;
  grade: number;
  studentCount: number;
}

export default function TeacherHome() {
  const { schoolYear, term } = useConfig();
  const { data, error, loading, reload } = useLoad(async () => {
    const [homeroom, classes, schedule] = await Promise.all([
      // Giáo viên không chủ nhiệm lớp nào thì API báo lỗi, coi như không có
      get<ClassSummary>("/class-years/homeroom", { SchoolYear: schoolYear }).catch(() => null),
      get<ClassSummary[] | { items: ClassSummary[] }>("/class-years/teaching", { SchoolYear: schoolYear }),
      get<Lesson[]>("/schedules/teacher/me", { Term: term, SchoolYear: schoolYear }),
    ]);
    return { homeroom, classes: Array.isArray(classes) ? classes : classes.items, schedule };
  }, [schoolYear, term]);

  if (error) return <ErrorBox message={error} onRetry={reload} />;
  if (loading || !data) return (
    <>
      <Welcome />
      <Loading />
    </>
  );

  const today = data.schedule.filter((l) => l.dayOfWeek === todayOfWeek());

  return (
    <div className="space-y-6">
      <Welcome detail={data.homeroom ? `Chủ nhiệm lớp ${data.homeroom.className}` : `Dạy ${data.classes.length} lớp`}>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Tiết dạy hôm nay" value={today.length} icon={CalendarClock} />
        <Stat label="Tiết dạy mỗi tuần" value={data.schedule.length} icon={CalendarClock} />
        <Stat label="Lớp giảng dạy" value={data.classes.length} icon={Building2} />
        <Stat
          label="Lớp chủ nhiệm"
          value={data.homeroom?.className ?? "–"}
          hint={data.homeroom ? `${data.homeroom.studentCount} học sinh` : "Không chủ nhiệm"}
          icon={Star}
          tone="amber"
        />
      </div>
      </Welcome>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card title="Lịch dạy hôm nay">
          <Lessons lessons={today} empty="Hôm nay bạn không có tiết dạy" />
        </Card>
        <Card title="Lớp giảng dạy">
          {data.classes.length === 0 ? (
            <Empty text="Chưa được phân công lớp" />
          ) : (
            <ul className="divide-y divide-slate-100">
              {data.classes.map((c) => (
                <li key={c.classYearId} className="flex items-center gap-3 py-3">
                  <span className="rounded-lg bg-brand-50 p-2 text-brand-600">
                    <Building2 size={18} />
                  </span>
                  <span className="flex-1">
                    <span className="block text-sm font-semibold">Lớp {c.className}</span>
                    <span className="block text-xs text-slate-500">Khối {c.grade}</span>
                  </span>
                  <span className="flex items-center gap-1.5 text-sm text-slate-500">
                    <Users size={15} /> {c.studentCount}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </div>
  );
}
