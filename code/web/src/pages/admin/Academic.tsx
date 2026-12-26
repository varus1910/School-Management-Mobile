import { ArrowUpCircle, BookOpen, Building2, CalendarDays, CalendarRange, Eye, FileUp, Pencil, Plus, Shuffle, Trash2, UserPlus, Users } from "lucide-react";
import { useState } from "react";
import WeekGrid from "../../components/WeekGrid";
import { Badge, Button, confirm, type Field, FormModal, Hero, IconButton, ListCard, Loader, Modal, PAGE_SIZE, pageOf, run, Select, Table, Tabs, type Values } from "../../components/kit";
import { Avatar } from "../../components/ui";
import { date, dayNames, hm, inputDate } from "../../lib/format";
import { examTypes, gradeOptions, termOptions, yearOptions } from "../../lib/options";
import { asList } from "../../lib/list";
import { classYearService } from "../../services/classYear.service";
import { examScheduleService } from "../../services/examSchedule.service";
import { scheduleService } from "../../services/schedule.service";
import { studentService } from "../../services/student.service";
import { subjectService } from "../../services/subject.service";
import { teacherService } from "../../services/teacher.service";
import { useConfig } from "../../store/config";

const teacherOptions = async () => asList(await teacherService.getTeachers({ PageSize: 200 })).map((t) => ({ value: t.teacherId, label: t.fullName }));

// ─── Lớp học ────────────────────────────────────────────────────────────────
function ClassStudents({ classYearId }: { classYearId: string }) {
  const [adding, setAdding] = useState<{ value: string; label: string }[]>();
  return (
    <Loader load={() => studentService.getStudents({ ClassYearId: classYearId, PageSize: 100 })} deps={[classYearId]}>
      {(data, reload) => (
        <>
          <div className="mb-3 flex items-center justify-between">
            <span className="text-sm text-slate-500">{data.totalCount} học sinh</span>
            <Button
              variant="ghost"
              icon={UserPlus}
              onClick={() => run(async () => setAdding(asList(await studentService.getStudents({ PageSize: 500 })).map((s) => ({ value: s.studentId, label: `${s.fullName} (${s.className ?? "chưa có lớp"})` }))), "Chọn học sinh")}
            >
              Xếp học sinh vào lớp
            </Button>
          </div>
          <Table
            rows={asList(data)}
            rowKey={(s) => s.studentId}
            empty="Lớp chưa có học sinh"
            columns={[
              {
                label: "Học sinh",
                render: (s) => (
                  <span className="flex items-center gap-3">
                    <Avatar name={s.fullName} url={s.avatarUrl} size={32} />
                    {s.fullName}
                  </span>
                ),
              },
            ]}
          />
          {adding && (
            <FormModal
              title="Xếp học sinh vào lớp"
              fields={[{ name: "studentId", label: "Học sinh", type: "select", options: adding }]}
              onClose={() => setAdding(undefined)}
              onSubmit={async (v) => (await classYearService.assignStudent(classYearId, { studentId: v.studentId }), reload())}
            />
          )}
        </>
      )}
    </Loader>
  );
}

