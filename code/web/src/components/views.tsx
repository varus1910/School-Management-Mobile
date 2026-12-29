import { colorByName } from "./theme";
// Các màn hình chỉ xem, dùng chung cho học sinh và phụ huynh (khác nhau ở hàm tải dữ liệu)
import { BadgeCheck, CalendarCheck, ClipboardList, Clock3, DoorOpen, FileClock, GraduationCap, Paperclip, UserRound, Wallet } from "lucide-react";
import { useState, type ReactNode } from "react";
import { date, dateTime, hm, money, percent } from "../lib/format";
import { asList } from "../lib/list";
import { examTypes, termOptions, yearOptions } from "../lib/options";
import { useConfig } from "../store/config";
import type { StudentAssignmentResponse } from "../types/assignment";
import type { StudentAttendanceResponse } from "../types/attendance";
import type { MyExamScheduleDetailResponse } from "../types/examSchedule";
import type { FeeDetailResponse } from "../types/fee";
import type { PaymentResponse } from "../types/payment";
import type { StudentResultReport } from "../types/result";
import type { ScheduleDetailItem } from "../types/schedule";
import { Badge, Button, Hero, Loader, Select, statusTone, Table, Tabs, attempt } from "./kit";
import PaymentModal from "./PaymentModal";
import { Card, Empty, Meter, Stat } from "./ui";
import WeekGrid from "./WeekGrid";

/** Bộ chọn năm học / học kỳ, mặc định theo cấu hình hiện tại */
export function usePeriod() {
  const config = useConfig();
  const [year, setYear] = useState(config.schoolYear);
  const [term, setTerm] = useState(config.term);
  return {
    year,
    term,
    yearSelect: <Select className="!w-56" value={year} onChange={(v) => setYear(Number(v))} options={yearOptions(config.schoolYear)} />,
    termSelect: <Select className="!w-40" value={term} onChange={(v) => setTerm(Number(v))} options={termOptions} />,
  };
}

/** `head` là phần chọn con của phụ huynh, `who` để tải lại khi đổi con */
interface Common {
  head?: ReactNode;
  who?: string;
}

// Mức điểm theo thang 10: giỏi / khá / trung bình / yếu
function grade(score: number) {
  if (score >= 8) return { text: "text-emerald-700", bg: "bg-emerald-50", bar: "bg-emerald-500", label: "Giỏi" };
  if (score >= 6.5) return { text: "text-brand-700", bg: "bg-brand-50", bar: "bg-brand-600", label: "Khá" };
  if (score >= 5) return { text: "text-amber-700", bg: "bg-amber-50", bar: "bg-amber-500", label: "Trung bình" };
  return { text: "text-rose-700", bg: "bg-rose-50", bar: "bg-rose-500", label: "Yếu" };
}

const scoreColumns = [
  { type: "Miệng", weight: 1 },
  { type: "15 phút", weight: 1 },
  { type: "Giữa kì", weight: 2 },
  { type: "Cuối kì", weight: 3 },
];

/** Vòng tròn điểm trung bình */
function ScoreRing({ value }: { value?: number }) {
  const r = 52;
  const length = 2 * Math.PI * r;
  const filled = value === undefined ? 0 : Math.min(1, value / 10) * length;
  return (
    <div className="relative h-32 w-32 shrink-0">
      <svg viewBox="0 0 120 120" className="h-full w-full -rotate-90" aria-hidden="true">
        <circle cx="60" cy="60" r={r} fill="none" stroke="currentColor" strokeWidth="10" className="text-white/15" />
        <circle cx="60" cy="60" r={r} fill="none" stroke="currentColor" strokeWidth="10" strokeLinecap="round" strokeDasharray={`${filled} ${length}`} className="text-white" />
      </svg>
      <div className="absolute inset-0 grid place-items-center text-center">
        <div>
          <p className="text-3xl font-bold">{value?.toFixed(2) ?? "—"}</p>
          <p className="text-[11px] text-brand-100">/ 10 điểm</p>
        </div>
      </div>
    </div>
  );
}

