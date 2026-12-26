import { Eye, GraduationCap, HeartHandshake, KeyRound, Lock, Pencil, Plus, Shield, Unlink, Unlock, UserCog, UserRound, Users } from "lucide-react";
import { useState } from "react";
import { Badge, Button, confirm, type Field, FormModal, Hero, IconButton, ListCard, Loader, Modal, PAGE_SIZE, run, Select, Table, type Values } from "../../components/kit";
import { Avatar, Card } from "../../components/ui";
import { asList } from "../../lib/list";
import { date, inputDate } from "../../lib/format";
import { classYearService } from "../../services/classYear.service";
import { parentService } from "../../services/parent.service";
import { roleService } from "../../services/role.service";
import { studentService } from "../../services/student.service";
import { subjectService } from "../../services/subject.service";
import { teacherService } from "../../services/teacher.service";
import { teacherSubjectService } from "../../services/teacherSubject.service";
import { userService } from "../../services/user.service";
import { useConfig } from "../../store/config";

const person = (name: string, url?: string | null, sub?: string) => (
  <span className="flex items-center gap-3">
    <Avatar name={name} url={url} size={36} />
    <span className="min-w-0">
      <span className="block font-semibold text-slate-800">{name}</span>
      {sub && <span className="block text-xs text-slate-400">{sub}</span>}
    </span>
  </span>
);

const contactFields: Field[] = [
  { name: "fullName", label: "Họ và tên" },
  { name: "email", label: "Email", type: "email", half: true },
  { name: "phone", label: "Số điện thoại", half: true },
  { name: "birthday", label: "Ngày sinh", type: "date", half: true },
  { name: "address", label: "Địa chỉ", half: true },
];

const roleLabels: Record<string, string> = { Admin: "Quản trị viên", Teacher: "Giáo viên", Student: "Học sinh", Parent: "Phụ huynh" };
const roleOptions = Object.entries(roleLabels).map(([value, label]) => ({ value, label }));
const passwordHint = "Tối thiểu 8 ký tự, có chữ hoa, chữ thường và số";

const isLocked = (lockoutEnd?: string | null) => !!lockoutEnd && new Date(lockoutEnd) > new Date();

// ─── Người dùng ─────────────────────────────────────────────────────────────
type UserModal = { kind: "create"; options: Values; reload: () => void } | { kind: "edit" | "password" | "role"; id: string; initial: Values; reload: () => void };

