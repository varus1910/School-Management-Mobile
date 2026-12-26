import { Bot, Send, Trash2, Upload } from "lucide-react";
import { type FormEvent, useEffect, useRef, useState } from "react";
import { asList } from "../lib/list";
import { aiChatService } from "../services/aiChat.service";
import { type Role, useAuth } from "../store/auth";
import type { ChatMessage } from "../types/aiChat";
import { Button, confirm, Hero, inputClass, run, toast } from "./kit";
import { Loading } from "./ui";

const greetings: Record<Role, { text: string; suggestions: string[] }> = {
  admin: { text: "Xin chào Admin! Mình có thể hỗ trợ tra cứu thống kê và quản lý trường học. Bạn cũng có thể tải tài liệu nội quy lên để mình học thêm.", suggestions: ["Thống kê học sinh?", "Danh sách giáo viên?", "Nội quy nhà trường?"] },
  teacher: { text: "Xin chào thầy/cô! Mình có thể tra cứu lịch dạy, danh sách học sinh, lịch thi và sự kiện.", suggestions: ["Lịch dạy tuần này?", "Danh sách học sinh lớp tôi?", "Lịch thi học kì này?"] },
  student: { text: "Xin chào! Mình có thể giúp bạn tra cứu điểm, lịch học, lịch thi, học phí và nội quy.", suggestions: ["Điểm học kì của tôi?", "Lịch thi sắp tới?", "Học phí học kì này?"] },
  parent: { text: "Xin chào quý phụ huynh! Mình có thể tra cứu điểm, điểm danh, lịch học và học phí của con.", suggestions: ["Học phí của con năm nay?", "Điểm học kì của con?", "Con đi học tháng này thế nào?"] },
};

/** Hiển thị **in đậm** và gạch đầu dòng trong câu trả lời của AI */
function Answer({ text }: { text: string }) {
  return (
    <div className="space-y-1">
      {text.split("\n").map((line, i) => {
        const bullet = /^\s*[*-]\s+/.test(line);
        const parts = line.replace(/^\s*[*-]\s+/, "").split(/\*\*(.+?)\*\*/g);
        return (
          <p key={i} className={bullet ? "flex gap-2 pl-1" : ""}>
            {bullet && <span aria-hidden>•</span>}
            <span>{parts.map((part, j) => (j % 2 ? <b key={j}>{part}</b> : part))}</span>
          </p>
        );
      })}
    </div>
  );
}

export default function AiChat() {
  const role = useAuth((s) => s.user!.role);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [thinking, setThinking] = useState(false);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const bottom = useRef<HTMLDivElement>(null);
  const picker = useRef<HTMLInputElement>(null);
  const { text: greeting, suggestions } = greetings[role];

  useEffect(() => {
    aiChatService
      .getChatHistory()
      .then((data) => setMessages([...asList<ChatMessage>(data)].sort((a, b) => a.createdAt.localeCompare(b.createdAt))))
      .catch((e) => toast(e.message, false))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    bottom.current?.scrollIntoView({ block: "nearest" });
  }, [messages.length, thinking]);

  async function ask(question: string) {
    if (!question.trim() || thinking) return;
    const now = () => new Date().toISOString();
    setMessages((m) => [...m, { id: crypto.randomUUID(), content: question.trim(), role: "USER", createdAt: now() }]);
    setInput("");
    setThinking(true);
    let answer: string;
    try {
      answer = (await aiChatService.chat({ userQuestion: question.trim() })).aiResponse;
    } catch (e) {
      answer = `Xin lỗi, mình chưa trả lời được: ${(e as Error).message}`;
    }
    setMessages((m) => [...m, { id: crypto.randomUUID(), content: answer, role: "AI", createdAt: now() }]);
    setThinking(false);
  }

  async function upload(file?: File) {
    if (!file) return;
    setUploading(true);
    await run(() => aiChatService.uploadKnowledgeBase(file), "AI đã học tài liệu mới");
    setUploading(false);
  }

  const submit = (e: FormEvent) => (e.preventDefault(), ask(input));

  return (
    <div className="space-y-4">
      <Hero
        title="Trợ lý AI"
        subtitle="Hỏi đáp về dữ liệu và nội quy nhà trường"
        icon={Bot}
        theme="violet"
        actions={
          <>
            {role === "admin" && (
              <>
                <input ref={picker} type="file" hidden onChange={(e) => (upload(e.target.files?.[0]), (e.target.value = ""))} />
                <Button icon={Upload} busy={uploading} onClick={() => picker.current?.click()}>Tải tài liệu nội quy</Button>
              </>
            )}
            {messages.length > 0 && (
              <Button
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
      <div className="flex h-[calc(100vh-19rem)] min-h-80 flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
        <div className="flex-1 space-y-3 overflow-y-auto bg-slate-50 p-4" aria-live="polite">
          <p className="max-w-[80%] rounded-2xl rounded-bl-md bg-white px-4 py-3 text-sm shadow-sm">{greeting}</p>
          {loading && <Loading />}
          {messages.map((m) => (
            <div key={m.id} className={`flex ${m.role === "USER" ? "justify-end" : ""}`}>
              <div className={`max-w-[80%] rounded-2xl px-4 py-3 text-sm break-words ${m.role === "USER" ? "rounded-br-md bg-brand-600 whitespace-pre-line text-white" : "rounded-bl-md bg-white shadow-sm"}`}>
                {m.role === "USER" ? m.content : <Answer text={m.content} />}
              </div>
            </div>
          ))}
          {thinking && <p className="w-fit animate-pulse rounded-2xl bg-white px-4 py-3 text-sm text-slate-500 shadow-sm">AI đang suy nghĩ...</p>}
          <div ref={bottom} />
        </div>
        <div className="flex flex-wrap gap-2 border-t border-slate-100 px-3 pt-3">
          {suggestions.map((s) => (
            <button key={s} onClick={() => ask(s)} disabled={thinking} className="rounded-full bg-violet-50 px-3 py-1.5 text-xs font-semibold text-violet-700 hover:bg-violet-100 disabled:opacity-50">
              {s}
            </button>
          ))}
        </div>
        <form onSubmit={submit} className="flex gap-2 p-3">
          <input className={inputClass} placeholder="Nhập câu hỏi..." aria-label="Câu hỏi" value={input} onChange={(e) => setInput(e.target.value)} />
          <Button type="submit" busy={thinking} icon={Send} aria-label="Gửi" />
        </form>
      </div>
    </div>
  );
}
