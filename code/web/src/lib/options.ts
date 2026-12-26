export const termOptions = [
  { value: "1", label: "Học kỳ 1" },
  { value: "2", label: "Học kỳ 2" },
];
export const gradeOptions = [10, 11, 12].map((g) => ({ value: String(g), label: `Khối ${g}` }));
export const yearOptions = (current: number) => [current - 2, current - 1, current, current + 1].map((y) => ({ value: String(y), label: `Năm học ${y} – ${y + 1}` }));
/** Trạng thái backend trả về khi học sinh đã nộp bài (kể cả nộp muộn) */
export const submittedStatuses = ["Đã nộp", "Đã chấm", "Nộp trễ"];
export const examTypes = [
  { value: "Giữa kì", label: "Giữa kì" },
  { value: "Cuối kì", label: "Cuối kì" },
];
