import { ClipboardList, Upload } from "lucide-react";
import { useState } from "react";
import Courses from "../../components/Courses";
import Events from "../../components/Events";
import FileUpload, { useUploadField } from "../../components/FileUpload";
import { Button, confirm, Hero, Loader, Modal, run, Tabs } from "../../components/kit";
import { Card, Empty, ErrorBox } from "../../components/ui";
import { AssignmentCard, AttendanceView, ExamsView, FeesView, ResultsView, TimetableView, usePeriod } from "../../components/views";
import { dateTime } from "../../lib/format";
import { submittedStatuses } from "../../lib/options";
import { assignmentService } from "../../services/assignment.service";
import { attendanceService } from "../../services/attendance.service";
import { classYearService } from "../../services/classYear.service";
import { examScheduleService } from "../../services/examSchedule.service";
import { feeDetailService } from "../../services/fee.service";
import { paymentService } from "../../services/payment.service";
import { resultService } from "../../services/result.service";
import { scheduleService } from "../../services/schedule.service";
import { submissionService } from "../../services/submission.service";
import type { StudentAssignmentResponse } from "../../types/assignment";

const MAX_SIZE = 20 * 1024 * 1024;

function SubmitModal({ assignment, onClose }: { assignment: StudentAssignmentResponse; onClose: () => void }) {
  const upload = useUploadField("submission");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const expired = new Date() > new Date(assignment.finishTime);

  async function submit() {
    setError("");
    try {
      upload.assertReady();
      if (!upload.publicId) throw new Error("Vui lòng chọn file để nộp.");
      setBusy(true);
      await submissionService.submitUploaded({ assignmentId: assignment.assignmentId, fileTitle: upload.fileName, publicId: upload.publicId });
      upload.consume();
      onClose();
    } catch (e) {
      setError((e as Error).message);
      setBusy(false);
    }
  }

  return (
    <Modal title={assignment.title} onClose={onClose}>
      <Loader load={() => submissionService.getMySubmission({ assignmentId: assignment.assignmentId })} deps={[assignment.assignmentId]}>
        {(mine) =>
          mine ? (
            <div className="space-y-3 text-sm">
              <p>
                Đã nộp lúc <b>{dateTime(mine.timeSubmit)}</b>
              </p>
              <a href={mine.fileUrl} target="_blank" rel="noreferrer" className="font-semibold text-brand-600">
                {mine.fileTitle || "Xem bài đã nộp"}
              </a>
              {mine.score != null ? (
                <p className="rounded-xl bg-emerald-50 p-3 font-semibold text-emerald-700">Điểm: {mine.score} / 10</p>
              ) : (
                <Button
                  variant="danger"
                  onClick={async () => {
                    if ((await confirm("Huỷ nộp bài", "Bài đã nộp sẽ bị xoá.")) && (await run(() => submissionService.deleteSubmission(mine.submissionId), "Đã huỷ nộp bài"))) onClose();
                  }}
                >
                  Huỷ nộp bài
                </Button>
              )}
            </div>
          ) : (
            <div className="space-y-4">
              <FileUpload
                upload={{ ...upload, pick: (file) => (file && file.size > MAX_SIZE ? setError("File quá lớn. Vui lòng chọn file dưới 20MB.") : (setError(""), upload.pick(file))) }}
                label="Bài làm (tối đa 20MB)"
              />
              {error && <ErrorBox message={error} />}
              <div className="flex justify-end">
                <Button icon={Upload} busy={busy || upload.isUploading} onClick={submit}>
                  {expired ? "Nộp muộn" : "Nộp bài"}
                </Button>
              </div>
            </div>
          )
        }
      </Loader>
    </Modal>
  );
}

export function StudentAssignments() {
  const p = usePeriod();
  const [filter, setFilter] = useState<"all" | "todo" | "done">("all");
  const [open, setOpen] = useState<StudentAssignmentResponse>();
  const [version, setVersion] = useState(0);
  return (
    <div className="space-y-6">
      <Hero title="Bài tập" subtitle="Xem đề, nộp bài và xem điểm" icon={ClipboardList} />
      <div className="flex flex-wrap items-center gap-3">
        <Tabs value={filter} onChange={setFilter} tabs={[{ value: "all", label: "Tất cả" }, { value: "todo", label: "Chưa nộp" }, { value: "done", label: "Đã nộp" }]} />
        {p.yearSelect}
      </div>
      <Loader
        load={async () => {
          const myClass = await classYearService.getMyClass(p.year);
          return assignmentService.getMyAssignments({ ClassYearId: myClass.classYearId });
        }}
        deps={[p.year, version]}
      >
        {(items) => {
          const shown = items.filter((a) => filter === "all" || (filter === "done") === (!!a.timeSubmit || submittedStatuses.includes(a.status ?? "")));
          return shown.length === 0 ? (
            <Card><Empty text="Không có bài tập" /></Card>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {shown.map((a) => (
                <AssignmentCard key={a.assignmentId} item={a} footer={<Button variant="soft" onClick={() => setOpen(a)}>Bài làm của tôi</Button>} />
              ))}
            </div>
          );
        }}
      </Loader>
      {open && <SubmitModal assignment={open} onClose={() => (setOpen(undefined), setVersion((v) => v + 1))} />}
    </div>
  );
}

export const StudentTimetable = () => <TimetableView load={(q) => scheduleService.getMyClassSchedule(q)} />;
export const StudentResults = () => <ResultsView load={(q) => resultService.getStudentResults(q)} />;
export const StudentAttendance = () => <AttendanceView load={(q) => attendanceService.getMyAttendance(q)} />;
export const StudentExams = () => <ExamsView load={(q) => examScheduleService.getMyExamSchedule(q)} />;
export const StudentFees = () => <FeesView load={(q) => feeDetailService.getMyFees(q)} pay={(f) => paymentService.payTheBill({ feeDetailId: f.id })} />;
export const StudentCourses = () => <Courses mode="student" />;
export const StudentEvents = () => <Events canEdit={false} />;
