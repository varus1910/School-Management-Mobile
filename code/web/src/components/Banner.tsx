import { ArrowRight, ChevronLeft, ChevronRight } from "lucide-react";
import { type ComponentType, useEffect, useState } from "react";
import { Link } from "react-router-dom";

export interface Slide {
  theme: keyof typeof themes;
  tag: string;
  title: string;
  text: string;
  art: ComponentType<{ className?: string }>;
  to: string;
  action: string;
}

// Các sắc xanh cùng tông thương hiệu, mỗi chủ đề một sắc
const themes = {
  brand: "from-brand-600 to-brand-900",
  navy: "from-slate-800 to-brand-900",
  sky: "from-sky-600 to-brand-700",
  indigo: "from-indigo-600 to-brand-900",
};

const DELAY = 5000;

export default function Banner({ slides }: { slides: Slide[] }) {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const go = (next: number) => setIndex((next + slides.length) % slides.length);

  useEffect(() => {
    // Người dùng tắt hiệu ứng chuyển động thì không tự chạy, vẫn bấm chuyển được
    if (paused || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = setTimeout(() => go(index + 1), DELAY);
    return () => clearTimeout(timer);
  }, [index, paused]);

  const arrow = "rounded-full bg-white/15 p-1.5 text-white transition hover:bg-white/30";

  return (
    <section
      aria-roledescription="carousel"
      className="relative overflow-hidden rounded-3xl text-white shadow-lg"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      <div className="grid">
        {slides.map((s, i) => (
          <div
            key={s.tag}
            aria-hidden={i !== index}
            className={`col-start-1 row-start-1 flex items-center gap-8 bg-gradient-to-br px-7 pt-7 pb-16 transition-all duration-700 sm:px-10 ${themes[s.theme]} ${i === index ? "opacity-100" : "invisible opacity-0"}`}
          >
            <div className="min-w-0 flex-1">
              <span className="rounded-full bg-white/20 px-3 py-1 text-xs font-semibold tracking-wide uppercase">{s.tag}</span>
              <h2 className="mt-4 text-2xl font-bold sm:text-3xl">{s.title}</h2>
              <p className="mt-2 max-w-xl text-sm text-white/85 sm:text-base">{s.text}</p>
              <Link to={s.to} className="mt-5 inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-semibold text-slate-900 transition hover:bg-white/90">
                {s.action} <ArrowRight size={16} />
              </Link>
            </div>
            <s.art className={`hidden h-52 w-72 shrink-0 transition-transform duration-700 md:block ${i === index ? "scale-100" : "scale-90"}`} />
          </div>
        ))}
      </div>

      <div className="absolute inset-x-0 bottom-4 flex items-center justify-between px-7 sm:px-10">
        <div className="flex gap-2">
          {slides.map((s, i) => (
            <button
              key={s.tag}
              onClick={() => go(i)}
              aria-label={`Chủ đề ${s.tag}`}
              aria-current={i === index}
              className={`h-2 rounded-full transition-all ${i === index ? "w-8 bg-white" : "w-2 bg-white/50 hover:bg-white/80"}`}
            />
          ))}
        </div>
        <div className="flex gap-2">
          <button className={arrow} onClick={() => go(index - 1)} aria-label="Chủ đề trước">
            <ChevronLeft size={18} />
          </button>
          <button className={arrow} onClick={() => go(index + 1)} aria-label="Chủ đề sau">
            <ChevronRight size={18} />
          </button>
        </div>
      </div>
    </section>
  );
}
