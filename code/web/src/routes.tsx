// Trang ứng với từng mục menu của mỗi vai trò
import type { ComponentType } from "react";
import AiChat from "./components/AiChat";
import Chat from "./components/Chat";
import Courses from "./components/Courses";
import Events from "./components/Events";
import Notifications from "./components/Notifications";
import Profile from "./components/Profile";
import { ClassesPage, ExamsPage, SchedulesPage, SubjectsPage } from "./pages/admin/Academic";
import FeesPage from "./pages/admin/Fees";
import { ParentsPage, RolesPage, StudentsPage, TeachersPage, UsersPage } from "./pages/admin/People";
import * as parent from "./pages/parent";
import * as student from "./pages/student";
import * as teacher from "./pages/teacher";
import type { Role } from "./store/auth";

const shared = { chat: Chat, ai: AiChat, notifications: Notifications, profile: Profile };

export const pages: Record<Role, Record<string, ComponentType>> = {
  admin: {
    ...shared,
    users: UsersPage,
    roles: RolesPage,
    students: StudentsPage,
    teachers: TeachersPage,
    parents: ParentsPage,
    classes: ClassesPage,
    subjects: SubjectsPage,
    schedules: SchedulesPage,
    exams: ExamsPage,
    courses: () => <Courses mode="admin" />,
    fees: FeesPage,
    events: () => <Events canEdit />,
  },
  teacher: {
    ...shared,
    schedule: teacher.TeacherSchedule,
    classes: teacher.TeacherClasses,
    attendance: teacher.TeacherAttendance,
    results: teacher.TeacherResults,
    assignments: teacher.TeacherAssignments,
    courses: teacher.TeacherCourses,
    leave: teacher.TeacherLeave,
    exams: teacher.TeacherExams,
    events: teacher.TeacherEvents,
    colleagues: teacher.TeacherColleagues,
  },
  student: {
    ...shared,
    timetable: student.StudentTimetable,
    assignments: student.StudentAssignments,
    results: student.StudentResults,
    attendance: student.StudentAttendance,
    exams: student.StudentExams,
    courses: student.StudentCourses,
    fees: student.StudentFees,
    events: student.StudentEvents,
  },
  parent: {
    ...shared,
    results: parent.ParentResults,
    attendance: parent.ParentAttendance,
    timetable: parent.ParentTimetable,
    exams: parent.ParentExams,
    assignments: parent.ParentAssignments,
    fees: parent.ParentFees,
    leave: parent.ParentLeave,
  },
};
