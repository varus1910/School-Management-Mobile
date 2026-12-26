import { ClipboardList, FileClock, Paperclip, Plus } from "lucide-react";
import { type ComponentType, useState } from "react";
import { create } from "zustand";
import FileUpload, { useUploadField } from "../../components/FileUpload";
import { Badge, Button, confirm, FormModal, Hero, ListCard, Loader, PAGE_SIZE, run, statusTone, Tabs } from "../../components/kit";
import { Card, Empty } from "../../components/ui";
import { AssignmentCard, AttendanceView, ExamsView, FeesView, ResultsView, TimetableView, usePeriod } from "../../components/views";
import { date } from "../../lib/format";
import { asList } from "../../lib/list";
import { leaveRequestService } from "../../services/leaveRequest.service";
import { parentService } from "../../services/parent.service";
import type { LeaveRequestResponse } from "../../types/leaveRequest";
import type { ChildInfo } from "../../types/parent";

// Con đang xem, giữ nguyên khi chuyển giữa các trang
const useChild = create<{ studentId: string }>(() => ({ studentId: "" }));

/** Tải danh sách con, hiện thanh chọn rồi mới vẽ nội dung */
function WithChild({ children }: { children: (child: ChildInfo, head: React.ReactNode) => React.ReactNode }) {
  const selected = useChild((s) => s.studentId);
  return (
    <Loader load={() => parentService.getMyChildren()} deps={[]}>
      {(list) => {
        const child = list.find((c) => c.studentId === selected) ?? list[0];
        if (!child) return <Card><Empty text="Tài khoản chưa được liên kết với học sinh nào. Vui lòng liên hệ nhà trường." /></Card>;
        const head =
          list.length > 1 ? (
            <Tabs
              value={child.studentId}
              onChange={(studentId) => useChild.setState({ studentId })}
              tabs={list.map((c) => ({ value: c.studentId, label: `${c.fullName} ${c.className ? `· ${c.className}` : ""}` }))}
            />
          ) : (
            <p className="text-sm text-slate-500">
              Đang xem: <b className="text-slate-800">{child.fullName}</b> {child.className && `· lớp ${child.className}`}
            </p>
          );
        return children(child, head);
      }}
    </Loader>
  );
}

const forChild = (View: ComponentType<{ child: ChildInfo; head: React.ReactNode }>) => () => <WithChild>{(child, head) => <View child={child} head={head} />}</WithChild>;

type Props = { child: ChildInfo; head: React.ReactNode };

export const ParentResults = forChild(({ child, head }: Props) => (
  <ResultsView head={head} who={child.studentId} load={(q) => parentService.getChildResults(child.studentId, q)} />
));

export const ParentAttendance = forChild(({ child, head }: Props) => (
  <AttendanceView head={head} who={child.studentId} load={(q) => parentService.getChildAttendance(child.studentId, q)} />
));

export const ParentTimetable = forChild(({ child, head }: Props) => (
  <TimetableView head={head} who={child.studentId} load={(q) => parentService.getChildSchedule(child.studentId, q)} />
));

export const ParentExams = forChild(({ child, head }: Props) => (
  <ExamsView head={head} who={child.studentId} load={(q) => parentService.getChildExamSchedule(child.studentId, q)} />
));

export const ParentFees = forChild(({ child, head }: Props) => (
  <FeesView head={head} who={child.studentId} load={(q) => parentService.getChildFees(child.studentId, q)} pay={(f) => parentService.payChildFee(child.studentId, f.id)} />
));

export const ParentAssignments = forChild(function Assignments({ child, head }: Props) {
  const p = usePeriod();
  return (
    <div className="space-y-6">
      <Hero title="Bài tập của con" subtitle="Theo dõi việc nộp bài và điểm số" icon={ClipboardList} />
      {head}
      <div>{p.yearSelect}</div>
      <Loader load={() => parentService.getChildAssignments(child.studentId, { schoolYear: p.year, pageSize: 100 })} deps={[child.studentId, p.year]}>
        {(data) =>
          asList(data).length === 0 ? (
            <Card><Empty text="Không có bài tập" /></Card>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {asList(data).map((a) => (
                <AssignmentCard key={a.assignmentId} item={a} />
              ))}
            </div>
          )
        }
      </Loader>
    </div>
  );
});

function LeaveForm({ studentId, onClose }: { studentId: string; onClose: () => void }) {
  const upload = useUploadField("leave");
  return (
    <FormModal
      title="Tạo đơn xin nghỉ"
      submitLabel="Gửi đơn"
      fields={[
        { name: "fromDate", label: "Từ ngày", type: "date", half: true },
        { name: "toDate", label: "Đến ngày", type: "date", half: true },
        { name: "reason", label: "Lý do", type: "textarea" },
      ]}
      extra={<FileUpload upload={upload} label="Ảnh minh chứng (không bắt buộc)" accept="image/*" />}
      onClose={onClose}
      onSubmit={async (v) => {
        upload.assertReady();
        if (v.toDate < v.fromDate) throw new Error("Ngày kết thúc phải sau ngày bắt đầu.");
        await leaveRequestService.createLeaveRequest({ studentId, fromDate: v.fromDate, toDate: v.toDate, reason: v.reason, uploadedPublicId: upload.publicId });
        upload.consume();
      }}
    />
  );
}

export const ParentLeave = forChild(function Leave({ child, head }: Props) {
  const [creating, setCreating] = useState(false);
  const [version, setVersion] = useState(0);
  return (
    <div className="space-y-6">
      <Hero
        title="Xin nghỉ phép"
        subtitle="Gửi đơn đến giáo viên chủ nhiệm và theo dõi kết quả"
        icon={FileClock}
        theme="teal"
        actions={<Button icon={Plus} onClick={() => setCreating(true)}>Tạo đơn</Button>}
      />
      {head}
      <ListCard<LeaveRequestResponse>
        deps={[child.studentId, version]}
        load={({ page }) => leaveRequestService.getMyLeaveRequests({ studentId: child.studentId, pageNumber: page, pageSize: PAGE_SIZE })}
        rowKey={(r) => r.id}
        empty="Chưa có đơn xin nghỉ"
        columns={[
          { label: "Thời gian", render: (r) => <b>{date(r.fromDate)} – {date(r.toDate)}</b> },
          {
            label: "Lý do",
            render: (r) => (
              <>
                {r.reason}
                {r.imageUrl && (
                  <a href={r.imageUrl} target="_blank" rel="noreferrer" className="ml-2 inline-flex items-center gap-1 text-xs font-semibold text-brand-600">
                    <Paperclip size={13} /> Ảnh
                  </a>
                )}
                {r.reviewNote && <span className="block text-xs text-slate-400">Phản hồi: {r.reviewNote}</span>}
              </>
            ),
          },
          { label: "Trạng thái", render: (r) => <Badge tone={statusTone(r.status)}>{r.status}</Badge> },
        ]}
        actions={(row, reload) =>
          row.status === "Chờ duyệt" && (
            <Button
              variant="ghost"
              onClick={async () => {
                if ((await confirm("Huỷ đơn", "Huỷ đơn xin nghỉ này?")) && (await run(() => leaveRequestService.cancelLeaveRequest(row.id), "Đã huỷ đơn"))) reload();
              }}
            >
              Huỷ đơn
            </Button>
          )
        }
      />
      {creating && <LeaveForm studentId={child.studentId} onClose={() => (setCreating(false), setVersion((v) => v + 1))} />}
    </div>
  );
});
