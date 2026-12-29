import { Mail, MapPin, MessagesSquare, Phone, BarChart3, CalendarCheck, CalendarDays, CheckCheck, ClipboardList, FileClock, GraduationCap, Paperclip, Pencil, Plus, School, Trash2, Users } from "lucide-react";
import { type ReactNode, useState } from "react";
import { useNavigate } from "react-router-dom";
import Courses from "../../components/Courses";
import Events from "../../components/Events";
import FileUpload, { useUploadField } from "../../components/FileUpload";
import { Badge, Button, confirm, DateInput, FormModal, Hero, IconButton, inputClass, ListCard, Loader, Modal, PAGE_SIZE, run, Select, statusTone, Table, Tabs, toast, type Values } from "../../components/kit";
import { Avatar, Card, Empty } from "../../components/ui";
import { usePeriod } from "../../components/views";
import WeekGrid from "../../components/WeekGrid";
import { date, dateTime, hm, inputDate } from "../../lib/format";
import { asList } from "../../lib/list";
import { examTypes } from "../../lib/options";
import { assignmentService } from "../../services/assignment.service";
import { attendanceService } from "../../services/attendance.service";
import { classYearService } from "../../services/classYear.service";
import { examScheduleService } from "../../services/examSchedule.service";
import { leaveRequestService } from "../../services/leaveRequest.service";
import { resultService } from "../../services/result.service";
import { scheduleService } from "../../services/schedule.service";
import { studentService } from "../../services/student.service";
import { submissionService } from "../../services/submission.service";
import { teacherService } from "../../services/teacher.service";
import { useAuth } from "../../store/auth";
import { useConfig } from "../../store/config";
import type { TeacherAssignmentListResponse } from "../../types/assignment";
import type { AttendanceEntry, ClassAttendanceItem } from "../../types/attendance";
import type { ClassYearSummary } from "../../types/classYear";
import type { LeaveRequestResponse, LeaveRequestStatus } from "../../types/leaveRequest";
import type { ResultItem } from "../../types/result";
import type { TeacherListItem, TeacherResponse } from "../../types/teacher";

const person = (name: string, url?: string | null) => (
  <span className="flex items-center gap-3">
    <Avatar name={name} url={url} size={34} />
    <b className="font-semibold">{name}</b>
  </span>
);

/** Chỉ vào được khi giáo viên đang chủ nhiệm một lớp */
function WithHomeroom({ year, children }: { year: number; children: (classYearId: string, className: string) => ReactNode }) {
  return (
    <Loader load={() => classYearService.getHomeroomClass(year).catch(() => null)} deps={[year]}>
      {(room) => (room?.classYearId ? children(room.classYearId, room.className) : <Card><Empty text="Bạn không chủ nhiệm lớp nào trong năm học này" /></Card>)}
    </Loader>
  );
}

// ─── Lịch dạy ───────────────────────────────────────────────────────────────
export function TeacherSchedule() {
  const p = usePeriod();
  return (
    <div className="space-y-6">
      <Hero title="Lịch dạy" subtitle="Các tiết của bạn trong tuần" icon={CalendarDays} />
      <div className="flex flex-wrap gap-3">{p.yearSelect}{p.termSelect}</div>
      <Loader load={() => scheduleService.getMyTeachingSchedule({ Term: p.term, SchoolYear: p.year })} deps={[p.year, p.term]}>
        {(items) => <WeekGrid lessons={asList(items)} />}
      </Loader>
    </div>
  );
}

// ─── Điểm danh (giáo viên chủ nhiệm) ───────────────────────────────────────
const attendanceStatuses = ["Có mặt", "Đi trễ", "Vắng mặt"] as const;
// Mỗi trạng thái một màu, giống app mobile
const attendanceColors: Record<string, { on: string; dot: string }> = {
  "Có mặt": { on: "bg-emerald-600 text-white ring-emerald-600", dot: "bg-emerald-500" },
  "Đi trễ": { on: "bg-amber-500 text-white ring-amber-500", dot: "bg-amber-500" },
  "Vắng mặt": { on: "bg-rose-600 text-white ring-rose-600", dot: "bg-rose-500" },
};

function StatusPicker({ value, onChange, name }: { value: string; onChange: (status: string) => void; name: string }) {
  return (
    <div className="flex gap-1.5" role="radiogroup" aria-label={`Trạng thái của ${name}`}>
      {attendanceStatuses.map((s) => (
        <button
          key={s}
          type="button"
          role="radio"
          aria-checked={value === s}
          onClick={() => onChange(s)}
          className={`flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-sm font-semibold ring-1 transition ${value === s ? attendanceColors[s].on : "bg-white text-slate-600 ring-slate-200 hover:bg-slate-50"}`}
        >
          {value !== s && <span className={`h-2 w-2 rounded-full ${attendanceColors[s].dot}`} />}
          {s}
        </button>
      ))}
    </div>
  );
}