export function UsersPage() {
  const schoolYear = useConfig((s) => s.schoolYear);
  const [role, setRole] = useState("");
  const [modal, setModal] = useState<UserModal>();
  const [version, setVersion] = useState(0);
  const refresh = () => setVersion((v) => v + 1);

  async function openCreate() {
    await run(async () => {
      const [classes, subjects, students] = await Promise.all([
        classYearService.getClassYears({ schoolYear: String(schoolYear), pageSize: 100 }),
        subjectService.getSubjects(),
        studentService.getStudents({ PageSize: 500 }),
      ]);
      setModal({
        kind: "create",
        reload: refresh,
        options: {
          classes: classes.map((c) => ({ value: c.classYearId, label: c.className })),
          subjects: asList(subjects).map((s) => ({ value: s.subjectId, label: s.subjectName })),
          students: asList(students).map((s) => ({ value: s.studentId, label: `${s.fullName} (${s.className ?? "?"})` })),
        },
      });
    }, "Đã sẵn sàng nhập thông tin");
  }

  async function openEdit(id: string) {
    await run(async () => {
      const u = await userService.getUserById(id);
      setModal({ kind: "edit", id, reload: refresh, initial: { fullName: u.fullName, email: u.email, phone: u.phoneNumber, birthday: inputDate(u.birthday), address: u.address } });
    }, "Đã tải thông tin");
  }

  async function toggleLock(id: string, name: string, locked: boolean) {
    if (!(await confirm(locked ? "Mở khoá tài khoản" : "Khoá tài khoản", `${locked ? "Mở khoá" : "Khoá"} tài khoản của ${name}?`, !locked))) return;
    const until = new Date();
    until.setFullYear(until.getFullYear() + 100);
    if (await run(() => userService.updateStatus(id, { lockoutEnd: locked ? null : until.toISOString() }), locked ? "Đã mở khoá" : "Đã khoá tài khoản")) refresh();
  }

  return (
    <div className="space-y-6">
      <Hero title="Người dùng" subtitle="Tài khoản đăng nhập của toàn trường" icon={Users} actions={<Button icon={Plus} onClick={openCreate}>Thêm người dùng</Button>} />
      <ListCard
        search="Tìm theo họ tên..."
        deps={[role, version]}
        filters={<Select className="max-w-48" value={role} onChange={setRole} options={roleOptions} placeholder="Mọi vai trò" />}
        load={({ page, search }) => userService.getUsers({ PageNumber: page, PageSize: PAGE_SIZE, FullName: search || undefined, Role: role || undefined })}
        rowKey={(u) => u.userId}
        columns={[
          { label: "Người dùng", render: (u) => person(u.fullName, u.avatarUrl, u.userName) },
          { label: "Vai trò", render: (u) => <Badge tone="blue">{roleLabels[u.role] ?? u.role}</Badge> },
          { label: "Ngày tạo", render: (u) => date(u.createdAt) },
          { label: "Trạng thái", render: (u) => <Badge tone={isLocked(u.lockoutEnd) ? "red" : "green"}>{isLocked(u.lockoutEnd) ? "Đã khoá" : "Hoạt động"}</Badge> },
        ]}
        actions={(u) => (
          <>
            <IconButton icon={Pencil} label="Sửa thông tin" onClick={() => openEdit(u.userId)} />
            <IconButton icon={UserCog} label="Đổi vai trò" onClick={() => setModal({ kind: "role", id: u.userId, reload: refresh, initial: { roleId: u.role } })} />
            <IconButton icon={KeyRound} label="Đặt lại mật khẩu" onClick={() => setModal({ kind: "password", id: u.userId, reload: refresh, initial: {} })} />
            <IconButton icon={isLocked(u.lockoutEnd) ? Unlock : Lock} label={isLocked(u.lockoutEnd) ? "Mở khoá" : "Khoá"} danger={!isLocked(u.lockoutEnd)} onClick={() => toggleLock(u.userId, u.fullName, isLocked(u.lockoutEnd))} />
          </>
        )}
      />

      {modal?.kind === "create" && (
        <FormModal
          title="Thêm người dùng"
          onClose={() => setModal(undefined)}
          fields={[
            { name: "roleId", label: "Vai trò", type: "select", options: roleOptions },
            { name: "username", label: "Tên đăng nhập", half: true },
            { name: "password", label: "Mật khẩu", type: "password", half: true, placeholder: passwordHint },
            ...contactFields,
            { name: "classYearId", label: "Lớp", type: "select", options: modal.options.classes, show: (v) => v.roleId === "Student" },
            { name: "subjectId", label: "Môn giảng dạy", type: "multiselect", options: modal.options.subjects, optional: true, show: (v) => v.roleId === "Teacher" },
            { name: "studentIds", label: "Con (học sinh)", type: "multiselect", options: modal.options.students, optional: true, show: (v) => v.roleId === "Parent" },
            { name: "relationship", label: "Quan hệ", half: true, optional: true, placeholder: "Bố, Mẹ...", show: (v) => v.roleId === "Parent" },
          ]}
          onSubmit={async (v) => {
            await userService.createUser(v as any);
            modal.reload();
          }}
        />
      )}
      {modal?.kind === "edit" && (
        <FormModal title="Sửa thông tin" initial={modal.initial} fields={contactFields} onClose={() => setModal(undefined)} onSubmit={async (v) => (await userService.updateUser(modal.id, v), modal.reload())} />
      )}
      {modal?.kind === "role" && (
        <FormModal title="Đổi vai trò" initial={modal.initial} fields={[{ name: "roleId", label: "Vai trò", type: "select", options: roleOptions }]} onClose={() => setModal(undefined)} onSubmit={async (v) => (await userService.updateRole(modal.id, { roleId: v.roleId }), modal.reload())} />
      )}
      {modal?.kind === "password" && (
        <FormModal title="Đặt lại mật khẩu" fields={[{ name: "newPassword", label: "Mật khẩu mới", type: "password", placeholder: passwordHint }]} onClose={() => setModal(undefined)} onSubmit={(v) => userService.resetPassword(modal.id, { newPassword: v.newPassword })} />
      )}
    </div>
  );
}

