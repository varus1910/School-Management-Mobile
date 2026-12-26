import { LogOut, Menu, X } from "lucide-react";
import { useEffect, useState } from "react";
import { Link, NavLink, Outlet, useLocation } from "react-router-dom";
import { api } from "../lib/api";
import { useAuth } from "../store/auth";
import { useConfig } from "../store/config";
import { navigation, roleName } from "./nav";
import { Avatar, Loading } from "./ui";

export default function Layout() {
  const user = useAuth((s) => s.user)!;
  const { schoolYear, term, loaded, load } = useConfig();
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();

  useEffect(() => {
    load();
  }, [load]);
  useEffect(() => setOpen(false), [pathname]);

  const groups = navigation[user.role];
  const current = groups.flatMap((g) => g.items).find((i) => pathname === `/${user.role}${i.path && `/${i.path}`}`);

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
          <img src="/logo.png" alt="" className="h-9 w-9 object-contain" />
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
                    `flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                      isActive ? "bg-brand-600 text-white shadow-sm" : "text-slate-600 hover:bg-slate-100"
                    }`
                  }
                >
                  <Icon size={18} />
                  {label}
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
        <h1 className="truncate text-lg font-semibold text-slate-900">{current?.label}</h1>
        <span className="ml-auto hidden rounded-full bg-brand-50 px-3 py-1 text-xs font-semibold text-brand-700 sm:block">
          Năm học {schoolYear} – {schoolYear + 1} · HK{term}
        </span>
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