function AttendanceSheet({ classYearId, day }: { classYearId: string; day: string }) {
  const [changes, setChanges] = useState<Record<string, Partial<AttendanceEntry>>>({});
  const [busy, setBusy] = useState(false);
  return (
    <Loader load={() => attendanceService.getClassAttendance({ classYearId, date: day })} deps={[classYearId, day]}>
      {(data, reload) => {
        const students = asList<ClassAttendanceItem>(data);
        const entry = (s: ClassAttendanceItem): AttendanceEntry => ({ studentId: s.studentId, status: s.status ?? "Có mặt", note: s.note, ...changes[s.studentId] });
        const set = (id: string, patch: Partial<AttendanceEntry>) => setChanges((c) => ({ ...c, [id]: { ...c[id], ...patch } }));
        async function save() {
          setBusy(true);
          if (await run(() => attendanceService.submitAttendance({ classYearId, date: day, attendances: students.map(entry) }), "Đã lưu điểm danh")) {
            setChanges({});
            reload();
          }
          setBusy(false);
        }
        const saved = students.some((s) => s.attendanceId);
        const count = (status: string) => students.filter((s) => entry(s).status === status).length;
        return (
          <Card
            title={`${students.length} học sinh`}
            action={<Badge tone={saved ? "green" : "amber"}>{saved ? "Đã điểm danh" : "Chưa điểm danh"}</Badge>}
          >
            {students.length === 0 ? (
              <Empty text="Lớp chưa có học sinh" />
            ) : (
              <>
                <div className="mb-2 flex flex-wrap items-center gap-2 rounded-xl bg-slate-50 p-3 text-sm">
                  {attendanceStatuses.map((s) => (
                    <span key={s} className="flex items-center gap-1.5 rounded-full bg-white px-3 py-1 font-medium text-slate-700 ring-1 ring-slate-200">
                      <span className={`h-2 w-2 rounded-full ${attendanceColors[s].dot}`} /> {s}: <b>{count(s)}</b>
                    </span>
                  ))}
                  <Button variant="ghost" className="ml-auto" icon={CheckCheck} onClick={() => students.forEach((s) => set(s.studentId, { status: "Có mặt" }))}>
                    Tất cả có mặt
                  </Button>
                </div>
                <div className="divide-y divide-slate-100">
                  {students.map((s) => (
                    <div key={s.studentId} className="flex flex-wrap items-center gap-3 py-3">
                      <span className="min-w-48 flex-1">{person(s.studentName, s.avatarUrl)}</span>
                      <StatusPicker name={s.studentName} value={entry(s).status} onChange={(status) => set(s.studentId, { status: status as AttendanceEntry["status"] })} />
                      <input className={`${inputClass} sm:!w-52`} placeholder="Ghi chú" aria-label={`Ghi chú cho ${s.studentName}`} value={entry(s).note ?? ""} onChange={(e) => set(s.studentId, { note: e.target.value })} />
                    </div>
                  ))}
                </div>
                <div className="mt-4 flex justify-end">
                  <Button icon={CheckCheck} busy={busy} onClick={save}>Lưu điểm danh</Button>
                </div>
              </>
            )}
          </Card>
        );
      }}
    </Loader>
  );
}

export function TeacherAttendance() {
  const year = useConfig((s) => s.schoolYear);
  const today = new Date().toLocaleDateString("en-CA");
  const [day, setDay] = useState(today);
  return (
    <div className="space-y-6">
      <Hero title="Điểm danh" subtitle="Dành cho giáo viên chủ nhiệm" icon={CalendarCheck} />
      <DateInput className="w-52" label="Ngày điểm danh" value={day} max={today} onChange={(v) => v && v <= today && setDay(v)} />
      <WithHomeroom year={year}>{(id) => <AttendanceSheet key={id + day} classYearId={id} day={day} />}</WithHomeroom>
    </div>
  );
}

// ─── Lớp dạy và lớp chủ nhiệm ───────────────────────────────────────────────
function StudentDetail({ studentId, onClose }: { studentId: string; onClose: () => void }) {
  return (
    <Modal title="Thông tin học sinh" onClose={onClose}>
      <Loader load={() => studentService.getStudentById(studentId)} deps={[studentId]}>
        {(s) => (
          <div className="space-y-4">
            <div className="flex items-center gap-4">
              <Avatar name={s.fullName} url={s.avatarUrl} size={72} />
              <h3 className="text-lg font-semibold">{s.fullName}</h3>
            </div>
            <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 text-sm">
              {[
                ["Email", s.email],
                ["Điện thoại", s.phoneNumber],
                ["Ngày sinh", s.birthday && date(s.birthday)],
                ["Địa chỉ", s.address],
              ].map(([label, value]) => (
                <div key={label} className="contents">
                  <dt className="text-slate-500">{label}</dt>
                  <dd>{value || "—"}</dd>
                </div>
              ))}
            </dl>
          </div>
        )}
      </Loader>
    </Modal>
  );
}