function PromoteModal({ year, onClose }: { year: number; onClose: () => void }) {
  const [pairs, setPairs] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  return (
    <Modal title={`Lên lớp: ${year} → ${year + 1}`} onClose={onClose}>
      <Loader load={() => Promise.all([classYearService.getClassYears({ schoolYear: String(year), pageSize: 100 }), classYearService.getClassYears({ schoolYear: String(year + 1), pageSize: 100 })])} deps={[year]}>
        {([from, to]) =>
          to.length === 0 ? (
            <p className="text-sm text-slate-500">Chưa có lớp nào của năm học {year + 1}. Hãy tạo lớp cho năm học mới trước.</p>
          ) : (
            <>
              <div className="max-h-80 space-y-2 overflow-y-auto">
                {from.map((c) => (
                  <div key={c.classYearId} className="flex items-center gap-3">
                    <span className="w-24 text-sm font-semibold">{c.className}</span>
                    <Select
                      value={pairs[c.classYearId] ?? ""}
                      onChange={(v) => setPairs((p) => ({ ...p, [c.classYearId]: v }))}
                      placeholder="Không chuyển"
                      options={to.filter((t) => t.grade === c.grade + 1).map((t) => ({ value: t.classYearId, label: t.className }))}
                    />
                  </div>
                ))}
              </div>
              <div className="mt-5 flex justify-end">
                <Button
                  busy={busy}
                  disabled={!Object.values(pairs).some(Boolean)}
                  onClick={async () => {
                    const classPromotes = Object.entries(pairs).filter(([, v]) => v).map(([fromClassYearId, toClassYearId]) => ({ fromClassYearId, toClassYearId }));
                    if (!(await confirm("Xác nhận lên lớp", `Chuyển học sinh của ${classPromotes.length} lớp sang năm học ${year + 1}?`))) return;
                    setBusy(true);
                    if (await run(() => classYearService.promote({ currentSystemYear: year + 1, classPromotes }), "Đã chuyển lớp")) onClose();
                    setBusy(false);
                  }}
                >
                  Thực hiện
                </Button>
              </div>
            </>
          )
        }
      </Loader>
    </Modal>
  );
}

export function ClassesPage() {
  const current = useConfig((s) => s.schoolYear);
  const [year, setYear] = useState(String(current));
  const [grade, setGrade] = useState("");
  const [version, setVersion] = useState(0);
  const [students, setStudents] = useState<{ id: string; name: string }>();
  const [form, setForm] = useState<{ id?: string; initial: Values; teachers: { value: string; label: string }[] }>();
  const [promoting, setPromoting] = useState(false);

  const open = (id?: string, initial: Values = { schoolYear: year }) => run(async () => setForm({ id, initial, teachers: await teacherOptions() }), "Nhập thông tin lớp");

  return (
    <div className="space-y-6">
      <Hero
        title="Lớp học"
        subtitle="Lớp theo năm học và giáo viên chủ nhiệm"
        icon={Building2}
        theme="teal"
        actions={
          <>
            <Button icon={ArrowUpCircle} onClick={() => setPromoting(true)}>Lên lớp</Button>
            <Button icon={Plus} onClick={() => open()}>Thêm lớp</Button>
          </>
        }
      />
      <ListCard
        search="Tìm theo tên lớp..."
        deps={[year, grade, version]}
        filters={
          <>
            <Select className="max-w-52" value={year} onChange={setYear} options={yearOptions(current)} />
            <Select className="max-w-36" value={grade} onChange={setGrade} options={gradeOptions} placeholder="Mọi khối" />
          </>
        }
        load={async ({ page, search }) =>
          pageOf(await classYearService.getClassYears({ schoolYear: year, grade: grade ? Number(grade) : undefined, className: search || undefined, pageSize: 100, sortBy: "ClassName", sortOrder: "asc" }), page)
        }
        rowKey={(c) => c.classYearId}
        onRowClick={(c) => setStudents({ id: c.classYearId, name: c.className })}
        columns={[
          { label: "Lớp", render: (c) => <b>{c.className}</b> },
          { label: "Khối", render: (c) => c.grade },
          { label: "Chủ nhiệm", render: (c) => c.homeRoomTeacher || c.homeRoomName || "–" },
          { label: "Sĩ số", render: (c) => <Badge tone="blue">{c.studentCount}</Badge> },
        ]}
        actions={(c) => (
          <>
            <IconButton icon={Users} label="Học sinh của lớp" onClick={() => setStudents({ id: c.classYearId, name: c.className })} />
            <IconButton icon={Pencil} label="Sửa lớp" onClick={() => open(c.classYearId, { className: c.className, grade: String(c.grade), schoolYear: String(c.schoolYear), homeRoomId: c.homeRoomId })} />
          </>
        )}
      />
      {students && (
        <Modal title={`Lớp ${students.name}`} wide onClose={() => (setStudents(undefined), setVersion((v) => v + 1))}>
          <ClassStudents classYearId={students.id} />
        </Modal>
      )}
      {form && (
        <FormModal
          title={form.id ? "Sửa lớp" : "Thêm lớp"}
          initial={form.initial}
          fields={[
            { name: "className", label: "Tên lớp", placeholder: "10C1" },
            { name: "grade", label: "Khối", type: "select", options: gradeOptions, half: true },
            { name: "schoolYear", label: "Năm học", type: "select", options: yearOptions(current), half: true },
            { name: "homeRoomId", label: "Giáo viên chủ nhiệm", type: "select", options: form.teachers },
          ]}
          onClose={() => setForm(undefined)}
          onSubmit={async (v) => {
            const payload = { className: v.className, grade: Number(v.grade), schoolYear: Number(v.schoolYear), homeRoomId: v.homeRoomId };
            if (form.id) await classYearService.updateClassYear(form.id, payload);
            else await classYearService.createClassYear(payload);
            setVersion((x) => x + 1);
          }}
        />
      )}
      {promoting && <PromoteModal year={Number(year)} onClose={() => (setPromoting(false), setVersion((v) => v + 1))} />}
    </div>
  );
}

