import { CalendarCheck, CalendarClock, CreditCard } from "lucide-react";
import { useState } from "react";
import Welcome from "../components/Welcome";
import Lessons, { type Lesson } from "../components/Lessons";
import { Avatar, Card, Empty, ErrorBox, Loading, Stat } from "../components/ui";
import { get } from "../lib/api";
import { money, percent, todayOfWeek } from "../lib/format";
import { useLoad } from "../lib/useLoad";
import { useConfig } from "../store/config";

interface Child {
  studentId: string;
  fullName?: string;
  avatarUrl?: string;
  className?: string;
}

interface Fee {
  id: string;
  reason: string;
  amountDue: number;
  amountPaid: number;
}

function Overview({ child }: { child: Child }) {
  const { schoolYear, term } = useConfig();
  const { data, error, loading, reload } = useLoad(async () => {
    const base = `/parents/children/${child.studentId}`;
    const now = new Date();
    const [schedule, attendance, fees] = await Promise.all([
      get<Lesson[]>(`${base}/schedule`, { Term: term, SchoolYear: schoolYear }),
      get<{ totalPresent: number; totalAbsent: number; percentage: number }>(`${base}/attendance`, {
        month: now.getMonth() + 1,
        year: now.getFullYear(),
      }).catch(() => null),
      get<{ items: Fee[] }>(`${base}/fees`, { schoolYear, pageSize: 100 }),
    ]);
    return { schedule, attendance, unpaid: fees.items.filter((f) => f.amountPaid < f.amountDue) };
  }, [child.studentId, schoolYear, term]);

  if (error) return <ErrorBox message={error} onRetry={reload} />;
  if (loading || !data) return <Loading />;

  const today = data.schedule.filter((l) => l.dayOfWeek === todayOfWeek());
  const owed = data.unpaid.reduce((sum, f) => sum + f.amountDue - f.amountPaid, 0);
  const { attendance } = data;

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-3">
        <Stat label="Tiết học hôm nay" value={today.length} icon={CalendarClock} />
        <Stat
          label="Chuyên cần tháng này"
          value={attendance && attendance.totalPresent + attendance.totalAbsent > 0 ? percent(attendance.percentage) : "–"}
          hint={attendance ? `${attendance.totalPresent} có mặt · ${attendance.totalAbsent} vắng` : undefined}
          icon={CalendarCheck}
          tone="green"
        />
        <Stat label="Học phí còn nợ" value={money(owed)} hint={`${data.unpaid.length} khoản chưa đóng`} icon={CreditCard} tone="rose" />
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        <Card title="Lịch học hôm nay">
          <Lessons lessons={today} empty="Hôm nay không có tiết học" />
        </Card>
        <Card title="Khoản chưa đóng">
          {data.unpaid.length === 0 ? (
            <Empty text="Không còn khoản nợ" />
          ) : (
            <ul className="divide-y divide-slate-100">
              {data.unpaid.map((f) => (
                <li key={f.id} className="flex items-center gap-3 py-3 text-sm">
                  <span className="flex-1">{f.reason}</span>
                  <b className="text-rose-600">{money(f.amountDue - f.amountPaid)}</b>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </div>
  );
}

export default function ParentHome() {
  const [selected, setSelected] = useState<string>();
  const { data: children, error, loading, reload } = useLoad(() => get<Child[]>("/parents/me/children"), []);

  if (error) return <ErrorBox message={error} onRetry={reload} />;
  if (loading || !children) return <Loading />;
  if (children.length === 0) return <Empty text="Tài khoản chưa được liên kết với học sinh nào. Hãy liên hệ nhà trường." />;

  const child = children.find((c) => c.studentId === selected) ?? children[0];

  return (
    <div className="space-y-6">
      <Welcome
        detail={`Đang xem: ${child.fullName ?? "con"}`}
        aside={
          <div className="flex flex-wrap gap-2" role="group" aria-label="Chọn con">
            {children.map((c) => (
              <button
                key={c.studentId}
                onClick={() => setSelected(c.studentId)}
                aria-pressed={c.studentId === child.studentId}
                className={`flex items-center gap-3 rounded-2xl py-2 pr-5 pl-2 text-left transition ${
                  c.studentId === child.studentId ? "bg-white text-slate-900 shadow-lg" : "bg-white/10 text-white ring-1 ring-white/20 hover:bg-white/20"
                }`}
              >
                <Avatar name={c.fullName ?? "?"} url={c.avatarUrl} />
                <span>
                  <span className="block text-sm font-semibold">{c.fullName}</span>
                  <span className={`block text-xs ${c.studentId === child.studentId ? "text-slate-500" : "text-brand-100"}`}>Lớp {c.className ?? "–"}</span>
                </span>
              </button>
            ))}
          </div>
        }
      />
      <Overview key={child.studentId} child={child} />
    </div>
  );
}
