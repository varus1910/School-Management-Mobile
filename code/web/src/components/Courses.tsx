import { BookOpen, Check, FileText, Library, Paperclip, Pencil, PlayCircle, Plus, Trash2, X } from "lucide-react";
import { useState } from "react";
import { money } from "../lib/format";
import { asList } from "../lib/list";
import { courseService } from "../services/course.service";
import { lessonAssignmentService, lessonService, lessonVideoService } from "../services/lesson.service";
import { paymentService } from "../services/payment.service";
import { teacherService } from "../services/teacher.service";
import type { CourseResponse } from "../types/course";
import type { PaymentResponse } from "../types/payment";
import FileUpload, { useUploadField } from "./FileUpload";
import { Badge, Button, confirm, FormModal, Hero, IconButton, Loader, Modal, Pager, PAGE_SIZE, run, SearchBox, statusTone, Tabs, toast, type Values } from "./kit";
import PaymentModal from "./PaymentModal";
import { Card, Empty } from "./ui";

export type CourseMode = "admin" | "teacher" | "student";

const statusLabel: Record<string, string> = { Pending: "Chờ duyệt", Approved: "Đã duyệt", Rejected: "Từ chối" };
const covers = ["from-blue-500 to-indigo-700", "from-teal-500 to-emerald-700", "from-orange-400 to-rose-600", "from-violet-500 to-purple-800", "from-sky-500 to-blue-700"];
const coverOf = (name: string) => covers[[...name].reduce((s, c) => s + c.charCodeAt(0), 0) % covers.length];

const youtubeId = (url: string) => url.match(/(?:youtu\.be\/|v=|embed\/|shorts\/)([\w-]{11})/)?.[1];

// ─── Nội dung khoá học: bài giảng, video, bài tập ───────────────────────────
type Editing = { kind: "lesson" | "video" | "assignment"; lessonId?: string; id?: string; initial: Values };

function AssignmentForm({ editing, onClose, onDone }: { editing: Editing; onClose: () => void; onDone: () => void }) {
  const upload = useUploadField("assignment");
  return (
    <FormModal
      title={editing.id ? "Sửa bài tập" : "Thêm bài tập"}
      initial={editing.initial}
      fields={[
        { name: "title", label: "Tiêu đề" },
        { name: "description", label: "Mô tả", type: "textarea" },
        { name: "orderIndex", label: "Thứ tự", type: "number" },
      ]}
      extra={!editing.id && <FileUpload upload={upload} label="File đính kèm" />}
      onClose={onClose}
      onSubmit={async (v) => {
        const base = { title: v.title, description: v.description, orderIndex: Number(v.orderIndex) };
        if (editing.id) await lessonAssignmentService.updateLessonAssignment(editing.id, { ...base, fileUrl: v.fileUrl, fileTitle: v.fileTitle });
        else {
          upload.assertReady();
          await lessonAssignmentService.createLessonAssignment({ ...base, lessonId: editing.lessonId!, uploadedPublicId: upload.publicId, fileTitle: upload.fileName });
          upload.consume();
        }
        onDone();
      }}
    />
  );
}