// ─── Môn học ────────────────────────────────────────────────────────────────
export function SubjectsPage() {
  const [form, setForm] = useState<{ id?: string; initial: Values }>();
  const [teachers, setTeachers] = useState<{ id: string; name: string }>();
  const [version, setVersion] = useState(0);
  return (
    <div className="space-y-6">
      <Hero title="Môn học" subtitle="Danh sách môn và số tiết tối đa" icon={BookOpen} theme="orange" actions={<Button icon={Plus} onClick={() => setForm({ initial: {} })}>Thêm môn</Button>} />
      <ListCard
        search="Tìm môn học..."
        deps={[version]}
        load={async ({ page, search }) => pageOf(asList(await subjectService.getSubjects()).filter((s) => s.subjectName.toLowerCase().includes(search.toLowerCase())), page)}
        rowKey={(s) => s.subjectId}
        columns={[
          { label: "Môn học", render: (s) => <b>{s.subjectName}</b> },
          { label: "Số tiết tối đa", render: (s) => s.maxPeriod },
        ]}
        actions={(s) => (
          <>
            <IconButton icon={Users} label="Giáo viên dạy môn này" onClick={() => setTeachers({ id: s.subjectId, name: s.subjectName })} />
            <IconButton icon={Pencil} label="Sửa môn" onClick={() => setForm({ id: s.subjectId, initial: { subjectName: s.subjectName, maxPeriod: s.maxPeriod } })} />
          </>
        )}
      />
      {teachers && (
        <Modal title={`Giáo viên dạy ${teachers.name}`} wide onClose={() => setTeachers(undefined)}>
          <Loader load={() => subjectService.getTeachersBySubject(teachers.id)} deps={[teachers.id]}>
            {(data) => (
              <Table
                rows={asList(data)}
                rowKey={(t) => t.teacherSubjectId}
                empty="Chưa có giáo viên"
                columns={[
                  { label: "Giáo viên", render: (t) => t.fullName },
                  { label: "Email", render: (t) => t.email },
                  { label: "Điện thoại", render: (t) => t.phone },
                ]}
              />
            )}
          </Loader>
        </Modal>
      )}
      {form && (
        <FormModal
          title={form.id ? "Sửa môn học" : "Thêm môn học"}
          initial={form.initial}
          fields={[
            { name: "subjectName", label: "Tên môn" },
            { name: "maxPeriod", label: "Số tiết tối đa (1–5)", type: "number" },
          ]}
          onClose={() => setForm(undefined)}
          onSubmit={async (v) => {
            const payload = { subjectName: v.subjectName, maxPeriod: Number(v.maxPeriod) };
            if (form.id) await subjectService.updateSubject(form.id, payload);
            else await subjectService.createSubject(payload);
            setVersion((x) => x + 1);
          }}
        />
      )}
    </div>
  );
}

