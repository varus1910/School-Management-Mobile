import { ArrowUp, Bot, CalendarDays, GraduationCap, Sparkles, Trash2, Upload, Wallet } from "lucide-react";
import { type KeyboardEvent, useEffect, useRef, useState } from "react";
import { asList } from "../lib/list";
import { aiChatService } from "../services/aiChat.service";
import { type Role, useAuth } from "../store/auth";
import type { ChatMessage } from "../types/aiChat";
import { Button, confirm, Hero, run, toast } from "./kit";
import { Avatar, Loading } from "./ui";

const greetings: Record<Role, { text: string; suggestions: string[] }> = {
  admin: { text: "Mình có thể hỗ trợ tra cứu thống kê và quản lý trường học. Bạn cũng có thể tải tài liệu nội quy lên để mình học thêm.", suggestions: ["Thống kê học sinh?", "Danh sách giáo viên?", "Nội quy nhà trường?"] },
  teacher: { text: "Mình có thể tra cứu lịch dạy, danh sách học sinh, lịch thi và sự kiện cho thầy cô.", suggestions: ["Lịch dạy tuần này?", "Danh sách học sinh lớp tôi?", "Lịch thi học kì này?"] },
  student: { text: "Mình có thể giúp bạn tra cứu điểm, lịch học, lịch thi, học phí và nội quy.", suggestions: ["Điểm học kì của tôi?", "Lịch thi sắp tới?", "Học phí học kì này?"] },
  parent: { text: "Mình có thể tra cứu điểm, điểm danh, lịch học và học phí của con.", suggestions: ["Học phí của con năm nay?", "Điểm học kì của con?", "Con đi học tháng này thế nào?"] },
};
const suggestionIcons = [CalendarDays, GraduationCap, Wallet];

const clock = (iso: string) => new Date(iso).toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" });

/** Chữ **in đậm**, tiêu đề ### và danh sách trong câu trả lời */
function Answer({ text }: { text: string }) {
  const bold = (line: string) => line.split(/\*\*(.+?)\*\*/g).map((part, j) => (j % 2 ? <b key={j} className="font-semibold text-slate-900">{part}</b> : part));
  return (
    <div className="space-y-1.5">
      {text.split("\n").map((line, i) => {
        if (!line.trim()) return <div key={i} className="h-1" />;
        const heading = line.match(/^\s*#{1,4}\s+(.*)/);
        if (heading) return <p key={i} className="pt-1 font-semibold text-slate-900">{bold(heading[1])}</p>;
        const bullet = line.match(/^(\s*)[*-]\s+(.*)/);
        if (bullet) return (
          <p key={i} className={`flex gap-2.5 ${bullet[1].length >= 2 ? "pl-6" : "pl-1"}`}>
            <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-brand-500" aria-hidden />
            <span>{bold(bullet[2])}</span>
          </p>
        );
        const numbered = line.match(/^\s*(\d+)[.)]\s+(.*)/);
        if (numbered) return (
          <p key={i} className="flex gap-2.5 pl-1">
            <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-brand-50 text-[11px] font-bold text-brand-700">{numbered[1]}</span>
            <span>{bold(numbered[2])}</span>
          </p>
        );
        return <p key={i}>{bold(line)}</p>;
      })}
    </div>
  );
}

function BotAvatar() {
  return (
    <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-gradient-to-br from-brand-500 to-brand-700 text-white shadow-sm">
      <Bot size={18} />
    </span>
  );
}