// ─── Vai trò ────────────────────────────────────────────────────────────────
export function RolesPage() {
  const [editing, setEditing] = useState<{ id?: string; name: string; reload?: () => void }>();
  const [version, setVersion] = useState(0);
  return (
    <div className="space-y-6">
      <Hero title="Vai trò" subtitle="Nhóm quyền của hệ thống" icon={Shield} theme="violet" actions={<Button icon={Plus} onClick={() => setEditing({ name: "" })}>Thêm vai trò</Button>} />
      <ListCard
        deps={[version]}
        load={({ page }) => roleService.getRoles({ pageNumber: page, pageSize: PAGE_SIZE })}
        rowKey={(r) => r.roleId}
        columns={[
          { label: "Tên vai trò", render: (r) => <b>{r.name}</b> },
          { label: "Tên chuẩn hoá", render: (r) => r.normalizedName },
        ]}
        actions={(r) => <IconButton icon={Pencil} label="Đổi tên" onClick={() => setEditing({ id: r.roleId, name: r.name })} />}
      />
      {editing && (
        <FormModal
          title={editing.id ? "Đổi tên vai trò" : "Thêm vai trò"}
          initial={{ name: editing.name }}
          fields={[{ name: "name", label: "Tên vai trò" }]}
          onClose={() => setEditing(undefined)}
          onSubmit={async (v) => {
            if (editing.id) await roleService.updateRole(editing.id, { name: v.name });
            else await roleService.createRole({ name: v.name });
            setVersion((x) => x + 1);
          }}
        />
      )}
    </div>
  );
}

// ─── Học sinh ───────────────────────────────────────────────────────────────
function Info({ rows }: { rows: [string, React.ReactNode][] }) {
  return (
    <dl className="grid gap-3 sm:grid-cols-2">
      {rows.map(([label, value]) => (
        <div key={label} className="rounded-xl bg-slate-50 px-4 py-3">
          <dt className="text-xs text-slate-400 uppercase">{label}</dt>
          <dd className="mt-0.5 text-sm font-medium break-words">{value || "–"}</dd>
        </div>
      ))}
    </dl>
  );
}

export function StudentsPage() {
  const schoolYear = useConfig((s) => s.schoolYear);
  const [classId, setClassId] = useState("");
  const [version, setVersion] = useState(0);
  const [detail, setDetail] = useState<string>();
  const [edit, setEdit] = useState<{ id: string; initial: Values }>();
  const [move, setMove] = useState<{ id: string; options: { value: string; label: string }[] }>();
  const refresh = () => setVersion((v) => v + 1);
  const loadClasses = () => classYearService.getClassYears({ schoolYear: String(schoolYear), pageSize: 100 });

  return (
    <div className="space-y-6">
      <Hero title="Học sinh" subtitle="Hồ sơ và lớp học của học sinh. Tạo mới ở trang Người dùng." icon={GraduationCap} theme="sky" />
      <ListCard
        search="Tìm theo họ tên..."
        deps={[classId, version]}
        filters={
          <Loader load={loadClasses} deps={[schoolYear]}>
            {(classes) => <Select value={classId} onChange={setClassId} placeholder="Mọi lớp" options={classes.map((c) => ({ value: c.classYearId, label: c.className }))} />}
          </Loader>
        }
        load={({ page, search }) => studentService.getStudents({ PageNumber: page, PageSize: PAGE_SIZE, FullName: search || undefined, ClassYearId: classId || undefined })}
        rowKey={(s) => s.studentId}
        onRowClick={(s) => setDetail(s.studentId)}
        columns={[
          { label: "Học sinh", render: (s) => person(s.fullName, s.avatarUrl) },
          { label: "Lớp", render: (s) => (s.className ? <Badge tone="blue">{s.className}</Badge> : "–") },
          { label: "Khối", render: (s) => s.grade },
        ]}
        actions={(s) => (
          <>
            <IconButton icon={Eye} label="Xem hồ sơ" onClick={() => setDetail(s.studentId)} />
            <IconButton
              icon={Pencil}
              label="Sửa hồ sơ"
              onClick={() =>
                run(async () => {
                  const x = await studentService.getStudentById(s.studentId);
                  setEdit({ id: s.studentId, initial: { fullName: x.fullName, email: x.email, phone: x.phoneNumber, birthday: inputDate(x.birthday), address: x.address } });
                }, "Đã tải hồ sơ")
              }
            />
            <IconButton icon={UserCog} label="Chuyển lớp" onClick={() => run(async () => setMove({ id: s.studentId, options: (await loadClasses()).map((c) => ({ value: c.classYearId, label: c.className })) }), "Chọn lớp mới")} />
          </>
        )}
      />
      {detail && (
        <Modal title="Hồ sơ học sinh" onClose={() => setDetail(undefined)} wide>
          <Loader load={() => studentService.getStudentById(detail)} deps={[detail]}>
            {(s) => (
              <div className="space-y-4">
                {person(s.fullName, s.avatarUrl, s.email)}
                <Info rows={[["Số điện thoại", s.phoneNumber], ["Ngày sinh", s.birthday && date(s.birthday)], ["Địa chỉ", s.address], ["Các lớp đã học", s.classYearSub?.map((c) => `${c.className} (${c.schoolYear})`).join(", ")]]} />
              </div>
            )}
          </Loader>
        </Modal>
      )}
      {edit && <FormModal title="Sửa hồ sơ học sinh" initial={edit.initial} fields={contactFields} onClose={() => setEdit(undefined)} onSubmit={async (v) => (await studentService.updateStudent(edit.id, v), refresh())} />}
      {move && (
        <FormModal title="Chuyển lớp" fields={[{ name: "classYearId", label: "Lớp mới", type: "select", options: move.options }]} onClose={() => setMove(undefined)} onSubmit={async (v) => (await studentService.updateClass(move.id, { classYearId: v.classYearId }), refresh())} />
      )}
    </div>
  );
}