function ClassRoster({ classYearId }: { classYearId: string }) {
  const [detail, setDetail] = useState<string>();
  return (
    <Loader load={() => studentService.getStudents({ ClassYearId: classYearId, PageSize: 100 })} deps={[classYearId]}>
      {(data) => (
        <>
          <Table
            rows={asList(data)}
            rowKey={(s) => s.studentId}
            empty="Lớp chưa có học sinh"
            onRowClick={(s) => setDetail(s.studentId)}
            columns={[
              { label: "Học sinh", render: (s) => person(s.fullName, s.avatarUrl) },
              { label: "Lớp", render: (s) => s.className },
            ]}
          />
          {detail && <StudentDetail studentId={detail} onClose={() => setDetail(undefined)} />}
        </>
      )}
    </Loader>
  );
}

function ClassResultsTable({ classYearId, term }: { classYearId: string; term: number }) {
  return (
    <Loader load={() => resultService.getClassResults(classYearId, { term })} deps={[classYearId, term]}>
      {(data) => (
        <Table
          rows={asList(data)}
          rowKey={(r) => r.studentId}
          empty="Chưa có điểm"
          columns={[
            { label: "Học sinh", render: (r) => <b>{r.studentName}</b> },
            { label: "Các môn", render: (r) => <span className="text-xs text-slate-500">{r.subjectResults.map((s) => `${s.subjectName}: ${s.averageSubject.toFixed(1)}`).join(" · ")}</span> },
            { label: "Trung bình", render: (r) => <b className="text-brand-700">{r.average?.toFixed(2) ?? "—"}</b> },
            { label: "Xếp loại", render: (r) => r.rating ?? "—" },
          ]}
        />
      )}
    </Loader>
  );
}

function WeeklyStats({ classYearId }: { classYearId: string }) {
  const [start, setStart] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
    return d.toLocaleDateString("en-CA");
  });
  return (
    <>
      <label className="mb-3 flex items-center gap-3 text-sm text-slate-600">
        Tuần bắt đầu từ
        <DateInput className="w-52" label="Ngày bắt đầu tuần" value={start} onChange={(v) => v && setStart(v)} />
      </label>
      <Loader load={() => attendanceService.getWeeklyAttendance({ classYearId, startDate: start })} deps={[classYearId, start]}>
        {(data) => (
          <Table
            rows={asList(data)}
            rowKey={(r) => r.studentId}
            empty="Chưa có dữ liệu điểm danh"
            columns={[
              { label: "Học sinh", render: (r) => person(r.studentName, r.avatarUrl) },
              { label: "Có mặt", render: (r) => <Badge tone="green">{r.totalPresent}</Badge> },
              { label: "Đi trễ", render: (r) => <Badge tone="amber">{r.totalLate}</Badge> },
              { label: "Vắng", render: (r) => <Badge tone="red">{r.totalAbsent}</Badge> },
            ]}
          />
        )}
      </Loader>
    </>
  );
}

function Homeroom({ year, term }: { year: number; term: number }) {
  const [tab, setTab] = useState<"students" | "results" | "weekly" | "schedule">("students");
  return (
    <WithHomeroom year={year}>
      {(id, name) => (
        <div className="space-y-4">
          <Tabs
            value={tab}
            onChange={setTab}
            tabs={[
              { value: "students", label: "Học sinh" },
              { value: "results", label: "Bảng điểm" },
              { value: "weekly", label: "Chuyên cần tuần" },
              { value: "schedule", label: "Thời khoá biểu" },
            ]}
          />
          <Card title={`Lớp chủ nhiệm ${name}`}>
            {tab === "students" && <ClassRoster classYearId={id} />}
            {tab === "results" && <ClassResultsTable classYearId={id} term={term} />}
            {tab === "weekly" && <WeeklyStats classYearId={id} />}
            {tab === "schedule" && (
              <Loader load={() => scheduleService.getClassSchedule(id, { Term: term, SchoolYear: year })} deps={[id, term, year]}>
                {(items) => <WeekGrid lessons={asList(items)} />}
              </Loader>
            )}
          </Card>
        </div>
      )}
    </WithHomeroom>
  );
}