// ─── Lịch học ───────────────────────────────────────────────────────────────
function ScheduleDetail({ scheduleId }: { scheduleId: string }) {
  const [adding, setAdding] = useState<{ value: string; label: string }[]>();

  // Ghép mọi cặp môn – giáo viên để chọn một lần
  const openAdd = () =>
    run(async () => {
      const subjects = asList(await subjectService.getSubjects());
      const pairs = await Promise.all(subjects.map(async (s) => asList(await subjectService.getTeachersBySubject(s.subjectId)).map((t) => ({ value: t.teacherSubjectId, label: `${s.subjectName} – ${t.fullName}` }))));
      setAdding(pairs.flat());
    }, "Chọn tiết học");

  return (
    <Loader load={() => scheduleService.getScheduleDetails(scheduleId)} deps={[scheduleId]}>
      {(data, reload) => (
        <>
          <div className="mb-3 flex justify-end">
            <Button icon={Plus} onClick={openAdd}>Thêm tiết</Button>
          </div>
          <WeekGrid
            lessons={asList(data)}
            onDelete={async (l) => {
              if ((await confirm("Xoá tiết học", `Xoá tiết ${l.subjectName} (${l.timeRange})?`)) && (await run(() => scheduleService.deleteScheduleDetail(l.scheduleDetailId), "Đã xoá tiết học"))) reload();
            }}
          />
          {adding && (
            <FormModal
              title="Thêm tiết học"
              fields={[
                { name: "teacherSubjectId", label: "Môn – Giáo viên", type: "select", options: adding },
                { name: "dayOfWeek", label: "Thứ", type: "select", options: [1, 2, 3, 4, 5, 6, 7].map((d) => ({ value: String(d % 7), label: dayNames[d] })) },
                { name: "startTime", label: "Bắt đầu", type: "time", half: true },
                { name: "finishTime", label: "Kết thúc", type: "time", half: true },
              ]}
              onClose={() => setAdding(undefined)}
              onSubmit={async (v) => {
                // Backend dùng DayOfWeek của .NET: Chủ nhật = 0
                await scheduleService.createScheduleDetail(scheduleId, { teacherSubjectId: v.teacherSubjectId, dayOfWeek: Number(v.dayOfWeek), startTime: `${v.startTime}:00`, finishTime: `${v.finishTime}:00` });
                reload();
              }}
            />
          )}
        </>
      )}
    </Loader>
  );
}

