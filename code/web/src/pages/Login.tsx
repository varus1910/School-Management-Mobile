import { Eye, EyeOff, Loader2, Lock, User as UserIcon } from "lucide-react";
import { type FormEvent, useEffect, useState } from "react";
import { Navigate } from "react-router-dom";
import { AssistantArt, ChatArt, DashboardArt, PaymentArt, ScheduleArt } from "../components/Illustrations";
import { ErrorBox } from "../components/ui";
import { api, get } from "../lib/api";
import { type Role, useAuth } from "../store/auth";

const profileUrl: Record<Role, string> = {
  admin: "/users/me",
  teacher: "/teachers/me",
  student: "/students/me",
  parent: "/parents/me",
};

const slides = [
  { Art: DashboardArt, title: "Quản lý trường học trên một nền tảng", text: "Học sinh, giáo viên, lớp học và số liệu toàn trường ở cùng một nơi." },
  { Art: ScheduleArt, title: "Lịch học, lịch thi luôn trong tầm tay", text: "Thời khoá biểu theo tuần, lịch thi và điểm danh cập nhật mỗi ngày." },
  { Art: ChatArt, title: "Trao đổi tức thì", text: "Nhắn tin realtime giữa nhà trường, giáo viên, học sinh và phụ huynh." },
  { Art: PaymentArt, title: "Đóng học phí bằng mã QR", text: "Quét mã ngân hàng, hệ thống tự xác nhận khi tiền về." },
  { Art: AssistantArt, title: "Trợ lý AI tiếng Việt", text: "Hỏi lịch học, điểm số hay bài tập bằng câu hỏi thường ngày." },
];

/** Khối giới thiệu bên trái: các hình minh hoạ tự chuyển */
function Showcase() {
  const [index, setIndex] = useState(0);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = setTimeout(() => setIndex((index + 1) % slides.length), 4500);
    return () => clearTimeout(timer);
  }, [index]);

  return (
    <div aria-roledescription="carousel" className="flex flex-1 flex-col justify-center">
      <div className="grid">
        {slides.map(({ Art, title, text }, i) => (
          <div key={title} aria-hidden={i !== index} className={`col-start-1 row-start-1 transition-all duration-700 ${i === index ? "translate-y-0 opacity-100" : "invisible translate-y-3 opacity-0"}`}>
            <Art className="mx-auto w-full max-w-lg" />
            <h2 className="mt-6 text-3xl leading-tight font-bold">{title}</h2>
            <p className="mt-3 max-w-lg text-brand-100">{text}</p>
          </div>
        ))}
      </div>
      <div className="mt-8 flex gap-2">
        {slides.map((s, i) => (
          <button
            key={s.title}
            onClick={() => setIndex(i)}
            aria-label={s.title}
            aria-current={i === index}
            className={`h-2 rounded-full transition-all ${i === index ? "w-8 bg-white" : "w-2 bg-white/40 hover:bg-white/70"}`}
          />
        ))}
      </div>
    </div>
  );
}

export default function Login() {
  const user = useAuth((s) => s.user);
  const [userName, setUserName] = useState("");
  const [passWord, setPassWord] = useState("");
  const [visible, setVisible] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();

  if (user) return <Navigate to={`/${user.role}`} replace />;

  async function submit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError(undefined);
    try {
      const { data } = await api.post("/auth/login", { userName: userName.trim(), passWord });
      const role = String(data.role).toLowerCase() as Role;
      useAuth.getState().setSession({
        accessToken: data.accessToken,
        refreshToken: data.refreshToken,
        firebaseToken: data.firebaseToken ?? null,
        user: { id: data.userId, fullName: data.fullName, email: data.email, role, avatarUrl: data.avatarUrl },
      });
      // Ảnh đại diện nằm trong hồ sơ, không có cũng không sao
      get<{ fullName?: string; avatarUrl?: string }>(profileUrl[role])
        .then((p) => useAuth.getState().updateUser({ fullName: p.fullName ?? data.fullName, avatarUrl: p.avatarUrl }))
        .catch(() => {});
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  const input =
    "w-full rounded-xl border border-slate-200 bg-white py-3 pr-11 pl-11 text-sm outline-none transition focus:border-brand-600 focus:ring-4 focus:ring-brand-100";

  return (
    <div className="grid min-h-screen bg-white lg:grid-cols-[1.1fr_1fr]">
      <div className="hidden flex-col bg-gradient-to-br from-brand-600 to-brand-900 p-12 text-white lg:flex">
        <div className="flex items-center gap-3">
          <img src="/logo.png" alt="" className="h-11 w-11 rounded-xl bg-white object-contain p-1" />
          <span className="text-xl font-bold">EduManage</span>
        </div>
        <Showcase />
        <p className="text-xs text-brand-100/70">Dành cho nhà trường, giáo viên, học sinh và phụ huynh</p>
      </div>

      <div className="flex items-center justify-center p-6">
        <form onSubmit={submit} className="w-full max-w-sm">
          <img src="/logo.png" alt="" className="mb-6 h-14 w-14 object-contain lg:hidden" />
          <h1 className="text-2xl font-bold text-slate-900">Đăng nhập</h1>
          <p className="mt-1 mb-8 text-sm text-slate-500">Dùng tài khoản do nhà trường cấp.</p>

          <label className="mb-1.5 block text-sm font-medium text-slate-700" htmlFor="username">
            Tên đăng nhập
          </label>
          <div className="relative mb-4">
            <UserIcon size={18} className="absolute top-1/2 left-4 -translate-y-1/2 text-slate-400" />
            <input id="username" className={input} value={userName} onChange={(e) => setUserName(e.target.value)} autoComplete="username" autoFocus required />
          </div>

          <label className="mb-1.5 block text-sm font-medium text-slate-700" htmlFor="password">
            Mật khẩu
          </label>
          <div className="relative mb-6">
            <Lock size={18} className="absolute top-1/2 left-4 -translate-y-1/2 text-slate-400" />
            <input id="password" className={input} type={visible ? "text" : "password"} value={passWord} onChange={(e) => setPassWord(e.target.value)} autoComplete="current-password" required />
            <button type="button" onClick={() => setVisible(!visible)} className="absolute top-1/2 right-4 -translate-y-1/2 text-slate-400" aria-label={visible ? "Ẩn mật khẩu" : "Hiện mật khẩu"}>
              {visible ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          </div>

          {error && (
            <div className="mb-4">
              <ErrorBox message={error} />
            </div>
          )}

          <button disabled={busy} className="flex w-full items-center justify-center gap-2 rounded-xl bg-brand-600 py-3 text-sm font-semibold text-white shadow-lg shadow-brand-600/25 transition hover:bg-brand-700 disabled:opacity-60">
            {busy && <Loader2 size={18} className="animate-spin" />}
            Đăng nhập
          </button>
        </form>
      </div>
    </div>
  );
}