export function TeacherClasses() {
  const p = usePeriod();
  const [tab, setTab] = useState<"teaching" | "homeroom">("teaching");
  const [open, setOpen] = useState<ClassYearSummary>();
  return (
    <div className="space-y-6">
      <Hero title="Lớp học" subtitle="Lớp bạn giảng dạy và lớp chủ nhiệm" icon={School} />
      <div className="flex flex-wrap items-center gap-3">
        <Tabs value={tab} onChange={setTab} tabs={[{ value: "teaching", label: "Lớp đang dạy" }, { value: "homeroom", label: "Lớp chủ nhiệm" }]} />
        {p.yearSelect}
        {p.termSelect}
      </div>
      {tab === "homeroom" ? (
        <Homeroom year={p.year} term={p.term} />
      ) : (
        <Loader load={() => classYearService.getTeachingClasses({ schoolYear: String(p.year) })} deps={[p.year]}>
          {(classes) =>
            classes.length === 0 ? (
              <Card><Empty text="Bạn chưa được phân công lớp nào" /></Card>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {classes.map((c) => (
                  <button key={c.classYearId + c.subjectId} onClick={() => setOpen(c)} className="rounded-2xl bg-gradient-to-br from-blue-500 to-indigo-700 p-5 text-left text-white shadow transition hover:-translate-y-0.5 hover:shadow-lg">
                    <Users className="opacity-70" />
                    <p className="mt-3 text-2xl font-bold">{c.className}</p>
                    <p className="text-sm text-white/80">{c.subjectName}</p>
                  </button>
                ))}
              </div>
            )
          }
        </Loader>
      )}
      {open && (
        <Modal title={`Lớp ${open.className}`} wide onClose={() => setOpen(undefined)}>
          <ClassRoster classYearId={open.classYearId} />
        </Modal>
      )}
    </div>
  );
}

// ─── Lớp + môn dùng chung cho điểm số và bài tập ────────────────────────────
function WithClass({ year, children }: { year: number; children: (c: ClassYearSummary, picker: ReactNode) => ReactNode }) {
  const [key, setKey] = useState("");
  return (
    <Loader load={() => classYearService.getTeachingClasses({ schoolYear: String(year) })} deps={[year]}>
      {(classes) => {
        const id = (c: ClassYearSummary) => `${c.classYearId}|${c.subjectId}`;
        const current = classes.find((c) => id(c) === key) ?? classes[0];
        if (!current) return <Card><Empty text="Bạn chưa được phân công lớp nào" /></Card>;
        return children(current, <Select className="!w-64" value={id(current)} onChange={setKey} options={classes.map((c) => ({ value: id(c), label: `${c.className} – ${c.subjectName}` }))} />);
      }}
    </Loader>
  );
}

// ─── Điểm số ────────────────────────────────────────────────────────────────
const resultTypes = [
  { value: "Miệng", weight: 1 },
  { value: "15 phút", weight: 1 },
  { value: "Giữa kì", weight: 2 },
  { value: "Cuối kì", weight: 3 },
];

function StudentScores({ student, cls, year, term, onClose }: { student: { id: string; name: string }; cls: ClassYearSummary; year: number; term: number; onClose: () => void }) {
  const [editing, setEditing] = useState<{ id?: string; initial: Values }>();
  return (
    <Modal title={`${student.name} – ${cls.subjectName}`} wide onClose={onClose}>
      <Loader load={() => resultService.getOneStudentResultForTeacher(cls.classYearId, student.id, { term, subjectId: cls.subjectId })} deps={[student.id, term]}>
        {(report, reload) => {
          const scores = report.subjectResults.find((s) => s.subjectId === cls.subjectId)?.detailResults ?? [];
          return (
            <>
              <div className="mb-3 flex justify-end">
                <Button icon={Plus} onClick={() => setEditing({ initial: { type: "Miệng" } })}>Thêm điểm</Button>
              </div>
              <Table
                rows={scores}
                rowKey={(s) => s.resultId ?? s.type}
                empty="Chưa có điểm"
                columns={[
                  { label: "Loại điểm", render: (s) => s.type },
                  { label: "Hệ số", render: (s) => s.weight },
                  { label: "Điểm", render: (s) => <b>{s.value}</b> },
                ]}
                actions={(s) => <IconButton icon={Pencil} label="Sửa điểm" onClick={() => setEditing({ id: s.resultId, initial: { type: s.type, value: s.value } })} />}
              />
              {editing && (
                <FormModal
                  title={editing.id ? "Sửa điểm" : "Thêm điểm"}
                  initial={editing.initial}
                  fields={[
                    { name: "type", label: "Loại điểm", type: "select", options: resultTypes.map((t) => ({ value: t.value, label: `${t.value} (hệ số ${t.weight})` })) },
                    { name: "value", label: "Điểm (0 – 10)", type: "number" },
                  ]}
                  onClose={() => setEditing(undefined)}
                  onSubmit={async (v) => {
                    const value = Number(v.value);
                    if (value < 0 || value > 10) throw new Error("Điểm phải từ 0 đến 10.");
                    const common = { type: v.type, value, weight: resultTypes.find((t) => t.value === v.type)?.weight ?? 1, term, schoolYear: year };
                    if (editing.id) await resultService.updateResult(editing.id, common);
                    else await resultService.createResults([{ ...common, studentId: student.id, subjectId: cls.subjectId! }]);
                    reload();
                  }}
                />
              )}
            </>
          );
        }}
      </Loader>
    </Modal>
  );
}

