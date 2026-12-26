// Các màn hình chỉ xem, dùng chung cho học sinh và phụ huynh (khác nhau ở hàm tải dữ liệu)
import { CalendarCheck, ClipboardList, FileClock, GraduationCap, Paperclip, Wallet } from "lucide-react";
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
import { Badge, Button, Hero, Loader, run, Select, statusTone, Table, Tabs } from "./kit";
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

export function ResultsView({ head, who, load }: Common & { load: (q: { schoolYear: number; term: number }) => Promise<StudentResultReport> }) {
  const p = usePeriod();
  return (
    <div className="space-y-6">
      <Hero title="Kết quả học tập" subtitle="Điểm thành phần và trung bình từng môn" icon={GraduationCap} theme="violet" />
      {head}
      <div className="flex flex-wrap gap-3">{p.yearSelect}{p.termSelect}</div>
      <Loader load={() => load({ schoolYear: p.year, term: p.term })} deps={[who, p.year, p.term]}>
        {(report) => (
          <div className="space-y-5">
            <div className="grid gap-4 sm:grid-cols-3">
              <Stat label="Điểm trung bình" value={report.average?.toFixed(2) ?? "—"} icon={GraduationCap} tone="violet" />
              <Stat label="Xếp loại" value={report.rating ?? "—"} icon={ClipboardList} tone="teal" />
              <Stat label="Số môn có điểm" value={report.subjectResults.length} icon={CalendarCheck} />
            </div>
            {report.subjectResults.length === 0 ? (
              <Card><Empty text="Chưa có điểm trong học kỳ này" /></Card>
            ) : (
              <div className="grid gap-4 md:grid-cols-2">
                {report.subjectResults.map((s) => (
                  <Card key={s.subjectId} title={s.subjectName} action={<b className="text-lg text-brand-700">{s.averageSubject.toFixed(2)}</b>}>
                    <Meter label="Trung bình môn" value={s.averageSubject * 10} detail={`${s.averageSubject.toFixed(1)}/10`} />
                    <div className="mt-4 flex flex-wrap gap-2">
                      {s.detailResults.map((d, i) => (
                        <span key={d.resultId ?? i} className="rounded-xl bg-slate-50 px-3 py-2 text-center">
                          <span className="block text-xs text-slate-500">{d.type} · hs{d.weight}</span>
                          <b>{d.value}</b>
                        </span>
                      ))}
                    </div>
                  </Card>
                ))}
              </div>
            )}
          </div>
        )}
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
      <Hero title="Điểm danh" subtitle="Chuyên cần theo từng tháng" icon={CalendarCheck} theme="teal" />
      {head}
      <div className="flex flex-wrap gap-3">
        <Select className="!w-40" value={month} onChange={(v) => setMonth(Number(v))} options={Array.from({ length: 12 }, (_, i) => ({ value: String(i + 1), label: `Tháng ${i + 1}` }))} />
        <Select className="!w-32" value={year} onChange={(v) => setYear(Number(v))} options={[now.getFullYear() - 1, now.getFullYear()].map((y) => ({ value: String(y), label: String(y) }))} />
      </div>
      <Loader load={() => load({ month, year })} deps={[who, month, year]}>
        {(data) => (
          <div className="space-y-5">
            <div className="grid gap-4 sm:grid-cols-3">
              <Stat label="Có mặt" value={data.totalPresent} icon={CalendarCheck} tone="teal" />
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
      <Hero title="Thời khóa biểu" subtitle="Lịch học trong tuần" icon={CalendarCheck} theme="sky" />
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

export function ExamsView({ head, who, load }: Common & { load: (q: { type: string; term: number; schoolYear: number }) => Promise<MyExamScheduleDetailResponse[]> }) {
  const p = usePeriod();
  const [type, setType] = useState(examTypes[0].value);
  return (
    <div className="space-y-6">
      <Hero title="Lịch thi" subtitle="Ngày thi, phòng thi và số báo danh" icon={ClipboardList} theme="rose" />
      {head}
      <div className="flex flex-wrap items-center gap-3">
        <Tabs value={type} onChange={setType} tabs={examTypes} />
        {p.yearSelect}
        {p.termSelect}
      </div>
      <Loader load={() => load({ type, term: p.term, schoolYear: p.year })} deps={[who, type, p.year, p.term]}>
        {(items) => (
          <Card>
            <Table
              rows={asList(items)}
              rowKey={(e) => e.examScheduleDetailId}
              empty="Chưa có lịch thi"
              columns={[
                { label: "Môn", render: (e) => <b>{e.subjectName}</b> },
                { label: "Ngày", render: (e) => date(e.date) },
                { label: "Giờ", render: (e) => `${hm(e.startTime)} - ${hm(e.finishTime)}` },
                { label: "Phòng", render: (e) => e.roomName },
                { label: "Số báo danh", render: (e) => e.identificationNumber },
                { label: "Giám thị", render: (e) => e.teacherName },
              ]}
            />
          </Card>
        )}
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
      <Hero title="Học phí" subtitle="Thanh toán bằng mã QR ngân hàng" icon={Wallet} theme="orange" />
      {head}
      <div className="flex flex-wrap gap-3">{p.yearSelect}</div>
      <Loader load={() => load({ schoolYear: p.year, pageNumber: 1, pageSize: 100 })} deps={[who, p.year, version]}>
        {(data) => {
          const fees = asList(data);
          const debt = fees.filter((f) => f.status !== "Đã đóng").reduce((s, f) => s + f.amountDue - f.amountPaid, 0);
          return (
            <div className="space-y-5">
              <div className="grid gap-4 sm:grid-cols-2">
                <Stat label="Còn phải đóng" value={money(debt)} icon={Wallet} tone="orange" />
                <Stat label="Đã đóng" value={money(fees.reduce((s, f) => s + f.amountPaid, 0))} icon={CalendarCheck} tone="teal" />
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
                          <Button onClick={() => run(async () => setPayment(await pay(f)), "Đã tạo mã thanh toán")}>Đóng phí</Button>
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