export function SchedulesPage() {
  const config = useConfig();
  const [year, setYear] = useState(String(config.schoolYear));
  const [term, setTerm] = useState(String(config.term));
  const [version, setVersion] = useState(0);
  const [detail, setDetail] = useState<{ id: string; name: string }>();
  const [form, setForm] = useState<{ id?: string; initial: Values; classes: { value: string; label: string }[] }>();

  const open = (id?: string, initial: Values = { schoolYear: year, term, isActive: true }) =>
    run(async () => {
      const classes = await classYearService.getClassYears({ schoolYear: String(initial.schoolYear), pageSize: 100 });
      setForm({ id, initial, classes: classes.map((c) => ({ value: c.classYearId, label: c.className })) });
    }, "Nhập thông tin lịch");

  return (
    <div className="space-y-6">
      <Hero title="Lịch học" subtitle="Thời khoá biểu của từng lớp" icon={CalendarDays} theme="violet" actions={<Button icon={Plus} onClick={() => open()}>Tạo lịch</Button>} />
      <ListCard
        deps={[year, term, version]}
        filters={
          <>
            <Select className="max-w-52" value={year} onChange={setYear} options={yearOptions(config.schoolYear)} />
            <Select className="max-w-40" value={term} onChange={setTerm} options={termOptions} />
          </>
        }
        load={({ page }) => scheduleService.getSchedules({ pageNumber: page, pageSize: PAGE_SIZE, term, schoolYear: year })}
        rowKey={(s) => s.scheduleId}
        onRowClick={(s) => setDetail({ id: s.scheduleId, name: s.name })}
        columns={[
          { label: "Tên lịch", render: (s) => <b>{s.name}</b> },
          { label: "Lớp", render: (s) => <Badge tone="blue">{s.className}</Badge> },
          { label: "Học kỳ", render: (s) => `HK${s.term} · ${s.schoolYear}` },
          { label: "Trạng thái", render: (s) => <Badge tone={s.isActive ? "green" : "gray"}>{s.isActive ? "Đang áp dụng" : "Tạm tắt"}</Badge> },
        ]}
        actions={(s, reload) => (
          <>
            <IconButton icon={Eye} label="Xem thời khoá biểu" onClick={() => setDetail({ id: s.scheduleId, name: s.name })} />
            <IconButton icon={Pencil} label="Sửa lịch" onClick={() => open(s.scheduleId, { name: s.name, classYearId: s.classYearId, schoolYear: String(s.schoolYear), term: String(s.term), isActive: s.isActive })} />
            <IconButton
              icon={Trash2}
              danger
              label="Xoá lịch"
              onClick={async () => {
                if ((await confirm("Xoá lịch học", `Xoá "${s.name}" cùng toàn bộ tiết học?`)) && (await run(() => scheduleService.deleteSchedule(s.scheduleId), "Đã xoá lịch"))) reload();
              }}
            />
          </>
        )}
      />
      {detail && (
        <Modal title={detail.name} wide onClose={() => setDetail(undefined)}>
          <ScheduleDetail scheduleId={detail.id} />
        </Modal>
      )}
      {form && (
        <FormModal
          title={form.id ? "Sửa lịch" : "Tạo lịch học"}
          initial={form.initial}
          fields={[
            { name: "name", label: "Tên lịch", placeholder: "TKB 10C1 HK1" },
            { name: "classYearId", label: "Lớp", type: "select", options: form.classes },
            { name: "term", label: "Học kỳ", type: "select", options: termOptions },
            { name: "isActive", label: "Đang áp dụng", type: "checkbox" },
          ]}
          onClose={() => setForm(undefined)}
          onSubmit={async (v) => {
            const payload: any = { name: v.name, classYearId: v.classYearId, term: Number(v.term), schoolYear: Number(v.schoolYear), isActive: !!v.isActive };
            if (form.id) await scheduleService.updateSchedule(form.id, payload);
            else await scheduleService.createSchedule(payload);
            setVersion((x) => x + 1);
          }}
        />
      )}
    </div>
  );
}