function BatchScores({ cls, year, term, onClose }: { cls: ClassYearSummary; year: number; term: number; onClose: () => void }) {
  const [type, setType] = useState("Miệng");
  const [values, setValues] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  async function save() {
    const weight = resultTypes.find((t) => t.value === type)!.weight;
    const entries: Omit<ResultItem, "resultId">[] = Object.entries(values)
      .filter(([, v]) => v !== "")
      .map(([studentId, v]) => ({ studentId, subjectId: cls.subjectId!, type, weight, term, schoolYear: year, value: Number(v) }));
    if (entries.length === 0) return toast("Chưa nhập điểm nào", false);
    if (entries.some((e) => e.value < 0 || e.value > 10)) return toast("Điểm phải từ 0 đến 10", false);
    setBusy(true);
    if (await run(() => resultService.createResults(entries), `Đã lưu ${entries.length} điểm`)) onClose();
    else setBusy(false);
  }
  return (
    <Modal title={`Nhập điểm cả lớp ${cls.className} – ${cls.subjectName}`} onClose={onClose}>
      <Select value={type} onChange={setType} options={resultTypes.map((t) => ({ value: t.value, label: `${t.value} (hệ số ${t.weight})` }))} />
      <Loader load={() => studentService.getStudents({ ClassYearId: cls.classYearId, PageSize: 100 })} deps={[cls.classYearId]}>
        {(data) => (
          <div className="my-4 max-h-80 space-y-2 overflow-y-auto">
            {asList(data).map((s) => (
              <label key={s.studentId} className="flex items-center gap-3 text-sm">
                <span className="flex-1">{s.fullName}</span>
                <input type="number" min={0} max={10} step={0.1} className={`${inputClass} !w-24`} value={values[s.studentId] ?? ""} onChange={(e) => setValues((v) => ({ ...v, [s.studentId]: e.target.value }))} />
              </label>
            ))}
          </div>
        )}
      </Loader>
      <div className="flex justify-end">
        <Button busy={busy} onClick={save}>Lưu điểm</Button>
      </div>
    </Modal>
  );
}

export function TeacherResults() {
  const p = usePeriod();
  const [student, setStudent] = useState<{ id: string; name: string }>();
  const [batch, setBatch] = useState(false);
  const [version, setVersion] = useState(0);
  return (
    <div className="space-y-6">
      <Hero title="Điểm số" subtitle="Nhập và sửa điểm môn bạn phụ trách" icon={GraduationCap} />
      <WithClass year={p.year}>
        {(cls, picker) => (
          <>
            <div className="flex flex-wrap items-center gap-3">
              {picker}
              {p.yearSelect}
              {p.termSelect}
              <Button icon={Plus} onClick={() => setBatch(true)}>Nhập cả lớp</Button>
            </div>
            <Card>
              <Loader load={() => resultService.getClassResults(cls.classYearId, { term: p.term, subjectId: cls.subjectId })} deps={[cls.classYearId, cls.subjectId, p.term, version]}>
                {(data) => (
                  <Table
                    rows={asList(data)}
                    rowKey={(r) => r.studentId}
                    empty="Chưa có dữ liệu. Hãy bấm “Nhập cả lớp” để thêm điểm đầu tiên."
                    onRowClick={(r) => setStudent({ id: r.studentId, name: r.studentName })}
                    columns={[
                      { label: "Học sinh", render: (r) => <b>{r.studentName}</b> },
                      { label: "Trung bình môn", render: (r) => <span className="font-semibold text-brand-700">{r.subjectResults.find((s) => s.subjectId === cls.subjectId)?.averageSubject.toFixed(2) ?? "—"}</span> },
                    ]}
                  />
                )}
              </Loader>
            </Card>
            {student && <StudentScores student={student} cls={cls} year={p.year} term={p.term} onClose={() => (setStudent(undefined), setVersion((v) => v + 1))} />}
            {batch && <BatchScores cls={cls} year={p.year} term={p.term} onClose={() => (setBatch(false), setVersion((v) => v + 1))} />}
          </>
        )}
      </WithClass>
    </div>
  );
}

