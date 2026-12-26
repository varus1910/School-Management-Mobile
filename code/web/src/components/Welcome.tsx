import { CalendarDays } from "lucide-react";
import type { ReactNode } from "react";
import { useAuth } from "../store/auth";
import { useConfig } from "../store/config";
import { roleName } from "./nav";
import { Avatar } from "./ui";

function greeting() {
  const hour = new Date().getHours();
  if (hour < 11) return "Chào buổi sáng";
  if (hour < 14) return "Chào buổi trưa";
  if (hour < 18) return "Chào buổi chiều";
  return "Chào buổi tối";
}

/** Khối chào ở trang chủ giống app mobile; `children` (thẻ số liệu) nằm đè lên mép dưới */
export default function Welcome({ detail, aside, children }: { detail?: ReactNode; aside?: ReactNode; children?: ReactNode }) {
  const user = useAuth((s) => s.user!);
  const { schoolYear, term } = useConfig();
  const today = new Date().toLocaleDateString("vi-VN", { weekday: "long", day: "2-digit", month: "2-digit", year: "numeric" });

  return (
    <div>
      <section className={`relative overflow-hidden rounded-3xl bg-brand-600 px-5 pt-5 text-white sm:px-7 sm:pt-6 ${children ? "pb-20" : "pb-6"}`}>
        {/* hoạ tiết nền */}
        <svg className="pointer-events-none absolute -top-16 -right-10 h-72 w-72 text-white/10" viewBox="0 0 200 200" aria-hidden="true">
          <circle cx="100" cy="100" r="98" fill="none" stroke="currentColor" strokeWidth="2" />
          <circle cx="100" cy="100" r="70" fill="none" stroke="currentColor" strokeWidth="2" />
          <circle cx="100" cy="100" r="42" fill="currentColor" />
        </svg>
        <div className="relative flex flex-wrap items-center justify-between gap-3 text-sm">
          <span className="text-brand-100">
            {greeting()} · <span className="first-letter:uppercase">{today}</span>
          </span>
          <span className="flex items-center gap-2 rounded-full bg-white/15 px-3 py-1.5 text-xs font-semibold">
            <CalendarDays size={14} /> Năm học {schoolYear} – {schoolYear + 1} · HK{term}
          </span>
        </div>
        <div className="relative mt-4 flex flex-wrap items-center gap-4">
          <div className="flex min-w-0 flex-1 items-center gap-4 rounded-2xl bg-white/10 p-4 ring-1 ring-white/15 sm:max-w-md">
            <span className="rounded-full ring-4 ring-white/25">
              <Avatar name={user.fullName} url={user.avatarUrl} size={60} />
            </span>
            <div className="min-w-0">
              <p className="text-[11px] font-bold tracking-[0.15em] text-amber-300 uppercase">{roleName[user.role]}</p>
              <p className="truncate text-xl font-bold">{user.fullName}</p>
              {detail && <p className="truncate text-sm text-brand-100">{detail}</p>}
            </div>
          </div>
          {aside}
        </div>
      </section>
      {children && <div className="relative -mt-14 px-3 sm:px-5">{children}</div>}
    </div>
  );
}