function LessonBody({ lessonId, canEdit, enrolled, version, onEdit, onChanged }: {
  lessonId: string;
  canEdit: boolean;
  enrolled: boolean;
  version: number;
  onEdit: (e: Editing) => void;
  onChanged: () => void;
}) {
  const [playing, setPlaying] = useState<string>();
  const remove = async (text: string, action: () => Promise<unknown>) => {
    if ((await confirm("Xoá", text)) && (await run(action, "Đã xoá"))) onChanged();
  };
  return (
    <Loader
      load={() => Promise.all([lessonVideoService.getLessonVideos({ lessonId, pageSize: 100 }), lessonAssignmentService.getLessonAssignments({ lessonId, pageSize: 100 })])}
      deps={[lessonId, version]}
    >
      {([videoData, assignmentData]) => {
        const videos = asList(videoData).sort((a, b) => a.orderIndex - b.orderIndex);
        const tasks = asList(assignmentData).sort((a, b) => a.orderIndex - b.orderIndex);
        return (
          <div className="space-y-2 pt-3">
            {videos.map((v) => {
              const open = enrolled || v.isPreview;
              const id = youtubeId(v.url);
              return (
                <div key={v.id} className="rounded-xl bg-slate-50 p-3">
                  <div className="flex items-center gap-3">
                    <PlayCircle size={20} className={open ? "text-brand-600" : "text-slate-300"} />
                    <button
                      disabled={!open}
                      onClick={() => (id ? setPlaying(playing === v.id ? undefined : v.id) : window.open(v.url, "_blank", "noopener"))}
                      className="min-w-0 flex-1 truncate text-left text-sm font-medium disabled:cursor-not-allowed disabled:text-slate-400"
                    >
                      {v.name}
                    </button>
                    {v.isPreview && <Badge tone="green">Học thử</Badge>}
                    {canEdit && (
                      <>
                        <IconButton icon={Pencil} label="Sửa video" onClick={() => onEdit({ kind: "video", id: v.id, lessonId, initial: { name: v.name, url: v.url, duration: v.duration, orderIndex: v.orderIndex, isPreview: v.isPreview } })} />
                        <IconButton icon={Trash2} danger label="Xoá video" onClick={() => remove(`Xoá video "${v.name}"?`, () => lessonVideoService.deleteLessonVideo(v.id))} />
                      </>
                    )}
                  </div>
                  {playing === v.id && id && <iframe className="mt-3 aspect-video w-full rounded-lg" src={`https://www.youtube.com/embed/${id}`} title={v.name} allowFullScreen />}
                </div>
              );
            })}
            {tasks.map((a) => (
              <div key={a.id} className="flex items-center gap-3 rounded-xl bg-amber-50/60 p-3">
                <FileText size={20} className="text-amber-600" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium">{a.title}</span>
                  <span className="block truncate text-xs text-slate-500">{a.description}</span>
                </span>
                {a.fileUrl && enrolled && (
                  <a href={a.fileUrl} target="_blank" rel="noreferrer" className="flex items-center gap-1 text-xs font-semibold text-brand-600">
                    <Paperclip size={14} /> Tải file
                  </a>
                )}
                {canEdit && (
                  <>
                    <IconButton icon={Pencil} label="Sửa bài tập" onClick={() => onEdit({ kind: "assignment", id: a.id, lessonId, initial: { title: a.title, description: a.description, orderIndex: a.orderIndex, fileUrl: a.fileUrl, fileTitle: a.fileTitle } })} />
                    <IconButton icon={Trash2} danger label="Xoá bài tập" onClick={() => remove(`Xoá bài tập "${a.title}"?`, () => lessonAssignmentService.deleteLessonAssignment(a.id))} />
                  </>
                )}
              </div>
            ))}
            {videos.length + tasks.length === 0 && <p className="text-sm text-slate-400">Chưa có nội dung</p>}
            {canEdit && (
              <div className="flex gap-2">
                <Button variant="ghost" icon={Plus} onClick={() => onEdit({ kind: "video", lessonId, initial: { orderIndex: videos.length + 1, duration: 1 } })}>Video</Button>
                <Button variant="ghost" icon={Plus} onClick={() => onEdit({ kind: "assignment", lessonId, initial: { orderIndex: tasks.length + 1 } })}>Bài tập</Button>
              </div>
            )}
          </div>
        );
      }}
    </Loader>
  );
}