export default function AiChat() {
  const user = useAuth((s) => s.user!);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [thinking, setThinking] = useState(false);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  // Câu trả lời đang hiện dần: id tin và số ký tự đã hiện
  const [typing, setTyping] = useState<{ id: string; shown: number } | null>(null);
  const bottom = useRef<HTMLDivElement>(null);
  const picker = useRef<HTMLInputElement>(null);
  const { text: greeting, suggestions } = greetings[user.role];

  useEffect(() => {
    aiChatService
      .getChatHistory()
      .then((data) => setMessages([...asList<ChatMessage>(data)].sort((a, b) => a.createdAt.localeCompare(b.createdAt))))
      .catch((e) => toast(e.message, false))
      .finally(() => setLoading(false));
  }, []);

  // Hiện câu trả lời từng từ một như app mobile, câu dài thì chạy nhanh hơn để xong trong khoảng 3 giây
  useEffect(() => {
    if (!typing) return;
    const full = messages.find((m) => m.id === typing.id)?.content ?? "";
    if (typing.shown >= full.length) return setTyping(null);
    const step = Math.max(3, Math.ceil(full.length / 120));
    const timer = setTimeout(() => {
      let next = Math.min(full.length, typing.shown + step);
      const space = full.indexOf(" ", next);
      if (space !== -1 && space - next < 12) next = space + 1; // dừng ở cuối từ
      setTyping({ id: typing.id, shown: next });
    }, 28);
    return () => clearTimeout(timer);
  }, [typing, messages]);

  useEffect(() => {
    bottom.current?.scrollIntoView({ block: "end" });
  }, [messages.length, thinking, typing?.shown]);

  async function ask(question: string) {
    const text = question.trim();
    if (!text || thinking) return;
    setTyping(null);
    const now = () => new Date().toISOString();
    setMessages((m) => [...m, { id: crypto.randomUUID(), content: text, role: "USER", createdAt: now() }]);
    setInput("");
    setThinking(true);
    let answer: string;
    try {
      answer = (await aiChatService.chat({ userQuestion: text })).aiResponse || "Mình chưa có câu trả lời cho câu hỏi này.";
    } catch (e) {
      answer = `Xin lỗi, mình chưa trả lời được: ${(e as Error).message}`;
    }
    const id = crypto.randomUUID();
    setMessages((m) => [...m, { id, content: answer, role: "AI", createdAt: now() }]);
    setTyping(window.matchMedia("(prefers-reduced-motion: reduce)").matches ? null : { id, shown: 0 });
    setThinking(false);
  }

  async function upload(file?: File) {
    if (!file) return;
    setUploading(true);
    await run(() => aiChatService.uploadKnowledgeBase(file), "AI đã học tài liệu mới");
    setUploading(false);
  }

  function onKey(e: KeyboardEvent<HTMLTextAreaElement>) {
    // Enter gửi, Shift+Enter xuống dòng; bỏ qua khi đang gõ dấu tiếng Việt
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      ask(input);
    }
  }

  const empty = !loading && messages.length === 0;

  return (
    <div className="space-y-4">
      <Hero
        title="Trợ lý AI"
        subtitle="Hỏi đáp về dữ liệu và nội quy nhà trường"
        icon={Bot}
        actions={
          <>
            {user.role === "admin" && (
              <>
                <input ref={picker} type="file" hidden onChange={(e) => (upload(e.target.files?.[0]), (e.target.value = ""))} />
                <Button variant="soft" icon={Upload} busy={uploading} onClick={() => picker.current?.click()}>Tải tài liệu nội quy</Button>
              </>
            )}
            {messages.length > 0 && (
              <Button
                variant="soft"
                icon={Trash2}
                onClick={async () => {
                  if ((await confirm("Xoá lịch sử", "Xoá toàn bộ lịch sử trò chuyện với AI?")) && (await run(() => aiChatService.deleteChatHistory(), "Đã xoá lịch sử"))) setMessages([]);
                }}
              >
                Xoá lịch sử
              </Button>
            )}
          </>
        }
      />

      <div className="flex h-[calc(100vh-13rem)] min-h-[30rem] flex-col overflow-hidden rounded-3xl border border-slate-200/70 bg-white shadow-sm">
        <div className="flex-1 overflow-y-auto bg-gradient-to-b from-brand-50/50 to-white" aria-live="polite">
          <div className="mx-auto max-w-3xl space-y-6 px-4 py-6 sm:px-6">
            {loading && <Loading />}

            {empty ? (
              <div className="py-8 text-center">
                <span className="mx-auto grid h-16 w-16 place-items-center rounded-2xl bg-gradient-to-br from-brand-500 to-brand-700 text-white shadow-lg shadow-brand-600/25">
                  <Sparkles size={30} />
                </span>
                <h3 className="mt-5 text-2xl font-bold text-slate-900">Chào {user.fullName}, bạn cần hỏi gì?</h3>
                <p className="mx-auto mt-2 max-w-lg text-slate-500">{greeting}</p>
                <div className="mt-8 grid gap-3 sm:grid-cols-3">
                  {suggestions.map((s, i) => {
                    const Icon = suggestionIcons[i % suggestionIcons.length];
                    return (
                      <button key={s} onClick={() => ask(s)} className="group rounded-2xl border border-slate-200 bg-white p-4 text-left transition hover:-translate-y-0.5 hover:border-brand-200 hover:shadow-md">
                        <span className="grid h-9 w-9 place-items-center rounded-xl bg-brand-50 text-brand-600 group-hover:bg-brand-600 group-hover:text-white">
                          <Icon size={18} />
                        </span>
                        <span className="mt-3 block text-sm font-semibold text-slate-800">{s}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : (
              messages.map((m) => {
                const mine = m.role === "USER";
                const isTyping = typing?.id === m.id;
                return (
                  <div key={m.id} className={`flex gap-3 ${mine ? "flex-row-reverse" : ""}`}>
                    {mine ? <Avatar name={user.fullName} url={user.avatarUrl} size={36} /> : <BotAvatar />}
                    <div className={`flex min-w-0 flex-col ${mine ? "items-end" : "items-start"} max-w-[85%]`}>
                      <div
                        className={`rounded-2xl px-4 py-3 text-[15px] leading-relaxed break-words ${mine ? "rounded-tr-md bg-brand-600 whitespace-pre-line text-white" : "rounded-tl-md border border-slate-200/70 bg-white text-slate-700 shadow-sm"}`}
                        onClick={isTyping ? () => setTyping(null) : undefined}
                        title={isTyping ? "Bấm để hiện hết" : undefined}
                      >
                        {mine ? m.content : <Answer text={isTyping ? m.content.slice(0, typing.shown) : m.content} />}
                        {isTyping && <span className="ml-0.5 inline-block h-4 w-1.5 animate-pulse rounded-sm bg-brand-500 align-middle" aria-hidden />}
                      </div>
                      <span className="mt-1 px-1 text-[11px] text-slate-400">{mine ? "Bạn" : "Trợ lý AI"} · {clock(m.createdAt)}</span>
                    </div>
                  </div>
                );
              })
            )}

            {thinking && (
              <div className="flex gap-3">
                <BotAvatar />
                <div className="flex items-center gap-2 rounded-2xl rounded-tl-md border border-slate-200/70 bg-white px-4 py-3 text-sm text-slate-500 shadow-sm">
                  <span className="flex gap-1" aria-hidden>
                    {[0, 150, 300].map((d) => (
                      <span key={d} className="h-2 w-2 animate-bounce rounded-full bg-brand-500" style={{ animationDelay: `${d}ms` }} />
                    ))}
                  </span>
                  Đang tìm câu trả lời
                </div>
              </div>
            )}
            <div ref={bottom} />
          </div>
        </div>

        <div className="border-t border-slate-100 bg-white">
          <div className="mx-auto max-w-3xl px-4 py-3 sm:px-6">
            {!empty && (
              <div className="mb-2.5 flex flex-wrap gap-2">
                {suggestions.map((s) => (
                  <button key={s} onClick={() => ask(s)} disabled={thinking} className="rounded-full border border-brand-100 bg-brand-50 px-3 py-1.5 text-xs font-semibold text-brand-700 transition hover:bg-brand-100 disabled:opacity-50">
                    {s}
                  </button>
                ))}
              </div>
            )}
            <form onSubmit={(e) => (e.preventDefault(), ask(input))} className="flex items-end gap-2 rounded-2xl border border-slate-200 bg-white p-2 shadow-sm transition focus-within:border-brand-600 focus-within:ring-4 focus-within:ring-brand-100">
              <textarea
                rows={1}
                className="max-h-40 min-h-10 flex-1 resize-none bg-transparent px-2 py-2 text-[15px] outline-none [field-sizing:content]"
                placeholder="Hỏi trợ lý bất cứ điều gì về trường..."
                aria-label="Câu hỏi"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={onKey}
              />
              <button type="submit" disabled={!input.trim() || thinking} aria-label="Gửi câu hỏi" className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-brand-600 text-white transition hover:bg-brand-700 disabled:bg-slate-200 disabled:text-slate-400">
                <ArrowUp size={20} />
              </button>
            </form>
            <p className="mt-1.5 text-center text-[11px] text-slate-400">Enter để gửi · Shift + Enter để xuống dòng · AI có thể trả lời chưa chính xác</p>
          </div>
        </div>
      </div>
    </div>
  );
}
