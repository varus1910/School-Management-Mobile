import { ChevronRight, LogOut, Menu, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Link, NavLink, Outlet, useLocation } from "react-router-dom";
import { api } from "../lib/api";
import { useLiveConversations, useLiveNotification } from "../lib/firebase";
import { useAuth } from "../store/auth";
import { useConfig } from "../store/config";
import { toast } from "./kit";
import { navigation, roleName } from "./nav";
import { colorOf } from "./theme";
import TermSettings from "./TermSettings";
import { Avatar, Loading } from "./ui";

export default function Layout() {
  const user = useAuth((s) => s.user)!;
  const { loaded, load } = useConfig();
  const [open, setOpen] = useState(false);
  const pathname = useLocation().pathname.replace(/(.)\/$/, "$1");

  // Báo tin nhắn và thông báo mới, đếm số tin chưa đọc trên menu
  const { live } = useLiveConversations();
  const unread = live.reduce((sum, c) => sum + c.unread, 0);
  const since = useRef(Date.now());
  useEffect(() => {
    const fresh = live.filter((c) => c.lastMessageAt > since.current && c.lastMessage?.senderId !== user.id);
    if (fresh.length === 0) return;
    since.current = Math.max(...fresh.map((c) => c.lastMessageAt));
    if (!pathname.endsWith("/chat")) fresh.forEach((c) => toast(c.lastMessage?.content ?? "", true, `Tin nhắn mới từ ${c.lastMessage?.senderName ?? "một người"}`));
  }, [live]);
  useLiveNotification((title) => toast(title, true, "Thông báo mới"));

  useEffect(() => {
    load();
  }, [load]);
  useEffect(() => setOpen(false), [pathname]);

  const groups = navigation[user.role];
  const currentGroup = groups.find((g) => g.items.some((i) => pathname === `/${user.role}${i.path && `/${i.path}`}`));
  const current = currentGroup?.items.find((i) => pathname === `/${user.role}${i.path && `/${i.path}`}`);

  async function logout() {
    const { refreshToken, clear } = useAuth.getState();
    try {
      await api.post("/auth/logout", { refreshToken });
    } catch {
      // vẫn đăng xuất ở trình duyệt dù server không phản hồi
    }
    clear();
  }

  return (
    <div className="min-h-screen lg:pl-64 print:pl-0">
      {open && <div className="fixed inset-0 z-20 bg-slate-900/40 lg:hidden" onClick={() => setOpen(false)} />}
      <aside
        className={`print:hidden fixed inset-y-0 left-0 z-30 flex w-64 flex-col border-r border-slate-200 bg-white transition-transform lg:translate-x-0 ${open ? "translate-x-0" : "-translate-x-full"}`}
      >
        <div className="flex h-16 items-center gap-2.5 px-5">
          <img src="/logo.svg" alt="" className="h-9 w-9 object-contain" />
          <span className="text-lg font-bold text-brand-600">EduManage</span>
          <button className="ml-auto text-slate-400 lg:hidden" onClick={() => setOpen(false)} aria-label="Đóng menu">
            <X size={20} />
          </button>
        </div>
        <nav className="flex-1 space-y-5 overflow-y-auto px-3 py-3">
          {groups.map((group, index) => (
            <div key={index}>
              {group.title && (
                <p className="mb-1.5 px-3 text-[11px] font-semibold tracking-wider text-slate-400 uppercase">{group.title}</p>
              )}
              {group.items.map(({ path, label, icon: Icon }) => (
                <NavLink
                  key={path}
                  to={`/${user.role}${path && `/${path}`}`}
                  end
                  className={({ isActive }) =>
                    `relative flex items-center gap-3 rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${
                      isActive
                        ? "bg-brand-50 font-semibold text-brand-700 before:absolute before:inset-y-1.5 before:-left-3 before:w-1 before:rounded-r-full before:bg-brand-600"
                        : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                    }`
                  }
                >
                  <span className={`grid h-7 w-7 shrink-0 place-items-center rounded-lg ${colorOf(path).tile}`}>
                    <Icon size={16} />
                  </span>
                  {label}
                  {path === "chat" && unread > 0 && <span className="ml-auto rounded-full bg-rose-500 px-2 py-0.5 text-xs font-bold text-white">{unread}</span>}
                </NavLink>
              ))}
            </div>
          ))}
        </nav>
        <button onClick={logout} className="m-3 flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-rose-600 hover:bg-rose-50">
          <LogOut size={18} />
          Đăng xuất
        </button>
      </aside>

      <header className="print:hidden sticky top-0 z-10 flex h-16 items-center gap-4 border-b border-slate-200 bg-white/90 px-4 backdrop-blur sm:px-8">
        <button className="text-slate-600 lg:hidden" onClick={() => setOpen(true)} aria-label="Mở menu">
          <Menu size={22} />
        </button>
        <nav aria-label="Vị trí trang" className="flex min-w-0 items-center gap-1.5 text-sm">
          <span className="hidden text-slate-400 sm:inline">{currentGroup?.title ?? roleName[user.role]}</span>
          <ChevronRight size={15} className="hidden shrink-0 text-slate-300 sm:block" />
          <h1 className="truncate font-semibold text-slate-900">{current?.label}</h1>
        </nav>
        <TermSettings canEdit={user.role === "admin"} />
        <div className="ml-auto flex items-center gap-3 sm:ml-0">
          <div className="hidden text-right md:block">
            <p className="text-sm font-semibold text-slate-800">{user.fullName}</p>
            <p className="text-xs text-slate-400">{roleName[user.role]}</p>
          </div>
          <Link to={`/${user.role}/profile`} aria-label="Hồ sơ cá nhân">
            <Avatar name={user.fullName} url={user.avatarUrl} />
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-7xl p-4 sm:p-8">{loaded ? <Outlet /> : <Loading />}</main>
    </div>
  );
}
