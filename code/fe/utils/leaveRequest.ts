import { LeaveRequestResponse, LeaveRequestStatus } from "../types/leaveRequest";

// Màu và nhãn hiển thị cho từng trạng thái đơn nghỉ phép (dùng chung cho phụ huynh và giáo viên)
export const LEAVE_STATUS_STYLE: Record<
  LeaveRequestStatus,
  { text: string; bg: string; icon: string; color: string }
> = {
  "Chờ duyệt": { text: "text-amber-600", bg: "bg-amber-50", icon: "time-outline", color: "#D97706" },
  "Đã duyệt": { text: "text-green-600", bg: "bg-green-50", icon: "checkmark-circle-outline", color: "#16A34A" },
  "Từ chối": { text: "text-red-600", bg: "bg-red-50", icon: "close-circle-outline", color: "#DC2626" },
  "Đã hủy": { text: "text-gray-500", bg: "bg-gray-100", icon: "remove-circle-outline", color: "#6B7280" },
};

// "2026-12-15" -> "15/12/2026" (không đi qua Date để tránh lệch múi giờ)
export function formatLeaveDate(value: string): string {
  const [y, m, d] = value.split("T")[0].split("-");
  return `${d}/${m}/${y}`;
}

export function formatLeaveRange(r: Pick<LeaveRequestResponse, "fromDate" | "toDate">): string {
  return r.fromDate === r.toDate
    ? formatLeaveDate(r.fromDate)
    : `${formatLeaveDate(r.fromDate)} - ${formatLeaveDate(r.toDate)}`;
}

// Số ngày nghỉ (tính cả ngày đầu và cuối)
export function leaveDayCount(r: Pick<LeaveRequestResponse, "fromDate" | "toDate">): number {
  const parse = (value: string) => {
    const [y, m, d] = value.split("T")[0].split("-").map(Number);
    return Date.UTC(y, m - 1, d);
  };
  return Math.round((parse(r.toDate) - parse(r.fromDate)) / 86400000) + 1;
}

// Date (giờ máy) -> "YYYY-MM-DD" theo ngày địa phương
export function toDateString(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}
