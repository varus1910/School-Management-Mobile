import { BookOpen, Building2, CreditCard, FileText, GraduationCap, Megaphone, NotebookPen, Printer, UserRound } from "lucide-react";
import bannerAi from "../assets/banner-ai.png";
import bannerClasses from "../assets/banner-classes.png";
import bannerFees from "../assets/banner-fees.png";
import bannerOverview from "../assets/banner-overview.png";
import Banner, { type Slide } from "../components/Banner";
import { Button } from "../components/kit";
import { Card, Empty, ErrorBox, Loading, Meter, Stat } from "../components/ui";
import { get } from "../lib/api";
import { dateTime, money, percent } from "../lib/format";
import { useLoad } from "../lib/useLoad";
import { useAuth } from "../store/auth";
import { useConfig } from "../store/config";

interface Stats {
  totalStudents: number;
  totalTeachers: number;
  totalClasses: number;
  totalSubjects: number;
  finance: { totalExpectedRevenue: number; totalCollectedRevenue: number; studentsWithOverdueFees: number };
  attendance: { overallAttendanceRate: number; topAbsentClasses: { className: string; attendanceRate: number }[] };
  academic: { assignmentCompletionRate: number; gradeDistribution: { gradeLabel: string; count: number }[] };
  recentActivities: { description: string; time: string; type: string }[];
}

const activityIcons: Record<string, typeof FileText> = {
  Payment: CreditCard,
  Submission: FileText,
  Assignment: NotebookPen,
  Event: Megaphone,
};

export default function AdminHome() {
  const schoolYear = useConfig((s) => s.schoolYear);
  const name = useAuth((s) => s.user?.fullName);
  const { data, error, loading, reload } = useLoad(() => get<Stats>("/dashboard/stats", { schoolYear }), [schoolYear]);

  if (error) return <ErrorBox message={error} onRetry={reload} />;
  if (loading || !data) return <Loading />;

  const { finance, attendance, academic } = data;
  const collected = finance.totalExpectedRevenue ? (finance.totalCollectedRevenue / finance.totalExpectedRevenue) * 100 : 0;
  const maxGrade = Math.max(1, ...academic.gradeDistribution.map((g) => g.count));

  const slides: Slide[] = [
    { theme: "blue", tag: "Tổng quan", title: `Chào ${name}`, text: `Năm học ${schoolYear} – ${schoolYear + 1}: ${data.totalStudents} học sinh và ${data.totalTeachers} giáo viên đang hoạt động.`, image: bannerOverview, to: "users", action: "Quản lý người dùng" },
    { theme: "teal", tag: "Đào tạo", title: `${data.totalClasses} lớp học, ${data.totalSubjects} môn học`, text: "Sắp xếp lớp, môn học, lịch học và lịch thi cho cả trường.", image: bannerClasses, to: "classes", action: "Xem lớp học" },
    { theme: "orange", tag: "Học phí", title: `Đã thu ${percent(collected)} học phí`, text: `${money(finance.totalCollectedRevenue)} trên tổng ${money(finance.totalExpectedRevenue)}. ${finance.studentsWithOverdueFees} học sinh đang nợ quá hạn.`, image: bannerFees, to: "fees", action: "Xem học phí" },
    { theme: "violet", tag: "Trợ lý AI", title: "Hỏi dữ liệu trường bằng tiếng Việt", text: "Tra cứu học sinh, giáo viên, lớp học mà không cần mở từng trang.", image: bannerAi, to: "ai", action: "Mở trợ lý" },
  ];

  return (
    <div className="space-y-6">
      <div className="print:hidden">
        <Banner slides={slides} />
      </div>
      <div className="flex justify-end print:hidden">
        <Button variant="soft" icon={Printer} onClick={() => window.print()}>
          Tạo báo cáo PDF
        </Button>
      </div>
      <h2 className="hidden text-xl font-bold print:block">
        Báo cáo tổng quan năm học {schoolYear} – {schoolYear + 1}
      </h2>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Học sinh" value={data.totalStudents} icon={GraduationCap} />
        <Stat label="Giáo viên" value={data.totalTeachers} icon={UserRound} tone="violet" />
        <Stat label="Lớp học" value={data.totalClasses} icon={Building2} tone="teal" />
        <Stat label="Môn học" value={data.totalSubjects} icon={BookOpen} tone="orange" />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card title="Học phí" className="lg:col-span-2">
          <p className="text-3xl font-bold text-slate-900">{money(finance.totalCollectedRevenue)}</p>
          <p className="mb-5 text-sm text-slate-500">đã thu trên tổng {money(finance.totalExpectedRevenue)}</p>
          <Meter label="Tỷ lệ đã thu" value={collected} detail={percent(collected)} />
          <p className="mt-4 text-sm text-slate-500">
            <b className="text-rose-600">{finance.studentsWithOverdueFees}</b> học sinh đang nợ phí quá hạn
          </p>
        </Card>
        <Card title="Hiệu suất">
          <div className="space-y-5">
            <Meter label="Chuyên cần" value={attendance.overallAttendanceRate} detail={percent(attendance.overallAttendanceRate)} />
            <Meter label="Bài tập hoàn thành" value={academic.assignmentCompletionRate} detail={percent(academic.assignmentCompletionRate)} />
          </div>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card title="Phân bố điểm">
          {academic.gradeDistribution.length === 0 ? (
            <Empty text="Chưa có dữ liệu điểm" />
          ) : (
            <div className="flex h-48 items-end gap-4">
              {academic.gradeDistribution.map((g) => (
                <div key={g.gradeLabel} className="flex h-full flex-1 flex-col items-center justify-end gap-2" title={`${g.gradeLabel}: ${g.count}`}>
                  <span className="text-xs font-semibold text-slate-700">{g.count}</span>
                  <div className="w-full max-w-14 rounded-t bg-brand-600" style={{ height: `${(g.count / maxGrade) * 75}%` }} />
                  <span className="text-center text-xs text-slate-500">{g.gradeLabel}</span>
                </div>
              ))}
            </div>
          )}
        </Card>
        <Card title="Lớp vắng nhiều">
          {attendance.topAbsentClasses.length === 0 ? (
            <Empty text="Chưa có dữ liệu điểm danh" />
          ) : (
            <div className="space-y-4">
              {attendance.topAbsentClasses.map((c) => (
                <Meter key={c.className} label={`Lớp ${c.className}`} value={c.attendanceRate} detail={`${percent(c.attendanceRate)} chuyên cần`} />
              ))}
            </div>
          )}
        </Card>
      </div>

      <Card title="Hoạt động gần đây">
        {data.recentActivities.length === 0 ? (
          <Empty text="Chưa có hoạt động" />
        ) : (
          <ul className="divide-y divide-slate-100">
            {data.recentActivities.map((a, i) => {
              const Icon = activityIcons[a.type] ?? FileText;
              return (
                <li key={i} className="flex items-center gap-3 py-3">
                  <span className="rounded-lg bg-brand-50 p-2 text-brand-600">
                    <Icon size={18} />
                  </span>
                  <span className="min-w-0 flex-1 text-sm text-slate-700">{a.description}</span>
                  <time className="text-xs text-slate-400">{dateTime(a.time)}</time>
                </li>
              );
            })}
          </ul>
        )}
      </Card>
    </div>
  );
}