export function ResultsView({ head, who, load }: Common & { load: (q: { schoolYear: number; term: number }) => Promise<StudentResultReport> }) {
  const p = usePeriod();
  return (
    <div className="space-y-6">
      <Hero title="Kết quả học tập" subtitle="Điểm thành phần và trung bình từng môn" icon={GraduationCap} />
      {head}
      <div className="flex flex-wrap gap-3">{p.yearSelect}{p.termSelect}</div>
      <Loader load={() => load({ schoolYear: p.year, term: p.term })} deps={[who, p.year, p.term]}>
        {(report) => {
          const subjects = [...report.subjectResults].sort((a, b) => b.averageSubject - a.averageSubject);
          const best = subjects[0];
          const worst = subjects.at(-1);
          return (
            <div className="space-y-5">
              <section className="grid gap-5 rounded-3xl bg-brand-600 p-6 text-white sm:grid-cols-[auto_1fr] sm:items-center sm:p-7">
                <ScoreRing value={report.average} />
                <div>
                  <p className="text-sm text-brand-100">Điểm trung bình học kỳ {p.term} · Năm học {p.year} – {p.year + 1}</p>
                  <p className="mt-1 text-3xl font-bold">Xếp loại {report.rating ?? "—"}</p>
                  <div className="mt-5 grid gap-3 sm:grid-cols-3">
                    {[
                      { label: "Số môn có điểm", value: subjects.length },
                      { label: "Môn cao nhất", value: best ? `${best.subjectName} · ${best.averageSubject.toFixed(1)}` : "—" },
                      { label: "Cần cố gắng", value: worst && subjects.length > 1 ? `${worst.subjectName} · ${worst.averageSubject.toFixed(1)}` : "—" },
                    ].map((x) => (
                      <div key={x.label} className="rounded-2xl bg-white/10 px-4 py-3 ring-1 ring-white/15">
                        <p className="text-xs text-brand-100">{x.label}</p>
                        <p className="mt-0.5 truncate font-semibold">{x.value}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </section>

              {subjects.length === 0 ? (
                <Card><Empty text="Chưa có điểm trong học kỳ này" /></Card>
              ) : (
                <Card title="Bảng điểm chi tiết" action={<span className="text-xs text-slate-400">hs = hệ số</span>}>
                  <div className="-mx-5 overflow-x-auto">
                    <table className="w-full min-w-[680px] text-sm">
                      <thead>
                        <tr className="border-y border-slate-100 bg-slate-50/70 text-xs text-slate-500">
                          <th className="px-5 py-3 text-left font-semibold">Môn học</th>
                          {scoreColumns.map((c) => (
                            <th key={c.type} className="px-3 py-3 text-center font-semibold">
                              {c.type} <span className="font-normal text-slate-400">· hs{c.weight}</span>
                            </th>
                          ))}
                          <th className="w-56 px-5 py-3 text-left font-semibold">Trung bình môn</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {subjects.map((s) => {
                          const g = grade(s.averageSubject);
                          return (
                            <tr key={s.subjectId} className="hover:bg-slate-50/60">
                              <td className="px-5 py-3.5 font-semibold text-slate-900">{s.subjectName}</td>
                              {scoreColumns.map((c) => {
                                const scores = s.detailResults.filter((d) => d.type === c.type);
                                return (
                                  <td key={c.type} className="px-3 py-3.5 text-center">
                                    {scores.length === 0 ? (
                                      <span className="text-slate-300">—</span>
                                    ) : (
                                      <span className="inline-flex flex-wrap justify-center gap-1">
                                        {scores.map((d, i) => (
                                          <span key={d.resultId ?? i} className={`min-w-8 rounded-lg px-2 py-1 font-semibold ${grade(d.value).bg} ${grade(d.value).text}`}>{d.value}</span>
                                        ))}
                                      </span>
                                    )}
                                  </td>
                                );
                              })}
                              <td className="px-5 py-3.5">
                                <div className="flex items-center gap-3">
                                  <b className={`w-10 text-base ${g.text}`}>{s.averageSubject.toFixed(1)}</b>
                                  <div className="h-2 flex-1 rounded-full bg-slate-100">
                                    <div className={`h-2 rounded-full ${g.bar}`} style={{ width: `${Math.min(100, s.averageSubject * 10)}%` }} />
                                  </div>
                                  <span className={`w-20 text-right text-xs font-semibold ${g.text}`}>{g.label}</span>
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </Card>
              )}
            </div>
          );
        }}
      </Loader>
    </div>
  );
}

export function AttendanceView({ head, who, load }: Common & { load: (q: { month: number; year: number }) => Promise<StudentAttendanceResponse> }) {
  const now = new Date();
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [year, setYear] = useState(now.getFullYear());
  return (
    <div className="space-y-6">
      <Hero title="Điểm danh" subtitle="Chuyên cần theo từng tháng" icon={CalendarCheck} />
      {head}
      <div className="flex flex-wrap gap-3">
        <Select className="!w-40" value={month} onChange={(v) => setMonth(Number(v))} options={Array.from({ length: 12 }, (_, i) => ({ value: String(i + 1), label: `Tháng ${i + 1}` }))} />
        <Select className="!w-32" value={year} onChange={(v) => setYear(Number(v))} options={[now.getFullYear() - 1, now.getFullYear()].map((y) => ({ value: String(y), label: String(y) }))} />
      </div>
      <Loader load={() => load({ month, year })} deps={[who, month, year]}>
        {(data) => (
          <div className="space-y-5">
            <div className="grid gap-4 sm:grid-cols-3">
              <Stat label="Có mặt" value={data.totalPresent} icon={CalendarCheck} tone="green" />
              <Stat label="Vắng" value={data.totalAbsent} icon={FileClock} tone="rose" />
              <Stat label="Chuyên cần" value={percent(data.percentage ?? 0)} icon={ClipboardList} />
            </div>
            <Card title="Chi tiết">
              <Table
                rows={data.studentAttendances ?? []}
                rowKey={(r) => r.date + r.status}
                empty="Chưa có buổi điểm danh"
                columns={[
                  { label: "Ngày", render: (r) => date(r.date) },
                  { label: "Trạng thái", render: (r) => <Badge tone={statusTone(r.status)}>{r.status}</Badge> },
                  { label: "Ghi chú", render: (r) => r.note || "—" },
                ]}
              />
            </Card>
          </div>
        )}
      </Loader>
    </div>
  );
}

export function TimetableView({ head, who, load }: Common & { load: (q: { Term: number; SchoolYear: number }) => Promise<ScheduleDetailItem[]> }) {
  const p = usePeriod();
  return (
    <div className="space-y-6">
      <Hero title="Thời khóa biểu" subtitle="Lịch học trong tuần" icon={CalendarCheck} />
      {head}
      <div className="flex flex-wrap gap-3">{p.yearSelect}{p.termSelect}</div>
      <Loader load={() => load({ Term: p.term, SchoolYear: p.year })} deps={[who, p.year, p.term]}>
        {(items) => (
          <WeekGrid lessons={asList(items)} />
        )}
      </Loader>
    </div>
  );
}

function daysUntil(iso: string) {
  const days = Math.round((new Date(iso.slice(0, 10)).getTime() - new Date(new Date().toLocaleDateString("en-CA")).getTime()) / 86400000);
  return days <= 0 ? "hôm nay" : days === 1 ? "ngày mai" : `còn ${days} ngày`;
}

export function ExamsView({ head, who, load }: Common & { load: (q: { type: string; term: number; schoolYear: number }) => Promise<MyExamScheduleDetailResponse[]> }) {
  const p = usePeriod();
  const [type, setType] = useState(examTypes[0].value);
  return (
    <div className="space-y-6">
      <Hero title="Lịch thi" subtitle="Ngày thi, phòng thi và số báo danh" icon={ClipboardList} />
      {head}
      <div className="flex flex-wrap items-center gap-3">
        <Tabs value={type} onChange={setType} tabs={examTypes} />
        {p.yearSelect}
        {p.termSelect}
      </div>
      <Loader load={() => load({ type, term: p.term, schoolYear: p.year })} deps={[who, type, p.year, p.term]}>
        {(items) => {
          const exams = [...asList<MyExamScheduleDetailResponse>(items)].sort((a, b) => (a.date + a.startTime).localeCompare(b.date + b.startTime));
          if (exams.length === 0) return <Card><Empty text="Chưa có lịch thi" /></Card>;
          const today = new Date().toLocaleDateString("en-CA");
          const next = exams.find((e) => e.date.slice(0, 10) >= today);
          const ids = new Set(exams.map((e) => e.identificationNumber));
          const sameId = ids.size === 1 ? exams[0].identificationNumber : undefined;
          return (
            <div className="space-y-4">
              <div className="flex flex-wrap gap-3 text-sm">
                <span className="rounded-full bg-white px-4 py-2 text-slate-600 ring-1 ring-slate-200">
                  <b className="text-slate-900">{exams.length}</b> môn thi
                </span>
                {sameId && (
                  <span className="rounded-full bg-brand-50 px-4 py-2 text-brand-700 ring-1 ring-brand-100">
                    Số báo danh: <b>{sameId}</b>
                  </span>
                )}
                {next && (
                  <span className="rounded-full bg-amber-50 px-4 py-2 text-amber-800 ring-1 ring-amber-100">
                    Môn tiếp theo: <b>{next.subjectName}</b> · {daysUntil(next.date)}
                  </span>
                )}
              </div>
              <div className="grid gap-3 lg:grid-cols-2">
                {exams.map((e) => {
                  const d = new Date(e.date);
                  const done = e.date.slice(0, 10) < today;
                  const isNext = e === next;
                  const color = colorByName(e.subjectName);
                  return (
                    <article key={e.examScheduleDetailId} className={`flex gap-4 rounded-2xl border bg-gradient-to-br to-white p-4 shadow-sm transition hover:-translate-y-0.5 hover:shadow-lg ${color.soft} ${isNext ? "ring-2 ring-brand-500" : ""} ${done ? "opacity-70" : ""}`}>
                      <div className={`flex w-16 shrink-0 flex-col items-center justify-center rounded-xl bg-gradient-to-br py-2 text-white shadow-md ${color.solid}`}>
                        <span className="text-[11px] font-semibold uppercase opacity-80">{d.toLocaleDateString("vi-VN", { weekday: "short" })}</span>
                        <span className="text-2xl leading-tight font-bold">{d.getDate()}</span>
                        <span className="text-[11px] opacity-80">Th {d.getMonth() + 1}</span>
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-start justify-between gap-2">
                          <h3 className="truncate font-bold text-slate-900">{e.subjectName}</h3>
                          {isNext ? <Badge tone="blue">Sắp thi</Badge> : done ? <Badge>Đã thi</Badge> : null}
                        </div>
                        <div className="mt-2 grid grid-cols-2 gap-x-4 gap-y-1.5 text-sm text-slate-600">
                          <span className="flex items-center gap-1.5"><Clock3 size={15} className="text-slate-400" /> {hm(e.startTime)} – {hm(e.finishTime)}</span>
                          <span className="flex items-center gap-1.5"><DoorOpen size={15} className="text-slate-400" /> Phòng {e.roomName}</span>
                          {!sameId && <span className="flex items-center gap-1.5"><BadgeCheck size={15} className="text-slate-400" /> {e.identificationNumber}</span>}
                          <span className="flex items-center gap-1.5 truncate"><UserRound size={15} className="shrink-0 text-slate-400" /> {e.teacherName}</span>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            </div>
          );
        }}
      </Loader>
    </div>
  );
}

export function FeesView({ head, who, load, pay }: Common & {
  load: (q: { schoolYear: number; pageNumber: number; pageSize: number }) => Promise<{ items: FeeDetailResponse[] }>;
  pay: (fee: FeeDetailResponse) => Promise<PaymentResponse>;
}) {
  const p = usePeriod();
  const [payment, setPayment] = useState<PaymentResponse>();
  const [version, setVersion] = useState(0);
  return (
    <div className="space-y-6">
      <Hero title="Học phí" subtitle="Thanh toán bằng mã QR ngân hàng" icon={Wallet} />
      {head}
      <div className="flex flex-wrap gap-3">{p.yearSelect}</div>
      <Loader load={() => load({ schoolYear: p.year, pageNumber: 1, pageSize: 100 })} deps={[who, p.year, version]}>
        {(data) => {
          const fees = asList(data);
          const debt = fees.filter((f) => f.status !== "Đã đóng").reduce((s, f) => s + f.amountDue - f.amountPaid, 0);
          return (
            <div className="space-y-5">
              <div className="grid gap-4 sm:grid-cols-2">
                <Stat label="Còn phải đóng" value={money(debt)} icon={Wallet} tone="amber" />
                <Stat label="Đã đóng" value={money(fees.reduce((s, f) => s + f.amountPaid, 0))} icon={CalendarCheck} tone="green" />
              </div>
              <Card>
                <Table
                  rows={fees}
                  rowKey={(f) => f.id}
                  empty="Không có khoản thu nào"
                  columns={[
                    { label: "Nội dung", render: (f) => <b>{f.reason}</b> },
                    { label: "Số tiền", render: (f) => money(f.amountDue) },
                    { label: "Trạng thái", render: (f) => <Badge tone={statusTone(f.status)}>{f.status}</Badge> },
                    {
                      label: "",
                      className: "text-right",
                      render: (f) =>
                        f.status === "Đã đóng" ? (
                          <span className="text-xs text-slate-400">{f.paidAt ? date(f.paidAt) : ""}</span>
                        ) : (
                          <Button onClick={() => attempt(async () => setPayment(await pay(f)))}>Đóng phí</Button>
                        ),
                    },
                  ]}
                />
              </Card>
            </div>
          );
        }}
      </Loader>
      {payment && <PaymentModal payment={payment} onClose={() => (setPayment(undefined), setVersion((v) => v + 1))} />}
    </div>
  );
}

export function AssignmentCard({ item, footer }: { item: StudentAssignmentResponse; footer?: ReactNode }) {
  const late = !item.timeSubmit && new Date(item.finishTime) < new Date();
  return (
    <Card>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-semibold text-brand-600">{item.subjectName}</p>
          <h3 className="font-semibold">{item.title}</h3>
        </div>
        <Badge tone={item.status ? statusTone(item.status) : late ? "red" : "amber"}>{item.status ?? (late ? "Quá hạn" : "Chưa nộp")}</Badge>
      </div>
      {item.description && <p className="mt-2 text-sm whitespace-pre-line text-slate-600">{item.description}</p>}
      <p className="mt-2 text-xs text-slate-500">
        {item.teacherName} · Hạn nộp {dateTime(item.finishTime)}
        {item.score != null && <b className="ml-2 text-emerald-600">Điểm: {item.score}</b>}
      </p>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
        {item.fileUrl ? (
          <a href={item.fileUrl} target="_blank" rel="noreferrer" className="flex items-center gap-1.5 text-sm font-semibold text-brand-600">
            <Paperclip size={15} /> Đề bài
          </a>
        ) : (
          <span />
        )}
        {footer}
      </div>
    </Card>
  );
}