function CourseContent({ courseId, canEdit, enrolled }: { courseId: string; canEdit: boolean; enrolled: boolean }) {
  const [open, setOpen] = useState<string>();
  const [editing, setEditing] = useState<Editing>();
  const [version, setVersion] = useState(0);
  const bump = () => setVersion((v) => v + 1);

  return (
    <Loader load={() => lessonService.getLessons({ courseId, pageSize: 100 })} deps={[courseId, version]}>
      {(data) => {
        const lessons = asList(data).sort((a, b) => a.orderIndex - b.orderIndex);
        return (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-semibold">Nội dung ({lessons.length} bài giảng)</h3>
              {canEdit && <Button icon={Plus} onClick={() => setEditing({ kind: "lesson", initial: { orderIndex: lessons.length + 1 } })}>Thêm bài giảng</Button>}
            </div>
            {lessons.length === 0 && <Empty text="Chưa có bài giảng" />}
            {lessons.map((l) => (
              <div key={l.id} className="rounded-2xl border border-slate-200 p-4">
                <div className="flex items-center gap-3">
                  <span className="grid h-8 w-8 place-items-center rounded-lg bg-brand-50 text-sm font-bold text-brand-700">{l.orderIndex}</span>
                  <button className="min-w-0 flex-1 truncate text-left font-semibold" onClick={() => setOpen(open === l.id ? undefined : l.id)} aria-expanded={open === l.id}>
                    {l.lessonName}
                  </button>
                  {canEdit && (
                    <>
                      <IconButton icon={Pencil} label="Sửa bài giảng" onClick={() => setEditing({ kind: "lesson", id: l.id, initial: { lessonName: l.lessonName, orderIndex: l.orderIndex } })} />
                      <IconButton
                        icon={Trash2}
                        danger
                        label="Xoá bài giảng"
                        onClick={async () => {
                          if ((await confirm("Xoá bài giảng", `Xoá "${l.lessonName}"?`)) && (await run(() => lessonService.deleteLesson(l.id), "Đã xoá"))) bump();
                        }}
                      />
                    </>
                  )}
                </div>
                {open === l.id && <LessonBody lessonId={l.id} canEdit={canEdit} enrolled={enrolled} version={version} onEdit={setEditing} onChanged={bump} />}
              </div>
            ))}

            {editing?.kind === "lesson" && (
              <FormModal
                title={editing.id ? "Sửa bài giảng" : "Thêm bài giảng"}
                initial={editing.initial}
                fields={[
                  { name: "lessonName", label: "Tên bài giảng" },
                  { name: "orderIndex", label: "Thứ tự", type: "number" },
                ]}
                onClose={() => setEditing(undefined)}
                onSubmit={async (v) => {
                  const payload = { lessonName: v.lessonName, orderIndex: Number(v.orderIndex) };
                  if (editing.id) await lessonService.updateLesson(editing.id, payload);
                  else await lessonService.createLesson({ ...payload, courseId });
                  bump();
                }}
              />
            )}
            {editing?.kind === "video" && (
              <FormModal
                title={editing.id ? "Sửa video" : "Thêm video"}
                initial={editing.initial}
                fields={[
                  { name: "name", label: "Tên video" },
                  { name: "url", label: "Đường dẫn YouTube" },
                  { name: "duration", label: "Thời lượng", type: "number", half: true },
                  { name: "orderIndex", label: "Thứ tự", type: "number", half: true },
                  { name: "isPreview", label: "Cho học thử", type: "checkbox" },
                ]}
                onClose={() => setEditing(undefined)}
                onSubmit={async (v) => {
                  const payload = { name: v.name, url: v.url, duration: Number(v.duration), orderIndex: Number(v.orderIndex), isPreview: !!v.isPreview };
                  if (editing.id) await lessonVideoService.updateLessonVideo(editing.id, payload);
                  else await lessonVideoService.createLessonVideo({ ...payload, lessonId: editing.lessonId! });
                  bump();
                }}
              />
            )}
            {editing?.kind === "assignment" && <AssignmentForm editing={editing} onClose={() => setEditing(undefined)} onDone={bump} />}
          </div>
        );
      }}
    </Loader>
  );
}