// ─── Lịch thi ───────────────────────────────────────────────────────────────
function ExamDetail({ examId }: { examId: string }) {
  const [tab, setTab] = useState<"slots" | "students">("slots");
  const [edit, setEdit] = useState<{ id: string; initial: Values; subjects: any[]; teachers: any[] }>();
  const [file, setFile] = useState<File>();
  const [busy, setBusy] = useState(false);
  const [slot, setSlot] = useState("");

  return (
    <Loader load={() => examScheduleService.getScheduleDetails(examId, { pageSize: 100 })} deps={[examId]}>
      {(data, reload) => {
        const slots = asList(data);
        return (
          <div className="space-y-4">
            <Tabs value={tab} onChange={setTab} tabs={[{ value: "slots", label: "Môn thi" }, { value: "students", label: "Phòng thi & số báo danh" }]} />
            {tab === "slots" ? (
              <>
                <div className="flex flex-wrap items-center gap-3 rounded-xl bg-slate-50 p-3 text-sm">
                  <input type="file" accept=".xlsx,.xls" onChange={(e) => setFile(e.target.files?.[0])} className="min-w-0 flex-1" />
                  <Button
                    icon={FileUp}
                    busy={busy}
                    disabled={!file}
                    onClick={async () => {
                      setBusy(true);
                      if (await run(() => examScheduleService.uploadExcel(examId, file!), "Đã nhập lịch thi từ Excel")) reload();
                      setBusy(false);
                    }}
                  >
                    Nhập Excel
                  </Button>
                  <Button
                    variant="danger"
                    icon={Trash2}
                    disabled={slots.length === 0}
                    onClick={async () => {
                      if ((await confirm("Xoá môn thi", "Xoá toàn bộ môn thi của lịch này?")) && (await run(() => examScheduleService.clearScheduleDetails(examId), "Đã xoá"))) reload();
                    }}
                  >
                    Xoá hết
                  </Button>
                  <p className="w-full text-xs text-slate-400">Cột trong file: TeacherEmail, SubjectName, StartTime, FinishTime, Date, RoomName</p>
                </div>
                <Table
                  rows={slots}
                  rowKey={(s) => s.examScheduleDetailId}
                  empty="Chưa có môn thi"
                  columns={[
                    { label: "Môn", render: (s) => <b>{s.subjectName}</b> },
                    { label: "Ngày", render: (s) => date(s.date) },
                    { label: "Giờ", render: (s) => `${hm(s.startTime)} – ${hm(s.finishTime)}` },
                    { label: "Phòng", render: (s) => s.roomName },
                    { label: "Giám thị", render: (s) => s.teacherName },
                  ]}
                  actions={(s) => (
                    <IconButton
                      icon={Pencil}
                      label="Sửa môn thi"
                      onClick={() =>
                        run(async () => {
                          const [subjects, teachers] = await Promise.all([subjectService.getSubjects(), teacherOptions()]);
                          setEdit({
                            id: s.examScheduleDetailId,
                            subjects: asList(subjects).map((x) => ({ value: x.subjectId, label: x.subjectName })),
                            teachers,
                            initial: { subjectId: s.subjectId, teacherId: s.teacherId, roomName: s.roomName, date: inputDate(s.date), startTime: hm(s.startTime), finishTime: hm(s.finishTime) },
                          });
                        }, "Sửa môn thi")
                      }
                    />
                  )}
                />
              </>
            ) : (
              <>
                <div className="flex flex-wrap gap-3">
                  <Select className="max-w-sm" value={slot} onChange={setSlot} placeholder="Chọn môn thi" options={slots.map((s) => ({ value: s.examScheduleDetailId, label: `${s.subjectName} – ${date(s.date)}` }))} />
                  <Button
                    icon={Shuffle}
                    disabled={slots.length === 0}
                    onClick={async () => {
                      if (await confirm("Xếp phòng thi", "Tự động xếp học sinh và đánh số báo danh cho lịch thi này?", false)) {
                        await run(() => examScheduleService.triggerAssignment(examId), "Đã xếp phòng thi");
                        setSlot("");
                      }
                    }}
                  >
                    Xếp tự động
                  </Button>
                </div>
                {slot && (
                  <Loader load={() => examScheduleService.getAssignments(slot, { pageSize: 200 })} deps={[slot]}>
                    {(list) => (
                      <Table
                        rows={asList(list)}
                        rowKey={(a) => a.examStudentAssignmentId}
                        empty="Chưa xếp học sinh"
                        columns={[
                          { label: "Số báo danh", render: (a) => <b>{a.identificationNumber}</b> },
                          { label: "Học sinh", render: (a) => a.studentName },
                        ]}
                      />
                    )}
                  </Loader>
                )}
              </>
            )}
            {edit && (
              <FormModal
                title="Sửa môn thi"
                initial={edit.initial}
                fields={[
                  { name: "subjectId", label: "Môn", type: "select", options: edit.subjects },
                  { name: "teacherId", label: "Giám thị", type: "select", options: edit.teachers },
                  { name: "roomName", label: "Phòng" },
                  { name: "date", label: "Ngày thi", type: "date" },
                  { name: "startTime", label: "Bắt đầu", type: "time", half: true },
                  { name: "finishTime", label: "Kết thúc", type: "time", half: true },
                ]}
                onClose={() => setEdit(undefined)}
                onSubmit={async (v) => {
                  await examScheduleService.updateDetail(edit.id, { ...(v as any), startTime: `${v.startTime}:00`, finishTime: `${v.finishTime}:00` });
                  reload();
                }}
              />
            )}
          </div>
        );
      }}
    </Loader>
  );
}