// ─── Giáo viên ──────────────────────────────────────────────────────────────
function TeacherSubjects({ teacherId }: { teacherId: string }) {
  const [adding, setAdding] = useState("");
  return (
    <Loader load={() => Promise.all([teacherService.getTeacherSubjects(teacherId), subjectService.getSubjects()])} deps={[teacherId]}>
      {([mine, all], reload) => {
        const owned = asList(mine);
        const free = asList(all).filter((s) => !owned.some((m) => m.subjectId === s.subjectId));
        return (
          <div className="space-y-3">
            <h3 className="font-semibold">Môn giảng dạy</h3>
            <div className="flex flex-wrap gap-2">
              {owned.length === 0 && <span className="text-sm text-slate-400">Chưa phân công môn</span>}
              {owned.map((m) => (
                <span key={m.teacherSubjectId} className="flex items-center gap-1 rounded-full bg-brand-50 py-1 pr-1 pl-3 text-sm font-medium text-brand-700">
                  {m.subjectName}
                  <IconButton
                    icon={Unlink}
                    danger
                    label={`Gỡ môn ${m.subjectName}`}
                    onClick={async () => {
                      if ((await confirm("Gỡ môn", `Gỡ môn ${m.subjectName} khỏi giáo viên này?`)) && (await run(() => teacherSubjectService.removeSubject(m.teacherSubjectId), "Đã gỡ môn"))) reload();
                    }}
                  />
                </span>
              ))}
            </div>
            <div className="flex gap-2">
              <Select value={adding} onChange={setAdding} placeholder="Chọn môn để thêm" options={free.map((s) => ({ value: s.subjectId, label: s.subjectName }))} />
              <Button
                icon={Plus}
                disabled={!adding}
                onClick={async () => {
                  if (await run(() => teacherSubjectService.assignSubject({ teacherId, subjectId: adding }), "Đã thêm môn")) {
                    setAdding("");
                    reload();
                  }
                }}
              >
                Thêm
              </Button>
            </div>
          </div>
        );
      }}
    </Loader>
  );
}

export function TeachersPage() {
  const [version, setVersion] = useState(0);
  const [detail, setDetail] = useState<string>();
  const [edit, setEdit] = useState<{ id: string; initial: Values }>();
  return (
    <div className="space-y-6">
      <Hero title="Giáo viên" subtitle="Hồ sơ và phân công môn dạy. Tạo mới ở trang Người dùng." icon={UserRound} theme="violet" />
      <ListCard
        search="Tìm theo họ tên..."
        deps={[version]}
        load={({ page, search }) => teacherService.getTeachers({ PageNumber: page, PageSize: PAGE_SIZE, FullName: search || undefined })}
        rowKey={(t) => t.teacherId}
        onRowClick={(t) => setDetail(t.teacherId)}
        columns={[
          { label: "Giáo viên", render: (t) => person(t.fullName, t.avatarUrl) },
          { label: "Môn dạy", render: (t) => <span className="flex flex-wrap gap-1">{t.subjectNames?.map((s) => <Badge key={s} tone="blue">{s}</Badge>)}</span> },
        ]}
        actions={(t) => (
          <>
            <IconButton icon={Eye} label="Xem hồ sơ" onClick={() => setDetail(t.teacherId)} />
            <IconButton
              icon={Pencil}
              label="Sửa hồ sơ"
              onClick={() =>
                run(async () => {
                  const x = await teacherService.getTeacherById(t.teacherId);
                  setEdit({ id: t.teacherId, initial: { fullName: x.fullName, email: x.email, phoneNumber: x.phoneNumber, birthday: inputDate(x.birthday), address: x.address } });
                }, "Đã tải hồ sơ")
              }
            />
          </>
        )}
      />
      {detail && (
        <Modal title="Hồ sơ giáo viên" wide onClose={() => (setDetail(undefined), setVersion((v) => v + 1))}>
          <Loader load={() => teacherService.getTeacherById(detail)} deps={[detail]}>
            {(t) => (
              <div className="space-y-4">
                {person(t.fullName, t.avatarUrl, t.email)}
                <Info rows={[["Số điện thoại", t.phoneNumber], ["Ngày sinh", t.birthday && date(t.birthday)], ["Địa chỉ", t.address]]} />
                <TeacherSubjects teacherId={detail} />
              </div>
            )}
          </Loader>
        </Modal>
      )}
      {edit && (
        <FormModal
          title="Sửa hồ sơ giáo viên"
          initial={edit.initial}
          fields={contactFields.map((f) => (f.name === "phone" ? { ...f, name: "phoneNumber" } : f))}
          onClose={() => setEdit(undefined)}
          onSubmit={async (v) => (await teacherService.updateTeacher(edit.id, v), setVersion((x) => x + 1))}
        />
      )}
    </div>
  );
}