// ─── Bài tập và chấm bài ────────────────────────────────────────────────────
function Submissions({ assignment, onClose }: { assignment: TeacherAssignmentListResponse; onClose: () => void }) {
  const [grading, setGrading] = useState<{ id: string; name: string; score: number | null }>();
  return (
    <Modal title={`Bài nộp – ${assignment.title}`} wide onClose={onClose}>
      <Loader load={() => submissionService.getSubmissions({ AssignmentId: assignment.assignmentId, PageSize: 100 })} deps={[assignment.assignmentId]}>
        {(items, reload) => (
          <>
            <Table
              rows={items}
              rowKey={(s) => s.submissionId}
              empty="Chưa có học sinh nộp bài"
              columns={[
                { label: "Học sinh", render: (s) => <b>{s.studentName}</b> },
                { label: "Nộp lúc", render: (s) => dateTime(s.timeSubmit) },
                {
                  label: "Bài làm",
                  render: (s) => (
                    <a href={s.fileUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 font-semibold text-brand-600">
                      <Paperclip size={14} /> {s.fileTitle || "Tải về"}
                    </a>
                  ),
                },
                { label: "Trạng thái", render: (s) => <Badge tone={statusTone(s.status)}>{s.status}</Badge> },
                { label: "Điểm", render: (s) => <b>{s.score ?? "—"}</b> },
              ]}
              actions={(s) => <Button variant="ghost" onClick={() => setGrading({ id: s.submissionId, name: s.studentName, score: s.score })}>Chấm</Button>}
            />
            {grading && (
              <FormModal
                title={`Chấm bài – ${grading.name}`}
                initial={{ score: grading.score ?? "" }}
                fields={[{ name: "score", label: "Điểm (0 – 10)", type: "number" }]}
                onClose={() => setGrading(undefined)}
                onSubmit={async (v) => {
                  const score = Number(v.score);
                  if (score < 0 || score > 10) throw new Error("Điểm phải từ 0 đến 10.");
                  await submissionService.scoreSubmission(grading.id, score);
                  reload();
                }}
              />
            )}
          </>
        )}
      </Loader>
    </Modal>
  );
}

const localInput = (iso: string) => `${inputDate(iso)}T${hm(new Date(iso).toTimeString())}`;

function AssignmentForm({ cls, row, onClose }: { cls: ClassYearSummary; row?: TeacherAssignmentListResponse; onClose: () => void }) {
  const upload = useUploadField("assignment");
  return (
    <FormModal
      title={row ? "Sửa bài tập" : `Giao bài cho lớp ${cls.className}`}
      initial={row ? { title: row.title, description: row.description, startTime: localInput(row.startTime), finishTime: localInput(row.finishTime) } : {}}
      fields={[
        { name: "title", label: "Tiêu đề" },
        { name: "description", label: "Yêu cầu", type: "textarea" },
        { name: "startTime", label: "Bắt đầu", type: "datetime-local", half: true },
        { name: "finishTime", label: "Hạn nộp", type: "datetime-local", half: true },
      ]}
      extra={<FileUpload upload={upload} label={row?.fileTitle ? `Thay file đề (đang có: ${row.fileTitle})` : "File đề bài"} />}
      onClose={onClose}
      onSubmit={async (v) => {
        upload.assertReady();
        if (v.finishTime <= v.startTime) throw new Error("Hạn nộp phải sau thời gian bắt đầu.");
        const form = new FormData();
        form.append("Title", v.title);
        form.append("Description", v.description);
        form.append("StartTime", new Date(v.startTime).toISOString());
        form.append("FinishTime", new Date(v.finishTime).toISOString());
        form.append("SubjectId", cls.subjectId!);
        if (!row) form.append("ClassYearId", cls.classYearId);
        if (upload.publicId) {
          form.append("UploadedPublicId", upload.publicId);
          form.append("FileTitle", upload.fileName);
        }
        if (row) await assignmentService.updateAssignment(row.assignmentId, form);
        else await assignmentService.createAssignment(form);
        upload.consume();
      }}
    />
  );
}

export function TeacherAssignments() {
  const p = usePeriod();
  const [form, setForm] = useState<{ row?: TeacherAssignmentListResponse }>();
  const [grading, setGrading] = useState<TeacherAssignmentListResponse>();
  const [version, setVersion] = useState(0);
  return (
    <div className="space-y-6">
      <Hero title="Bài tập" subtitle="Giao bài, theo dõi bài nộp và chấm điểm" icon={ClipboardList} />
      <WithClass year={p.year}>
        {(cls, picker) => (
          <>
            <div className="flex flex-wrap items-center gap-3">
              {picker}
              {p.yearSelect}
              <Button icon={Plus} onClick={() => setForm({})}>Giao bài mới</Button>
            </div>
            <Loader load={() => assignmentService.getAssignments({ ClassYearId: cls.classYearId, SubjectId: cls.subjectId })} deps={[cls.classYearId, cls.subjectId, version]}>
              {(items) =>
                items.length === 0 ? (
                  <Card><Empty text="Chưa giao bài tập nào" /></Card>
                ) : (
                  <div className="grid gap-4 md:grid-cols-2">
                    {items.map((a) => (
                      <Card key={a.assignmentId}>
                        <h3 className="font-semibold">{a.title}</h3>
                        <p className="mt-1 line-clamp-3 text-sm text-slate-600">{a.description}</p>
                        <p className="mt-2 text-xs text-slate-500">Hạn nộp {dateTime(a.finishTime)}</p>
                        {a.fileUrl && (
                          <a href={a.fileUrl} target="_blank" rel="noreferrer" className="mt-2 inline-flex items-center gap-1 text-sm font-semibold text-brand-600">
                            <Paperclip size={14} /> {a.fileTitle ?? "Đề bài"}
                          </a>
                        )}
                        <div className="mt-3 flex items-center justify-end gap-1">
                          <IconButton icon={Pencil} label="Sửa" onClick={() => setForm({ row: a })} />
                          <IconButton
                            icon={Trash2}
                            danger
                            label="Xoá"
                            onClick={async () => {
                              if ((await confirm("Xoá bài tập", `Xoá "${a.title}"?`)) && (await run(() => assignmentService.deleteAssignment(a.assignmentId), "Đã xoá"))) setVersion((v) => v + 1);
                            }}
                          />
                          <Button variant="soft" icon={BarChart3} onClick={() => setGrading(a)}>Bài nộp</Button>
                        </div>
                      </Card>
                    ))}
                  </div>
                )
              }
            </Loader>
            {form && <AssignmentForm cls={cls} row={form.row} onClose={() => (setForm(undefined), setVersion((v) => v + 1))} />}
            {grading && <Submissions assignment={grading} onClose={() => setGrading(undefined)} />}
          </>
        )}
      </WithClass>
    </div>
  );
}

// ─── Duyệt đơn nghỉ phép ────────────────────────────────────────────────────
export function TeacherLeave() {
  const [status, setStatus] = useState<"" | LeaveRequestStatus>("Chờ duyệt");
  const [review, setReview] = useState<{ row: LeaveRequestResponse; approve: boolean; reload: () => void }>();
  return (
    <div className="space-y-6">
      <Hero title="Đơn nghỉ phép" subtitle="Đơn của phụ huynh lớp bạn chủ nhiệm" icon={FileClock} />
      <Tabs
        value={status}
        onChange={setStatus}
        tabs={[{ value: "Chờ duyệt", label: "Chờ duyệt" }, { value: "Đã duyệt", label: "Đã duyệt" }, { value: "Từ chối", label: "Từ chối" }, { value: "", label: "Tất cả" }]}
      />
      <ListCard<LeaveRequestResponse>
        deps={[status]}
        load={({ page }) => leaveRequestService.getHomeroomLeaveRequests({ status: status || undefined, pageNumber: page, pageSize: PAGE_SIZE })}
        rowKey={(r) => r.id}
        empty="Không có đơn nào"
        columns={[
          { label: "Học sinh", render: (r) => <><b>{r.studentName}</b><span className="block text-xs text-slate-400">{r.className} · PH: {r.parentName}</span></> },
          { label: "Thời gian", render: (r) => `${date(r.fromDate)} – ${date(r.toDate)}` },
          {
            label: "Lý do",
            render: (r) => (
              <>
                {r.reason}
                {r.imageUrl && <a href={r.imageUrl} target="_blank" rel="noreferrer" className="ml-2 text-xs font-semibold text-brand-600">Xem ảnh</a>}
              </>
            ),
          },
          { label: "Trạng thái", render: (r) => <Badge tone={statusTone(r.status)}>{r.status}</Badge> },
        ]}
        actions={(row, reload) =>
          row.status === "Chờ duyệt" && (
            <>
              <Button variant="success" onClick={() => setReview({ row, approve: true, reload })}>Duyệt</Button>
              <Button variant="soft" onClick={() => setReview({ row, approve: false, reload })}>Từ chối</Button>
            </>
          )
        }
      />
      {review && (
        <FormModal
          title={`${review.approve ? "Duyệt" : "Từ chối"} đơn của ${review.row.studentName}`}
          submitLabel={review.approve ? "Duyệt đơn" : "Từ chối đơn"}
          fields={[{ name: "note", label: "Ghi chú gửi phụ huynh", type: "textarea", optional: true }]}
          onClose={() => setReview(undefined)}
          onSubmit={async (v) => {
            await leaveRequestService.reviewLeaveRequest(review.row.id, { approve: review.approve, note: v.note });
            review.reload();
          }}
        />
      )}
    </div>
  );
}

// ─── Lịch thi ───────────────────────────────────────────────────────────────
export function TeacherExams() {
  const p = usePeriod();
  const [type, setType] = useState(examTypes[0].value);
  return (
    <div className="space-y-6">
      <Hero title="Lịch coi thi" subtitle="Các ca coi thi được phân công cho bạn" icon={ClipboardList} />
      <div className="flex flex-wrap items-center gap-3">
        <Tabs value={type} onChange={setType} tabs={examTypes} />
        {p.yearSelect}
        {p.termSelect}
      </div>
      <Loader load={() => examScheduleService.getMyExamSchedule({ type, term: p.term, schoolYear: p.year })} deps={[type, p.year, p.term]}>
        {(items) => (
          <Card>
            <Table
              rows={asList(items)}
              rowKey={(e) => e.examScheduleDetailId}
              empty="Chưa có lịch coi thi"
              columns={[
                { label: "Môn", render: (e) => <b>{e.subjectName}</b> },
                { label: "Ngày", render: (e) => date(e.date) },
                { label: "Giờ", render: (e) => `${hm(e.startTime)} - ${hm(e.finishTime)}` },
                { label: "Phòng", render: (e) => e.roomName },
              ]}
            />
          </Card>
        )}
      </Loader>
    </div>
  );
}

// ─── Đồng nghiệp ────────────────────────────────────────────────────────────
function ColleagueDetail({ teacher, onClose }: { teacher: TeacherListItem; onClose: () => void }) {
  const me = useAuth((s) => s.user?.id);
  const navigate = useNavigate();
  return (
    <Modal title="Thông tin giáo viên" onClose={onClose}>
      <div className="flex flex-col items-center gap-2 text-center">
        <Avatar name={teacher.fullName} url={teacher.avatarUrl} size={96} />
        <h3 className="text-lg font-bold text-slate-900">{teacher.fullName}</h3>
        <div className="flex flex-wrap justify-center gap-1.5">
          {teacher.subjectNames?.map((name) => <Badge key={name} tone="blue">{name}</Badge>)}
        </div>
      </div>
      <Loader load={() => teacherService.getTeacherById(teacher.teacherId)} deps={[teacher.teacherId]}>
        {(res) => {
          const t = ((res as { data?: TeacherResponse }).data ?? res) as TeacherResponse;
          return (
            <dl className="mt-4 divide-y divide-slate-100 rounded-xl border border-slate-200 text-sm">
              {([[Mail, "Email", t.email], [Phone, "Điện thoại", t.phoneNumber], [MapPin, "Địa chỉ", t.address]] as const).map(([Icon, label, value]) => (
                <div key={label} className="flex items-center gap-3 px-4 py-2.5">
                  <Icon size={16} className="text-brand-600" />
                  <dt className="w-24 text-slate-500">{label}</dt>
                  <dd className="min-w-0 flex-1 truncate font-medium text-slate-800">{value || "—"}</dd>
                </div>
              ))}
            </dl>
          );
        }}
      </Loader>
      {teacher.userId !== me && (
        <Button
          className="mt-4 w-full justify-center"
          icon={MessagesSquare}
          onClick={() => navigate("/teacher/chat", { state: { userId: teacher.userId, name: teacher.fullName, avatarUrl: teacher.avatarUrl } })}
        >
          Nhắn tin
        </Button>
      )}
    </Modal>
  );
}

export function TeacherColleagues() {
  const [open, setOpen] = useState<TeacherListItem>();
  return (
    <div className="space-y-6">
      <Hero title="Đồng nghiệp" subtitle="Giáo viên trong trường" icon={Users} />
      <ListCard
        search="Tìm theo tên giáo viên..."
        load={({ page, search }) => teacherService.getTeachers({ PageNumber: page, PageSize: PAGE_SIZE, FullName: search || undefined })}
        rowKey={(t) => t.teacherId}
        onRowClick={setOpen}
        columns={[
          { label: "Giáo viên", render: (t) => person(t.fullName, t.avatarUrl) },
          { label: "Môn dạy", render: (t) => t.subjectNames?.join(", ") || "—" },
        ]}
      />
      {open && <ColleagueDetail teacher={open} onClose={() => setOpen(undefined)} />}
    </div>
  );
}

export const TeacherCourses = () => <Courses mode="teacher" />;
export const TeacherEvents = () => <Events canEdit={false} />;