export function ExamsPage() {
  const config = useConfig();
  const [year, setYear] = useState(String(config.schoolYear));
  const [term, setTerm] = useState(String(config.term));
  const [type, setType] = useState("");
  const [version, setVersion] = useState(0);
  const [detail, setDetail] = useState<{ id: string; title: string }>();
  const [form, setForm] = useState<{ id?: string; initial: Values }>();
  const fields: Field[] = [
    { name: "title", label: "Tiêu đề" },
    { name: "type", label: "Loại", type: "select", options: examTypes, half: true },
    { name: "grade", label: "Khối", type: "select", options: gradeOptions, half: true },
    { name: "term", label: "Học kỳ", type: "select", options: termOptions, half: true },
    { name: "schoolYear", label: "Năm học", type: "select", options: yearOptions(config.schoolYear), half: true },
    { name: "isActive", label: "Công bố cho học sinh", type: "checkbox" },
  ];

  return (
    <div className="space-y-6">
      <Hero title="Lịch thi" subtitle="Kỳ thi, môn thi, phòng thi và số báo danh" icon={CalendarRange} theme="rose" actions={<Button icon={Plus} onClick={() => setForm({ initial: { term, schoolYear: year, isActive: true } })}>Tạo lịch thi</Button>} />
      <ListCard
        search="Tìm theo tiêu đề..."
        deps={[year, term, type, version]}
        filters={
          <>
            <Select className="max-w-52" value={year} onChange={setYear} options={yearOptions(config.schoolYear)} />
            <Select className="max-w-40" value={term} onChange={setTerm} options={termOptions} />
            <Select className="max-w-36" value={type} onChange={setType} options={examTypes} placeholder="Mọi loại" />
          </>
        }
        load={({ page, search }) => examScheduleService.getAllSchedules({ pageNumber: page, pageSize: PAGE_SIZE, title: search || undefined, type: type || undefined, term: Number(term), schoolYear: Number(year) })}
        rowKey={(e) => e.examScheduleId}
        onRowClick={(e) => setDetail({ id: e.examScheduleId, title: e.title })}
        columns={[
          { label: "Tiêu đề", render: (e) => <b>{e.title}</b> },
          { label: "Loại", render: (e) => <Badge tone="blue">{e.type}</Badge> },
          { label: "Khối", render: (e) => e.grade },
          { label: "Trạng thái", render: (e) => <Badge tone={e.isActive ? "green" : "gray"}>{e.isActive ? "Đã công bố" : "Nháp"}</Badge> },
        ]}
        actions={(e, reload) => (
          <>
            <IconButton icon={Eye} label="Môn thi" onClick={() => setDetail({ id: e.examScheduleId, title: e.title })} />
            <IconButton icon={Pencil} label="Sửa" onClick={() => setForm({ id: e.examScheduleId, initial: { title: e.title, type: e.type, grade: String(e.grade), term: String(e.term), schoolYear: String(e.schoolYear), isActive: e.isActive } })} />
            <IconButton
              icon={Trash2}
              danger
              label="Xoá"
              onClick={async () => {
                if ((await confirm("Xoá lịch thi", `Xoá "${e.title}"?`)) && (await run(() => examScheduleService.deleteSchedule(e.examScheduleId), "Đã xoá lịch thi"))) reload();
              }}
            />
          </>
        )}
      />
      {detail && (
        <Modal title={detail.title} wide onClose={() => setDetail(undefined)}>
          <ExamDetail examId={detail.id} />
        </Modal>
      )}
      {form && (
        <FormModal
          title={form.id ? "Sửa lịch thi" : "Tạo lịch thi"}
          initial={form.initial}
          fields={fields}
          onClose={() => setForm(undefined)}
          onSubmit={async (v) => {
            const payload = { title: v.title, type: v.type, grade: Number(v.grade), term: Number(v.term), schoolYear: Number(v.schoolYear), isActive: !!v.isActive };
            if (form.id) await examScheduleService.updateSchedule(form.id, payload);
            else await examScheduleService.createSchedule(payload);
            setVersion((x) => x + 1);
          }}
        />
      )}
    </div>
  );
}