// ─── Phụ huynh ──────────────────────────────────────────────────────────────
function ParentDetail({ parentId }: { parentId: string }) {
  const [linking, setLinking] = useState<{ value: string; label: string }[]>();
  return (
    <Loader load={() => parentService.getParentById(parentId)} deps={[parentId]}>
      {(p, reload) => (
        <div className="space-y-4">
          {person(p.fullName ?? "", p.avatarUrl, p.email ?? "")}
          <Info rows={[["Số điện thoại", p.phoneNumber], ["Địa chỉ", p.address]]} />
          <Card
            title="Con của phụ huynh"
            action={
              <Button
                variant="ghost"
                icon={Plus}
                onClick={() => run(async () => setLinking(asList(await studentService.getStudents({ PageSize: 500 })).map((s) => ({ value: s.studentId, label: `${s.fullName} (${s.className ?? "?"})` }))), "Chọn học sinh")}
              >
                Gắn con
              </Button>
            }
          >
            <Table
              rows={p.children}
              rowKey={(c) => c.studentId}
              empty="Chưa gắn học sinh nào"
              columns={[
                { label: "Học sinh", render: (c) => person(c.fullName ?? "", c.avatarUrl) },
                { label: "Lớp", render: (c) => c.className ?? "–" },
                { label: "Quan hệ", render: (c) => c.relationship ?? "–" },
              ]}
              actions={(c) => (
                <IconButton
                  icon={Unlink}
                  danger
                  label="Gỡ liên kết"
                  onClick={async () => {
                    if ((await confirm("Gỡ liên kết", `Gỡ ${c.fullName} khỏi phụ huynh này?`)) && (await run(() => parentService.unlinkChild(parentId, c.studentId), "Đã gỡ liên kết"))) reload();
                  }}
                />
              )}
            />
          </Card>
          {linking && (
            <FormModal
              title="Gắn con cho phụ huynh"
              fields={[
                { name: "studentId", label: "Học sinh", type: "select", options: linking },
                { name: "relationship", label: "Quan hệ", optional: true, placeholder: "Bố, Mẹ..." },
              ]}
              onClose={() => setLinking(undefined)}
              onSubmit={async (v) => (await parentService.linkChild(parentId, { studentId: v.studentId, relationship: v.relationship }), reload())}
            />
          )}
        </div>
      )}
    </Loader>
  );
}

export function ParentsPage() {
  const [detail, setDetail] = useState<string>();
  const [version, setVersion] = useState(0);
  return (
    <div className="space-y-6">
      <Hero title="Phụ huynh" subtitle="Liên kết phụ huynh với học sinh. Tạo mới ở trang Người dùng." icon={HeartHandshake} theme="teal" />
      <ListCard
        search="Tìm theo họ tên..."
        deps={[version]}
        load={({ page, search }) => parentService.getParents({ pageNumber: page, pageSize: PAGE_SIZE, fullName: search || undefined })}
        rowKey={(p) => p.parentId}
        onRowClick={(p) => setDetail(p.parentId)}
        columns={[
          { label: "Phụ huynh", render: (p) => person(p.fullName ?? "", p.avatarUrl, p.email ?? "") },
          { label: "Số điện thoại", render: (p) => p.phoneNumber },
          { label: "Số con", render: (p) => <Badge tone={p.childrenCount ? "green" : "amber"}>{p.childrenCount}</Badge> },
        ]}
        actions={(p) => <IconButton icon={Eye} label="Xem và gắn con" onClick={() => setDetail(p.parentId)} />}
      />
      {detail && (
        <Modal title="Hồ sơ phụ huynh" wide onClose={() => (setDetail(undefined), setVersion((v) => v + 1))}>
          <ParentDetail parentId={detail} />
        </Modal>
      )}
    </div>
  );
}

