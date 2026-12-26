import { Link } from "react-router-dom";
import { useAuth } from "../store/auth";
import { navigation } from "./nav";

const tints = [
  "from-blue-500 to-blue-700",
  "from-violet-500 to-indigo-700",
  "from-teal-500 to-emerald-700",
  "from-orange-400 to-rose-600",
  "from-rose-500 to-pink-700",
  "from-sky-500 to-blue-600",
  "from-amber-400 to-orange-600",
];

/** Các ô chức năng nhiều màu ở trang chủ, giống màn hình chính của app mobile */
export default function QuickLinks() {
  const role = useAuth((s) => s.user!.role);
  const items = navigation[role].flatMap((g) => g.items).filter((i) => i.path && i.path !== "profile");
  return (
    <nav aria-label="Chức năng" className="mb-6 grid grid-cols-3 gap-3 sm:grid-cols-4 lg:grid-cols-6">
      {items.map(({ path, label, icon: Icon }, i) => (
        <Link key={path} to={`/${role}/${path}`} className="group flex flex-col items-center gap-2 rounded-2xl border border-slate-200/70 bg-white p-3 text-center shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
          <span className={`rounded-2xl bg-gradient-to-br p-3 text-white transition group-hover:scale-105 ${tints[i % tints.length]}`}>
            <Icon size={22} />
          </span>
          <span className="text-xs font-semibold text-slate-700">{label}</span>
        </Link>
      ))}
    </nav>
  );
}
