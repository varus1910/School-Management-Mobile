import {
  Bell, BookOpen, Bot, Building2, CalendarCheck, CalendarDays, CalendarRange, ClipboardList, CreditCard,
  GraduationCap, HeartHandshake, LayoutDashboard, Library, type LucideIcon, Mail, Megaphone, MessagesSquare,
  NotebookPen, Shield, Trophy, UserRound, Users,
} from "lucide-react";
import type { Role } from "../store/auth";

export interface NavItem {
  path: string;
  label: string;
  icon: LucideIcon;
  phase?: number; // đợt sẽ làm, không có nghĩa là đã xong
}

export interface NavGroup {
  title?: string;
  items: NavItem[];
}

const item = (path: string, label: string, icon: LucideIcon, phase?: number): NavItem => ({ path, label, icon, phase });

const home = item("", "Tổng quan", LayoutDashboard);
const common = (): NavGroup => ({
  title: "Trao đổi",
  items: [
    item("chat", "Tin nhắn", MessagesSquare, 6),
    item("ai", "Trợ lý AI", Bot, 6),
    item("notifications", "Thông báo", Bell, 6),
  ],
});

export const navigation: Record<Role, NavGroup[]> = {
  admin: [
    { items: [home] },
    {
      title: "Con người",
      items: [
        item("users", "Người dùng", Users, 2),
        item("roles", "Vai trò", Shield, 2),
        item("students", "Học sinh", GraduationCap, 2),
        item("teachers", "Giáo viên", UserRound, 2),
        item("parents", "Phụ huynh", HeartHandshake, 2),
      ],
    },
    {
      title: "Đào tạo",
      items: [
        item("classes", "Lớp học", Building2, 2),
        item("subjects", "Môn học", BookOpen, 2),
        item("schedules", "Lịch học", CalendarDays, 2),
        item("exams", "Lịch thi", CalendarRange, 2),
        item("courses", "Khoá học", Library, 2),
      ],
    },
    { title: "Vận hành", items: [item("fees", "Học phí", CreditCard, 2), item("events", "Sự kiện", Megaphone, 2)] },
    common(),
  ],
  teacher: [
    { items: [home] },
    {
      title: "Giảng dạy",
      items: [
        item("schedule", "Lịch dạy", CalendarDays, 3),
        item("classes", "Lớp học", Building2, 3),
        item("attendance", "Điểm danh", CalendarCheck, 3),
        item("results", "Điểm số", Trophy, 3),
        item("assignments", "Bài tập", NotebookPen, 3),
        item("courses", "Khoá học", Library, 3),
        item("leave", "Đơn nghỉ phép", Mail, 3),
        item("exams", "Lịch thi", CalendarRange, 3),
        item("events", "Sự kiện", Megaphone, 3),
      ],
    },
    common(),
  ],
  student: [
    { items: [home] },
    {
      title: "Học tập",
      items: [
        item("timetable", "Lịch học", CalendarDays, 4),
        item("assignments", "Bài tập", NotebookPen, 4),
        item("results", "Kết quả", Trophy, 4),
        item("attendance", "Điểm danh", CalendarCheck, 4),
        item("exams", "Lịch thi", CalendarRange, 4),
        item("courses", "Khoá học", Library, 4),
        item("fees", "Học phí", CreditCard, 4),
        item("events", "Sự kiện", Megaphone, 4),
      ],
    },
    common(),
  ],
  parent: [
    { items: [home] },
    {
      title: "Theo dõi con",
      items: [
        item("results", "Kết quả", Trophy, 5),
        item("attendance", "Điểm danh", CalendarCheck, 5),
        item("timetable", "Lịch học", CalendarDays, 5),
        item("exams", "Lịch thi", CalendarRange, 5),
        item("assignments", "Bài tập", ClipboardList, 5),
        item("fees", "Học phí", CreditCard, 5),
        item("leave", "Xin nghỉ phép", Mail, 5),
      ],
    },
    common(),
  ],
};

export const roleName: Record<Role, string> = {
  admin: "Quản trị viên",
  teacher: "Giáo viên",
  student: "Học sinh",
  parent: "Phụ huynh",
};