// ─── Danh sách khoá học theo vai trò ────────────────────────────────────────
export default function Courses({ mode }: { mode: CourseMode }) {
  const [tab, setTab] = useState(mode === "student" ? "all" : "");
  const [query, setQuery] = useState({ page: 1, search: "" });
  const [version, setVersion] = useState(0);
  const [detail, setDetail] = useState<{ course: CourseResponse; enrolled: boolean }>();
  const [form, setForm] = useState<{ id?: string; initial: Values; subjects: { value: string; label: string }[] }>();
  const [payment, setPayment] = useState<PaymentResponse>();
  const refresh = () => setVersion((v) => v + 1);

  async function load() {
    const page = { pageNumber: query.page, pageSize: PAGE_SIZE, courseName: query.search || undefined };
    const registered = mode === "student" ? asList(await courseService.getRegisteredCourses({ pageSize: 200 })) : [];
    const data =
      mode === "admin"
        ? await courseService.getAllCourseForAdmin({ ...page, status: tab || undefined })
        : mode === "teacher"
          ? await courseService.getMyCourses(page)
          : tab === "mine"
            ? await courseService.getRegisteredCourses(page)
            : await courseService.getAllCourseApproved(page);
    return { data, registered: new Set(registered.map((c) => c.id)) };
  }

  const openForm = (course?: CourseResponse) =>
    run(async () => {
      const me = await teacherService.getMe();
      const subjects = asList(await teacherService.getTeacherSubjects(me.teacherId));
      setForm({
        id: course?.id,
        subjects: subjects.map((s) => ({ value: s.subjectId, label: s.subjectName })),
        initial: course ? { courseName: course.courseName, price: course.price, subjectId: course.subjectId, description: course.description } : { price: 0 },
      });
    }, "Nhập thông tin khoá học");

  async function setStatus(course: CourseResponse, status: "Approved" | "Rejected") {
    if (!(await confirm(status === "Approved" ? "Duyệt khoá học" : "Từ chối khoá học", `${course.courseName} – ${course.teacherName}`, status === "Rejected"))) return;
    if (await run(() => courseService.updateCourseStatus(course.id, { status }), "Đã cập nhật")) refresh();
  }

  async function register(course: CourseResponse) {
    try {
      const result = await paymentService.payTheBill({ courseId: course.id });
      if (result?.qrCodeUrl && result.amount > 0) setPayment(result);
      else {
        toast("Đăng ký khoá học thành công");
        setDetail({ course, enrolled: true });
        refresh();
      }
    } catch (e) {
      const message = (e as Error).message;
      toast(message === "YOU_BUY_THIS_COURSE" ? "Bạn đã đăng ký khoá học này rồi" : message, false);
    }
  }

  const tabs =
    mode === "admin"
      ? [{ value: "", label: "Tất cả" }, { value: "Pending", label: "Chờ duyệt" }, { value: "Approved", label: "Đã duyệt" }, { value: "Rejected", label: "Từ chối" }]
      : mode === "student"
        ? [{ value: "all", label: "Khám phá" }, { value: "mine", label: "Khoá của tôi" }]
        : [];

  return (
    <div className="space-y-6">
      <Hero
        title="Khoá học"
        subtitle={mode === "admin" ? "Duyệt khoá học do giáo viên tạo" : mode === "teacher" ? "Khoá học bạn giảng dạy" : "Học thêm qua video và bài tập"}
        icon={Library}
        theme="violet"
        actions={mode === "teacher" && <Button icon={Plus} onClick={() => openForm()}>Tạo khoá học</Button>}
      />
      <div className="flex flex-wrap items-center gap-3">
        {tabs.length > 0 && <Tabs value={tab} onChange={(v) => (setTab(v), setQuery((q) => ({ ...q, page: 1 })))} tabs={tabs} />}
        <SearchBox value={query.search} onChange={(search) => setQuery({ page: 1, search })} placeholder="Tìm khoá học..." />
      </div>

      <Loader load={load} deps={[tab, query.page, query.search, version]}>
        {({ data, registered }) => (
          <>
            {asList(data).length === 0 ? (
              <Card><Empty text="Chưa có khoá học" /></Card>
            ) : (
              <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
                {asList(data).map((c) => {
                  const enrolled = registered.has(c.id) || (mode === "student" && tab === "mine");
                  return (
                    <article key={c.id} className="flex flex-col overflow-hidden rounded-2xl border border-slate-200/70 bg-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-lg">
                      <button onClick={() => setDetail({ course: c, enrolled: mode !== "student" || enrolled })} className={`flex h-32 items-end justify-between bg-gradient-to-br p-4 text-left text-white ${coverOf(c.subjectName ?? c.courseName)}`}>
                        <span className="rounded-full bg-white/20 px-3 py-1 text-xs font-semibold">{c.subjectName}</span>
                        <BookOpen size={46} className="opacity-40" />
                      </button>
                      <div className="flex flex-1 flex-col gap-2 p-4">
                        <h3 className="font-semibold text-slate-900">{c.courseName}</h3>
                        <p className="line-clamp-2 flex-1 text-sm text-slate-500">{c.description}</p>
                        <div className="flex items-center justify-between text-sm">
                          <span className="text-slate-500">{c.teacherName}</span>
                          <b className="text-brand-600">{c.price ? money(c.price) : "Miễn phí"}</b>
                        </div>
                        <div className="flex items-center gap-2 pt-1">
                          {mode !== "student" && c.status && <Badge tone={statusTone(c.status)}>{statusLabel[c.status] ?? c.status}</Badge>}
                          {enrolled && <Badge tone="green">Đã đăng ký</Badge>}
                          <span className="ml-auto flex gap-1">
                            {mode === "admin" && c.status === "Pending" && (
                              <>
                                <IconButton icon={Check} label="Duyệt" onClick={() => setStatus(c, "Approved")} />
                                <IconButton icon={X} danger label="Từ chối" onClick={() => setStatus(c, "Rejected")} />
                              </>
                            )}
                            {mode === "teacher" && <IconButton icon={Pencil} label="Sửa" onClick={() => openForm(c)} />}
                            {mode !== "student" && (
                              <IconButton
                                icon={Trash2}
                                danger
                                label="Xoá"
                                onClick={async () => {
                                  if ((await confirm("Xoá khoá học", `Xoá "${c.courseName}"?`)) && (await run(() => courseService.deleteCourse(c.id), "Đã xoá khoá học"))) refresh();
                                }}
                              />
                            )}
                          </span>
                          <Button variant={mode === "student" && !enrolled ? "primary" : "soft"} onClick={() => (mode === "student" && !enrolled ? register(c) : setDetail({ course: c, enrolled: true }))}>
                            {mode === "student" ? (enrolled ? "Vào học" : "Đăng ký") : "Nội dung"}
                          </Button>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
            <Pager page={query.page} total={data.totalCount ?? 0} pageSize={PAGE_SIZE} onChange={(page) => setQuery((q) => ({ ...q, page }))} />
          </>
        )}
      </Loader>

      {detail && (
        <Modal title={detail.course.courseName} wide onClose={() => setDetail(undefined)}>
          <p className="mb-4 text-sm text-slate-600">{detail.course.description}</p>
          <CourseContent courseId={detail.course.id} canEdit={mode === "teacher"} enrolled={detail.enrolled} />
        </Modal>
      )}
      {form && (
        <FormModal
          title={form.id ? "Sửa khoá học" : "Tạo khoá học"}
          initial={form.initial}
          fields={[
            { name: "courseName", label: "Tên khoá học" },
            { name: "subjectId", label: "Môn học", type: "select", options: form.subjects },
            { name: "price", label: "Giá (đồng, 0 = miễn phí)", type: "number" },
            { name: "description", label: "Mô tả", type: "textarea" },
          ]}
          onClose={() => setForm(undefined)}
          onSubmit={async (v) => {
            const payload = { courseName: v.courseName, subjectId: v.subjectId, price: Number(v.price), description: v.description };
            if (form.id) await courseService.updateCourse(form.id, payload);
            else await courseService.createCourse(payload);
            refresh();
          }}
        />
      )}
      {payment && (
        <PaymentModal
          payment={payment}
          onClose={() => {
            setPayment(undefined);
            refresh();
          }}
        />
      )}
    </div>
  );
}
