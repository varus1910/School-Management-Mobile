// Mỗi mục trên menu một màu riêng, dùng chung cho sidebar và đầu trang.
// Tên lớp phải viết đầy đủ để Tailwind nhận ra.
const colors = {
  blue: { tile: "bg-blue-100 text-blue-600", solid: "from-blue-500 to-blue-700", soft: "from-blue-100 border-blue-100" },
  sky: { tile: "bg-sky-100 text-sky-600", solid: "from-sky-400 to-sky-600", soft: "from-sky-100 border-sky-100" },
  teal: { tile: "bg-teal-100 text-teal-600", solid: "from-teal-400 to-teal-600", soft: "from-teal-100 border-teal-100" },
  emerald: { tile: "bg-emerald-100 text-emerald-600", solid: "from-emerald-400 to-emerald-600", soft: "from-emerald-100 border-emerald-100" },
  amber: { tile: "bg-amber-100 text-amber-600", solid: "from-amber-400 to-orange-500", soft: "from-amber-100 border-amber-100" },
  orange: { tile: "bg-orange-100 text-orange-600", solid: "from-orange-400 to-orange-600", soft: "from-orange-100 border-orange-100" },
  rose: { tile: "bg-rose-100 text-rose-600", solid: "from-rose-400 to-rose-600", soft: "from-rose-100 border-rose-100" },
  pink: { tile: "bg-pink-100 text-pink-600", solid: "from-pink-400 to-pink-600", soft: "from-pink-100 border-pink-100" },
  violet: { tile: "bg-violet-100 text-violet-600", solid: "from-violet-400 to-violet-600", soft: "from-violet-100 border-violet-100" },
  indigo: { tile: "bg-indigo-100 text-indigo-600", solid: "from-indigo-400 to-indigo-600", soft: "from-indigo-100 border-indigo-100" },
};

const byPath: Record<string, keyof typeof colors> = {
  users: "indigo", roles: "violet", students: "sky", teachers: "teal", parents: "pink", colleagues: "teal",
  classes: "amber", subjects: "emerald", schedules: "blue", schedule: "blue", timetable: "blue",
  exams: "violet", courses: "orange", fees: "emerald", events: "rose",
  attendance: "teal", results: "amber", assignments: "indigo", leave: "pink",
  chat: "sky", ai: "violet", notifications: "orange", profile: "blue",
};

export const colorOf = (path: string) => colors[byPath[path] ?? "blue"];

// Màu theo tên (môn học, lớp, kỳ thi...): cùng tên luôn cùng màu
const palette = Object.values(colors);
export const colorByName = (name: string) => palette[[...name].reduce((sum, c) => sum + c.charCodeAt(0), 0) % palette.length];
