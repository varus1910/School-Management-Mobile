import { Bell, CalendarDays, CheckCircle2, ChevronLeft, ChevronRight, Loader2, type LucideIcon, Search, X, XCircle } from "lucide-react";
import { type FormEvent, type ReactNode, useEffect, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import { create } from "zustand";
import { colorByName, colorOf } from "./theme";
import { Card, Empty, ErrorBox, Loading } from "./ui";
import { useLoad } from "../lib/useLoad";

// ─── Thông báo nhanh và hộp xác nhận ────────────────────────────────────────
interface Toast {
  id: number;
  ok: boolean;
  text: string;
  /** Có tiêu đề = popup thông tin (tin nhắn, thông báo mới) */
  title?: string;
}
interface Ask {
  title: string;
  text: string;
  danger?: boolean;
  resolve: (yes: boolean) => void;
}

const useOverlay = create<{ toasts: Toast[]; ask: Ask | null }>(() => ({ toasts: [], ask: null }));

const TOAST_MS = 4000;
const dismiss = (id: number) => useOverlay.setState((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) }));

export function toast(text: string, ok = true, title?: string) {
  const id = Date.now() + Math.random();
  useOverlay.setState((s) => ({ toasts: [...s.toasts, { id, ok, text, title }] }));
  setTimeout(() => dismiss(id), TOAST_MS);
}

export function confirm(title: string, text: string, danger = true) {
  return new Promise<boolean>((resolve) => useOverlay.setState({ ask: { title, text, danger, resolve } }));
}

/** Tải dữ liệu để mở hộp thoại: chỉ báo khi lỗi */
export async function attempt(action: () => Promise<unknown>) {
  try {
    await action();
  } catch (e) {
    toast((e as Error).message, false);
  }
}

/** Chạy một thao tác ghi: báo thành công/thất bại, trả true nếu xong */
export async function run(action: () => Promise<unknown>, done: string) {
  try {
    await action();
    toast(done);
    return true;
  } catch (e) {
    toast((e as Error).message, false);
    return false;
  }
}

