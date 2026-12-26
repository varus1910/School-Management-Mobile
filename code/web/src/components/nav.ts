import {
  Bell, BookOpen, Bot, Building2, CalendarCheck, CalendarDays, CalendarRange, ClipboardList, CreditCard,
  GraduationCap, HeartHandshake, LayoutDashboard, Library, type LucideIcon, Mail, Megaphone, MessagesSquare,
  NotebookPen, Shield, Trophy, UserRound, Users, CircleUser, Contact,
} from "lucide-react";
import type { Role } from "../store/auth";

export interface NavItem {
  path: string;
  label: string;
  icon: LucideIcon;
}

export interface NavGroup {
  title?: string;
  items: NavItem[];
}

const item = (path: string, label: string, icon: LucideIcon): NavItem => ({ path, label, icon });

const home = item("", "Tổng quan", LayoutDashboard);
const common = (): NavGroup => ({
  title: "Trao đổi",
  items: [
    item("chat", "Tin nhắn", MessagesSquare),
    item("ai", "Trợ lý AI", Bot),
    item("notifications", "Thông báo", Bell),
    item("profile", "Hồ sơ", CircleUser),
  ],
});

export const navigation: Record<Role, NavGroup[]> = {
  admin: [
    { items: [home] },
    {
      title: "Con người",
      items: [
        item("users", "Người dùng", Users),
        item("roles", "Vai trò", Shield),
        item("students", "Học sinh", GraduationCap),
        item("teachers", "Giáo viên", UserRound),
        item("parents", "Phụ huynh", HeartHandshake),
      ],
    },
    {
      title: "Đào tạo",
      items: [
        item("classes", "Lớp học", Building2),
        item("subjects", "Môn học", BookOpen),
        item("schedules", "Lịch học", CalendarDays),
        item("exams", "Lịch thi", CalendarRange),
        item("courses", "Khoá học", Library),
      ],
    },
    { title: "Vận hành", items: [item("fees", "Học phí", CreditCard), item("events", "Sự kiện", Megaphone)] },
    common(),
  ],
  teacher: [
    { items: [home] },
    {
      title: "Giảng dạy",
      items: [
        item("schedule", "Lịch dạy", CalendarDays),
        item("classes", "Lớp học", Building2),
        item("attendance", "Điểm danh", CalendarCheck),
        item("results", "Điểm số", Trophy),
        item("assignments", "Bài tập", NotebookPen),
        item("courses", "Khoá học", Library),
        item("leave", "Đơn nghỉ phép", Mail),
        item("exams", "Lịch coi thi", CalendarRange),
        item("events", "Sự kiện", Megaphone),
        item("colleagues", "Đồng nghiệp", Contact),
      ],
    },
    common(),
  ],
  student: [
    { items: [home] },
    {
      title: "Học tập",
      items: [
        item("timetable", "Lịch học", CalendarDays),
        item("assignments", "Bài tập", NotebookPen),
        item("results", "Kết quả", Trophy),
        item("attendance", "Điểm danh", CalendarCheck),
        item("exams", "Lịch thi", CalendarRange),
        item("courses", "Khoá học", Library),
        item("fees", "Học phí", CreditCard),
        item("events", "Sự kiện", Megaphone),
      ],
    },
    common(),
  ],
  parent: [
    { items: [home] },
    {
      title: "Theo dõi con",
      items: [
        item("results", "Kết quả", Trophy),
        item("attendance", "Điểm danh", CalendarCheck),
        item("timetable", "Lịch học", CalendarDays),
        item("exams", "Lịch thi", CalendarRange),
        item("assignments", "Bài tập", ClipboardList),
        item("fees", "Học phí", CreditCard),
        item("leave", "Xin nghỉ phép", Mail),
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
