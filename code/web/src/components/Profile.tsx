import { KeyRound, Pencil, UserRound } from "lucide-react";
import { useState } from "react";
import { api } from "../lib/api";
import { date, inputDate } from "../lib/format";
import { parentService } from "../services/parent.service";
import { studentService } from "../services/student.service";
import { teacherService } from "../services/teacher.service";
import { userService } from "../services/user.service";
import { type Role, useAuth } from "../store/auth";
import FileUpload, { useUploadField } from "./FileUpload";
import { Button, FormModal, Hero, Loader } from "./kit";
import { roleName } from "./nav";
import { Avatar, Card } from "./ui";

interface Info {
  fullName?: string | null;
  email?: string | null;
  phoneNumber?: string | null;
  address?: string | null;
  birthday?: string | null;
  avatarUrl?: string | null;
}

const sources: Record<Role, { load: () => Promise<Info>; save: (form: FormData) => Promise<Info> }> = {
  admin: { load: () => userService.getMe(), save: (form) => userService.updateMe(form) },
  teacher: { load: () => teacherService.getMe(), save: (form) => teacherService.updateMe(form) },
  student: { load: () => studentService.getMe(), save: (form) => studentService.updateMe(form) },
  parent: { load: () => parentService.getMe(), save: (form) => parentService.updateMe(form) },
};

function EditProfile({ info, role, onClose, onSaved }: { info: Info; role: Role; onClose: () => void; onSaved: () => void }) {
  const upload = useUploadField("avatar");
  const updateUser = useAuth((s) => s.updateUser);
  return (
    <FormModal
      title="Cập nhật hồ sơ"
      initial={{ fullName: info.fullName, email: info.email, phoneNumber: info.phoneNumber, address: info.address, birthday: inputDate(info.birthday) }}
      fields={[
        { name: "fullName", label: "Họ và tên" },
        { name: "email", label: "Email", type: "email" },
        { name: "phoneNumber", label: "Số điện thoại", optional: true, half: true },
        { name: "birthday", label: "Ngày sinh", type: "date", optional: true, half: true },
        { name: "address", label: "Địa chỉ", optional: true },
      ]}
      extra={<FileUpload upload={upload} label="Ảnh đại diện mới" accept="image/*" />}
      onClose={onClose}
      onSubmit={async (v) => {
        upload.assertReady();
        const form = new FormData();
        form.append("FullName", v.fullName);
        form.append("Email", v.email);
        if (v.phoneNumber) form.append("PhoneNumber", v.phoneNumber);
        if (v.address) form.append("Address", v.address);
        if (v.birthday) form.append("Birthday", v.birthday);
        if (upload.publicId) form.append("UploadedPublicId", upload.publicId);
        const saved = await sources[role].save(form);
        upload.consume();
        updateUser({ fullName: saved.fullName ?? v.fullName, email: saved.email ?? v.email, ...(saved.avatarUrl ? { avatarUrl: saved.avatarUrl } : {}) });
        onSaved();
      }}
    />
  );
}

export default function Profile() {
  const user = useAuth((s) => s.user!);
  const [version, setVersion] = useState(0);
  const [editing, setEditing] = useState<Info>();
  const [password, setPassword] = useState(false);
  return (
    <div className="space-y-6">
      <Hero title="Hồ sơ cá nhân" subtitle={roleName[user.role]} icon={UserRound} />
      <Loader load={() => sources[user.role].load()} deps={[user.role, version]}>
        {(info) => (
          <Card>
            <div className="flex flex-wrap items-center gap-5">
              <Avatar name={info.fullName ?? user.fullName} url={info.avatarUrl} size={96} />
              <div className="min-w-0 flex-1">
                <h3 className="text-xl font-bold">{info.fullName}</h3>
                <p className="text-sm text-slate-500">{roleName[user.role]}</p>
              </div>
              <Button icon={Pencil} onClick={() => setEditing(info)}>Chỉnh sửa</Button>
              <Button variant="soft" icon={KeyRound} onClick={() => setPassword(true)}>Đổi mật khẩu</Button>
            </div>
            <dl className="mt-6 grid gap-4 sm:grid-cols-2">
              {[
                ["Email", info.email],
                ["Số điện thoại", info.phoneNumber],
                ["Ngày sinh", info.birthday && date(info.birthday)],
                ["Địa chỉ", info.address],
              ].map(([label, value]) => (
                <div key={label} className="rounded-xl bg-slate-50 p-4">
                  <dt className="text-xs font-semibold text-slate-400 uppercase">{label}</dt>
                  <dd className="mt-1 font-medium break-words">{value || "—"}</dd>
                </div>
              ))}
            </dl>
          </Card>
        )}
      </Loader>
      {editing && <EditProfile info={editing} role={user.role} onClose={() => setEditing(undefined)} onSaved={() => setVersion((v) => v + 1)} />}
      {password && (
        <FormModal
          title="Đổi mật khẩu"
          submitLabel="Đổi mật khẩu"
          fields={[
            { name: "oldPassword", label: "Mật khẩu hiện tại", type: "password" },
            { name: "newPassword", label: "Mật khẩu mới (ít nhất 8 ký tự, có chữ hoa, chữ thường, số)", type: "password" },
            { name: "confirm", label: "Nhập lại mật khẩu mới", type: "password" },
          ]}
          onClose={() => setPassword(false)}
          onSubmit={async (v) => {
            if (v.newPassword !== v.confirm) throw new Error("Mật khẩu nhập lại không khớp.");
            await api.patch("/auth/change-password", { oldPassword: v.oldPassword, newPassword: v.newPassword });
          }}
        />
      )}
    </div>
  );
}
