import { asList } from "../lib/list";
import { notificationService } from "../services/notification.service";
import { userService } from "../services/user.service";
import { FormModal, type Option } from "./kit";

const groups = [
  { value: "all", label: "Toàn trường" },
  { value: "Teacher", label: "Giáo viên" },
  { value: "Student", label: "Học sinh" },
  { value: "Parent", label: "Phụ huynh" },
  { value: "custom", label: "Chọn từng người" },
];
const types = [
  { value: "System", label: "Hệ thống" },
  { value: "Event", label: "Sự kiện" },
  { value: "Assignment", label: "Bài tập" },
  { value: "Other", label: "Khác" },
];

export default function SendNotification({ people, onClose, onSent }: { people: Option[]; onClose: () => void; onSent: () => void }) {
  return (
    <FormModal
      title="Gửi thông báo"
      submitLabel="Gửi"
      initial={{ group: "all", type: "System" }}
      fields={[
        { name: "title", label: "Tiêu đề" },
        { name: "content", label: "Nội dung", type: "textarea" },
        { name: "type", label: "Loại", type: "select", options: types, half: true },
        { name: "group", label: "Người nhận", type: "select", options: groups, half: true },
        { name: "userIds", label: "Người nhận cụ thể", type: "multiselect", options: people, show: (v) => v.group === "custom" },
      ]}
      onClose={onClose}
      onSubmit={async (v) => {
        const userId: string[] =
          v.group === "custom"
            ? v.userIds
            : asList(await userService.getUsers({ PageSize: 1000, Role: v.group === "all" ? undefined : v.group })).map((u) => u.userId);
        if (userId.length === 0) throw new Error("Không có người nhận nào.");
        await notificationService.createNotification({ userId, title: v.title.trim(), content: v.content.trim(), type: v.type });
        onSent();
      }}
    />
  );
}