export function Overlays() {
  const { toasts, ask } = useOverlay();
  const answer = (yes: boolean) => {
    ask?.resolve(yes);
    useOverlay.setState({ ask: null });
  };
  return (
    <>
      {ask && (
        <Modal title={ask.title} onClose={() => answer(false)} top>
          <p className="text-sm whitespace-pre-line text-slate-600">{ask.text}</p>
          <div className="mt-6 flex justify-end gap-3">
            <Button variant="soft" onClick={() => answer(false)}>
              Huỷ
            </Button>
            <Button variant={ask.danger ? "danger" : "primary"} onClick={() => answer(true)}>
              Đồng ý
            </Button>
          </div>
        </Modal>
      )}
      {/* Popup kết quả: giữa phía trên màn hình, tự tắt sau vài giây */}
      <div className="pointer-events-none fixed inset-x-0 top-5 z-[70] flex flex-col items-center gap-3 px-4" aria-live="polite">
        {toasts.map((t) => (
          <div
            key={t.id}
            role={t.ok ? "status" : "alert"}
            className="toast-in pointer-events-auto relative w-full max-w-md overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl shadow-slate-900/15"
          >
            <div className="flex items-start gap-3.5 p-4 pr-11">
              <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-full ${t.title ? "bg-brand-50 text-brand-600" : t.ok ? "bg-emerald-50 text-emerald-600" : "bg-rose-50 text-rose-600"}`}>
                {t.title ? <Bell size={20} /> : t.ok ? <CheckCircle2 size={22} /> : <XCircle size={22} />}
              </span>
              <div className="min-w-0 pt-0.5">
                <p className="font-semibold text-slate-900">{t.title ?? (t.ok ? "Thành công" : "Không thành công")}</p>
                <p className="mt-0.5 text-sm whitespace-pre-line text-slate-600">{t.text}</p>
              </div>
            </div>
            <button onClick={() => dismiss(t.id)} className="absolute top-3 right-3 rounded-lg p-1.5 text-slate-400 hover:bg-slate-100" aria-label="Đóng thông báo">
              <X size={16} />
            </button>
            <span className={`toast-timer absolute bottom-0 left-0 h-1 ${t.title ? "bg-brand-500" : t.ok ? "bg-emerald-500" : "bg-rose-500"}`} style={{ animationDuration: `${TOAST_MS}ms` }} />
          </div>
        ))}
      </div>
    </>
  );
}

// ─── Nút, nhãn, hộp thoại ───────────────────────────────────────────────────
const variants = {
  primary: "bg-brand-600 text-white shadow-sm hover:bg-brand-700",
  soft: "bg-slate-100 text-slate-700 hover:bg-slate-200",
  danger: "bg-rose-600 text-white hover:bg-rose-700",
  success: "bg-emerald-600 text-white hover:bg-emerald-700",
  ghost: "text-brand-600 hover:bg-brand-50",
};

export function Button({ variant = "primary", icon: Icon, busy, children, className = "", ...rest }: {
  variant?: keyof typeof variants;
  icon?: LucideIcon;
  busy?: boolean;
} & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type="button"
      {...rest}
      disabled={busy || rest.disabled}
      className={`inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-50 ${variants[variant]} ${className}`}
    >
      {busy ? <Loader2 size={16} className="animate-spin" /> : Icon && <Icon size={16} />}
      {children}
    </button>
  );
}

export function IconButton({ icon: Icon, label, onClick, danger }: { icon: LucideIcon; label: string; onClick: () => void; danger?: boolean }) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      onClick={(e) => {
        e.stopPropagation();
        onClick();
      }}
      className={`rounded-lg p-2 transition ${danger ? "text-rose-500 hover:bg-rose-50" : "text-slate-500 hover:bg-brand-50 hover:text-brand-600"}`}
    >
      <Icon size={17} />
    </button>
  );
}

const badgeTones = {
  green: "bg-emerald-50 text-emerald-700",
  red: "bg-rose-50 text-rose-700",
  amber: "bg-amber-50 text-amber-700",
  blue: "bg-brand-50 text-brand-700",
  gray: "bg-slate-100 text-slate-600",
};

export function Badge({ tone = "gray", children }: { tone?: keyof typeof badgeTones; children: ReactNode }) {
  return <span className={`inline-block rounded-full px-2.5 py-1 text-xs font-semibold whitespace-nowrap ${badgeTones[tone]}`}>{children}</span>;
}

/** Màu nhãn theo trạng thái tiếng Việt mà backend trả về */
export function statusTone(status?: string | null): keyof typeof badgeTones {
  const s = (status ?? "").toLowerCase();
  if (["đã đóng", "đã duyệt", "đã chấm", "có mặt", "approved", "paid", "success"].includes(s)) return "green";
  if (["chưa đóng", "từ chối", "vắng mặt", "rejected", "failed"].includes(s)) return "red";
  if (["chờ duyệt", "đi trễ", "nộp trễ", "pending"].includes(s)) return "amber";
  if (["đã nộp"].includes(s)) return "blue";
  return "gray";
}

export function Modal({ title, onClose, children, wide, top }: {
  title: string;
  onClose: () => void;
  children: ReactNode;
  wide?: boolean;
  top?: boolean;
}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);
  return (
    <div className={`fixed inset-0 flex items-start justify-center overflow-y-auto bg-slate-900/50 p-4 backdrop-blur-sm sm:items-center ${top ? "z-[60]" : "z-50"}`}>
      <div role="dialog" aria-modal="true" aria-label={title} className={`my-auto w-full rounded-2xl bg-white shadow-2xl ${wide ? "max-w-4xl" : "max-w-lg"}`}>
        <header className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <h2 className="text-lg font-semibold text-slate-900">{title}</h2>
          <button onClick={onClose} className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100" aria-label="Đóng">
            <X size={20} />
          </button>
        </header>
        <div className="p-6">{children}</div>
      </div>
    </div>
  );
}

// ─── Form ───────────────────────────────────────────────────────────────────
export interface Option {
  value: string;
  label: string;
}
export interface Field {
  name: string;
  label: string;
  type?: "text" | "email" | "password" | "number" | "date" | "time" | "datetime-local" | "textarea" | "select" | "multiselect" | "checkbox" | "file";
  options?: Option[];
  optional?: boolean;
  half?: boolean;
  accept?: string;
  placeholder?: string;
  /** Chỉ hiện khi điều kiện đúng */
  show?: (values: Values) => boolean;
}
export type Values = Record<string, any>;

export const inputClass =
  "w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm outline-none transition focus:border-brand-600 focus:ring-4 focus:ring-brand-100";

/**
 * Ô ngày hiển thị dd/mm/yyyy (thêm hh:mm nếu withTime) thay cho ô của trình duyệt vốn theo ngôn ngữ máy.
 * Giá trị vẫn là "yyyy-mm-dd" hoặc "yyyy-mm-ddThh:mm" như input gốc; nút lịch mở bảng chọn ngày của trình duyệt.
 */
export function DateInput({ value, onChange, withTime, id, required, min, max, label, className = "" }: {
  value: string;
  onChange: (value: string) => void;
  withTime?: boolean;
  id?: string;
  required?: boolean;
  min?: string;
  max?: string;
  label?: string;
  className?: string;
}) {
  const picker = useRef<HTMLInputElement>(null);
  const field = useRef<HTMLInputElement>(null);
  const toText = (iso: string) => {
    if (!iso) return "";
    const text = `${iso.slice(8, 10)}/${iso.slice(5, 7)}/${iso.slice(0, 4)}`;
    return withTime && iso.length >= 16 ? `${text} ${iso.slice(11, 16)}` : text;
  };
  const [text, setText] = useState(toText(value));
  useEffect(() => setText(toText(value)), [value]);

  function type(raw: string) {
    field.current?.setCustomValidity("");
    const wrong = () => field.current?.setCustomValidity("Ngày giờ không có thật, vui lòng kiểm tra lại");
    const digits = raw.replace(/\D/g, "").slice(0, withTime ? 12 : 8);
    const parts = [digits.slice(0, 2), digits.slice(2, 4), digits.slice(4, 8)].filter(Boolean).join("/");
    setText(digits.length > 8 ? `${parts} ${digits.slice(8, 10)}${digits.length > 10 ? ":" + digits.slice(10) : ""}` : parts);
    if (!digits) return onChange("");
    if (digits.length < (withTime ? 12 : 8)) return;
    const day = `${digits.slice(4, 8)}-${digits.slice(2, 4)}-${digits.slice(0, 2)}`;
    // bỏ qua ngày không có thật như 31/02
    const real = !Number.isNaN(Date.parse(day)) && new Date(day + "T00:00:00Z").toISOString().slice(0, 10) === day;
    if (!real) return wrong();
    if (!withTime) return onChange(day);
    const hh = Number(digits.slice(8, 10));
    const mm = Number(digits.slice(10, 12));
    if (hh < 24 && mm < 60) onChange(`${day}T${digits.slice(8, 10)}:${digits.slice(10, 12)}`);
    else wrong();
  }

  return (
    <div className={`relative ${className}`}>
      <input
        ref={field}
        id={id}
        required={required}
        inputMode="numeric"
        autoComplete="off"
        aria-label={label}
        placeholder={withTime ? "dd/mm/yyyy hh:mm" : "dd/mm/yyyy"}
        pattern={withTime ? "\\d{2}/\\d{2}/\\d{4} \\d{2}:\\d{2}" : "\\d{2}/\\d{2}/\\d{4}"}
        title={withTime ? "Nhập theo dạng ngày/tháng/năm giờ:phút" : "Nhập theo dạng ngày/tháng/năm"}
        value={text}
        onChange={(e) => type(e.target.value)}
        className={`${inputClass} pr-11`}
      />
      <input
        ref={picker}
        type={withTime ? "datetime-local" : "date"}
        tabIndex={-1}
        aria-hidden="true"
        className="pointer-events-none absolute bottom-0 left-4 h-0 w-0 opacity-0"
        value={value}
        min={min}
        max={max}
        onChange={(e) => e.target.value && onChange(e.target.value)}
      />
      <button
        type="button"
        onClick={() => picker.current?.showPicker?.()}
        className="absolute top-1/2 right-2 -translate-y-1/2 rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-brand-600"
        aria-label="Mở lịch chọn ngày"
      >
        <CalendarDays size={18} />
      </button>
    </div>
  );
}

export function Select({ value, onChange, options, placeholder, className = "" }: {
  value: string | number;
  onChange: (value: string) => void;
  options: Option[];
  placeholder?: string;
  className?: string;
}) {
  return (
    <select value={value} onChange={(e) => onChange(e.target.value)} className={`${inputClass} ${className}`} aria-label={placeholder}>
      {placeholder !== undefined && <option value="">{placeholder}</option>}
      {options.map((o) => (
        <option key={o.value} value={o.value}>
          {o.label}
        </option>
      ))}
    </select>
  );
}

export function FormModal({ title, fields, initial = {}, submitLabel = "Lưu", extra, onSubmit, onClose }: {
  title: string;
  fields: Field[];
  initial?: Values;
  submitLabel?: string;
  /** Nội dung thêm dưới các ô nhập, ví dụ ô tải file */
  extra?: ReactNode;
  /** Ném lỗi để giữ form mở và hiện lỗi */
  onSubmit: (values: Values) => Promise<unknown>;
  onClose: () => void;
}) {
  const [values, setValues] = useState<Values>(initial);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();
  const set = (name: string, value: unknown) => setValues((v) => ({ ...v, [name]: value }));
  const visible = fields.filter((f) => !f.show || f.show(values));

  async function submit(e: FormEvent) {
    e.preventDefault();
    const missing = visible.find((f) => f.type === "multiselect" && !f.optional && !values[f.name]?.length);
    if (missing) return setError(`Vui lòng chọn ${missing.label.toLowerCase()}`);
    setBusy(true);
    setError(undefined);
    try {
      await onSubmit(values);
      toast("Đã lưu thành công");
      onClose();
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  }

  return (
    <Modal title={title} onClose={onClose}>
      <form onSubmit={submit} className="grid grid-cols-2 gap-4">
        {visible.map((f) => {
          const common = { id: f.name, required: !f.optional, className: inputClass, placeholder: f.placeholder };
          return (
            <div key={f.name} className={f.half ? "col-span-2 sm:col-span-1" : "col-span-2"}>
              {f.type !== "checkbox" && (
                <label htmlFor={f.name} className="mb-1.5 block text-sm font-medium text-slate-700">
                  {f.label}
                  {!f.optional && <span className="text-rose-500"> *</span>}
                </label>
              )}
              {f.type === "textarea" ? (
                <textarea {...common} rows={3} value={values[f.name] ?? ""} onChange={(e) => set(f.name, e.target.value)} />
              ) : f.type === "select" ? (
                <select {...common} value={values[f.name] ?? ""} onChange={(e) => set(f.name, e.target.value)}>
                  <option value="">-- Chọn --</option>
                  {f.options?.map((o) => (
                    <option key={o.value} value={o.value}>
                      {o.label}
                    </option>
                  ))}
                </select>
              ) : f.type === "multiselect" ? (
                <div className="flex max-h-40 flex-wrap gap-2 overflow-y-auto rounded-xl border border-slate-200 p-3">
                  {f.options?.map((o) => {
                    const list: string[] = values[f.name] ?? [];
                    const on = list.includes(o.value);
                    return (
                      <button
                        type="button"
                        key={o.value}
                        aria-pressed={on}
                        onClick={() => set(f.name, on ? list.filter((v) => v !== o.value) : [...list, o.value])}
                        className={`rounded-full border px-3 py-1 text-xs font-medium ${on ? "border-brand-600 bg-brand-600 text-white" : "border-slate-200 text-slate-600"}`}
                      >
                        {o.label}
                      </button>
                    );
                  })}
                </div>
              ) : f.type === "checkbox" ? (
                <label className="flex items-center gap-2.5 text-sm font-medium text-slate-700">
                  <input type="checkbox" className="h-4 w-4 accent-brand-600" checked={!!values[f.name]} onChange={(e) => set(f.name, e.target.checked)} />
                  {f.label}
                </label>
              ) : f.type === "date" || f.type === "datetime-local" ? (
                <DateInput id={f.name} required={!f.optional} withTime={f.type === "datetime-local"} value={values[f.name] ?? ""} onChange={(v) => set(f.name, v)} />
              ) : f.type === "file" ? (
                <input {...common} type="file" accept={f.accept} onChange={(e) => set(f.name, e.target.files?.[0])} />
              ) : (
                <input {...common} type={f.type ?? "text"} value={values[f.name] ?? ""} onChange={(e) => set(f.name, e.target.value)} />
              )}
            </div>
          );
        })}
        {extra && <div className="col-span-2">{extra}</div>}
        {error && (
          <div className="col-span-2">
            <ErrorBox message={error} />
          </div>
        )}
        <div className="col-span-2 flex justify-end gap-3 pt-2">
          <Button variant="soft" onClick={onClose}>
            Huỷ
          </Button>
          <Button type="submit" busy={busy}>
            {submitLabel}
          </Button>
        </div>
      </form>
    </Modal>
  );
}

// ─── Đầu trang, bảng, phân trang ────────────────────────────────────────────
/** Tiêu đề trang: nền trắng, một màu thương hiệu, giống màn hình chức năng trên mobile */
export function Hero({ title, subtitle, icon: Icon, actions }: {
  title: string;
  subtitle?: ReactNode;
  icon: LucideIcon;
  actions?: ReactNode;
}) {
  // Màu đầu trang theo mục đang mở, ví dụ /admin/events
  const color = colorOf(useLocation().pathname.split("/")[2] ?? "");
  return (
    <header className={`relative flex flex-wrap items-center gap-4 overflow-hidden rounded-2xl border bg-gradient-to-r to-white p-5 ${color.soft}`}>
      <Icon size={120} className="pointer-events-none absolute -right-4 -bottom-8 text-slate-900/5 print:hidden" />
      <span className={`grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-gradient-to-br text-white shadow-md ${color.solid}`}>
        <Icon size={24} />
      </span>
      <div className="min-w-0 flex-1">
        <h2 className="text-xl font-bold tracking-tight text-slate-900">{title}</h2>
        {subtitle && <p className="mt-0.5 text-sm text-slate-500">{subtitle}</p>}
      </div>
      {actions && <div className="relative flex flex-wrap gap-2">{actions}</div>}
    </header>
  );
}

export function SearchBox({ value, onChange, placeholder = "Tìm kiếm..." }: { value: string; onChange: (v: string) => void; placeholder?: string }) {
  const [text, setText] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => text !== value && onChange(text), 350);
    return () => clearTimeout(timer);
  }, [text]);
  return (
    <div className="relative min-w-48 flex-1">
      <Search size={17} className="absolute top-1/2 left-3.5 -translate-y-1/2 text-slate-400" />
      <input value={text} onChange={(e) => setText(e.target.value)} placeholder={placeholder} aria-label={placeholder} className={`${inputClass} pl-10`} />
    </div>
  );
}

export interface Column<T> {
  label: string;
  render: (row: T) => ReactNode;
  className?: string;
}

export function Table<T>({ columns, rows, rowKey, actions, onRowClick, empty = "Chưa có dữ liệu" }: {
  columns: Column<T>[];
  rows: T[];
  rowKey: (row: T) => string;
  actions?: (row: T) => ReactNode;
  onRowClick?: (row: T) => void;
  empty?: string;
}) {
  const section = colorOf(useLocation().pathname.split("/")[2] ?? "");
  if (rows.length === 0) return <Empty text={empty} />;
  return (
    <div className="-mx-5 overflow-x-auto">
      <table className="w-full min-w-[560px] text-left text-sm">
        <thead>
          <tr className={`text-xs tracking-wide uppercase ${section.tile}`}>
            {columns.map((c) => (
              <th key={c.label} className={`px-5 py-3 font-semibold ${c.className ?? ""}`}>
                {c.label}
              </th>
            ))}
            {actions && <th className="px-5 py-3 text-right font-semibold">Thao tác</th>}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {rows.map((row, index) => (
            <tr key={rowKey(row)} onClick={onRowClick && (() => onRowClick(row))} className={`transition hover:bg-brand-50/40 ${onRowClick ? "cursor-pointer" : ""}`}>
              {columns.map((c, i) => (
                <td key={c.label} className={`px-5 py-3 align-middle ${c.className ?? ""}`}>
                  {i === 0 ? (
                    <div className="flex items-center gap-3">
                      <span className={`h-8 w-1.5 shrink-0 rounded-full bg-gradient-to-b ${colorByName(String(index)).solid}`} />
                      <div className="min-w-0">{c.render(row)}</div>
                    </div>
                  ) : (
                    c.render(row)
                  )}
                </td>
              ))}
              {actions && (
                <td className="px-5 py-2 text-right">
                  <div className="flex justify-end gap-1">{actions(row)}</div>
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function Pager({ page, total, pageSize, onChange }: { page: number; total: number; pageSize: number; onChange: (page: number) => void }) {
  const pages = Math.max(1, Math.ceil(total / pageSize));
  return (
    <div className="mt-4 flex items-center justify-between gap-3 text-sm text-slate-500">
      <span>{total} kết quả</span>
      <div className="flex items-center gap-2">
        <Button variant="soft" icon={ChevronLeft} disabled={page <= 1} onClick={() => onChange(page - 1)} aria-label="Trang trước" />
        <span>
          {page} / {pages}
        </span>
        <Button variant="soft" icon={ChevronRight} disabled={page >= pages} onClick={() => onChange(page + 1)} aria-label="Trang sau" />
      </div>
    </div>
  );
}

/** Tải dữ liệu rồi mới vẽ; lỗi thì cho thử lại */
export function Loader<T>({ load, deps, children }: { load: () => Promise<T>; deps: unknown[]; children: (data: T, reload: () => void) => ReactNode }) {
  const { data, error, loading, reload } = useLoad(load, deps);
  if (error) return <ErrorBox message={error} onRetry={reload} />;
  // giữ dữ liệu cũ trên màn hình khi tải lại cho đỡ nháy
  if (data === undefined) return loading ? <Loading /> : null;
  return <div className={loading ? "opacity-60 transition-opacity" : ""}>{children(data, reload)}</div>;
}

export const PAGE_SIZE = 10;

/** Danh sách phân trang ở server, kèm ô tìm kiếm và bộ lọc */
export function ListCard<T>({ load, deps = [], columns, rowKey, actions, onRowClick, search, filters, empty }: {
  load: (q: { page: number; search: string }) => Promise<{ items: T[]; totalCount: number }>;
  deps?: unknown[];
  columns: Column<T>[];
  rowKey: (row: T) => string;
  actions?: (row: T, reload: () => void) => ReactNode;
  onRowClick?: (row: T) => void;
  search?: string;
  filters?: ReactNode;
  empty?: string;
}) {
  const [query, setQuery] = useState({ page: 1, search: "" });
  const filterKey = JSON.stringify(deps);
  useEffect(() => setQuery((q) => ({ ...q, page: 1 })), [filterKey]);

  return (
    <Card>
      {(search || filters) && (
        <div className="mb-4 flex flex-wrap gap-3">
          {search && <SearchBox value={query.search} placeholder={search} onChange={(text) => setQuery({ page: 1, search: text })} />}
          {filters}
        </div>
      )}
      <Loader<{ items: T[]; totalCount: number }> load={() => load(query)} deps={[query.page, query.search, filterKey]}>
        {(data, reload) => (
          <>
            <Table<T> columns={columns} rows={data.items as T[]} rowKey={rowKey} actions={actions && ((row) => actions(row, reload))} onRowClick={onRowClick} empty={empty} />
            <Pager page={query.page} total={data.totalCount} pageSize={PAGE_SIZE} onChange={(page) => setQuery((q) => ({ ...q, page }))} />
          </>
        )}
      </Loader>
    </Card>
  );
}

/** Phân trang tại trình duyệt cho API trả về cả danh sách */
export function pageOf<T>(items: T[], page: number) {
  return { items: items.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE), totalCount: items.length };
}

export function Tabs<T extends string>({ value, onChange, tabs }: { value: T; onChange: (v: T) => void; tabs: { value: T; label: string }[] }) {
  return (
    <div className="flex flex-wrap gap-2" role="tablist">
      {tabs.map((t) => (
        <button
          key={t.value}
          role="tab"
          aria-selected={value === t.value}
          onClick={() => onChange(t.value)}
          className={`rounded-full px-4 py-1.5 text-sm font-semibold transition ${value === t.value ? "bg-brand-600 text-white shadow" : "bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-50"}`}
        >
          {t.label}
        </button>
      ))}
    </div>
  );
}
