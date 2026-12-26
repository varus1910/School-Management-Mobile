import { ArrowRight, ChevronLeft, ChevronRight } from "lucide-react";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

export interface Slide {
  theme: "blue" | "teal" | "orange" | "violet";
  tag: string;
  title: string;
  text: string;
  image: string;
  to: string;
  action: string;
}

const themes = {
  blue: "from-blue-600 to-blue-900",
  teal: "from-teal-500 to-emerald-800",
  orange: "from-orange-500 to-rose-700",
  violet: "from-violet-600 to-indigo-900",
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
            <div className="hidden h-48 w-72 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-white p-3 shadow-xl md:flex">
              <img src={s.image} alt="" className={`h-full w-full object-contain transition-transform duration-700 ${i === index ? "scale-100" : "scale-90"}`} />
            </div>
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
