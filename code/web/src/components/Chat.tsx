import { useLocation } from "react-router-dom";
import { ArrowLeft, Check, CheckCheck, Clock3, Info, LogOut, MessagesSquare, Pencil, Send, SquarePen, Undo2, UserPlus, Users } from "lucide-react";
import { type FormEvent, useEffect, useRef, useState } from "react";
import { type LiveConversation, useLiveConversations } from "../lib/firebase";
import { asList } from "../lib/list";
import { useLoad } from "../lib/useLoad";
import { conversationService } from "../services/conversation.service";
import { userService } from "../services/user.service";
import { useAuth } from "../store/auth";
import type { ConversationResponse, MemberInfo, MessageResponse } from "../types/conversation";
import FileUpload, { useUploadField } from "./FileUpload";
import { Button, confirm, FormModal, IconButton, inputClass, Loader, Modal, run, SearchBox, Tabs, toast, attempt } from "./kit";
import { Avatar, Empty, ErrorBox, Loading } from "./ui";

const roleLabel: Record<string, string> = { Admin: "Quản trị", Teacher: "Giáo viên", Student: "Học sinh", Parent: "Phụ huynh" };
const time = (iso: string) => new Date(iso).toLocaleString("vi-VN", { hour: "2-digit", minute: "2-digit", day: "2-digit", month: "2-digit" });
const clock = (iso: string) => new Date(iso).toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" });

function dayLabel(iso: string) {
  const day = new Date(iso).toDateString();
  const yesterday = new Date(Date.now() - 86400000).toDateString();
  if (day === new Date().toDateString()) return "Hôm nay";
  if (day === yesterday) return "Hôm qua";
  return new Date(iso).toLocaleDateString("vi-VN", { day: "2-digit", month: "2-digit", year: "numeric" });
}

const statusIcons = { "Đang gửi": Clock3, "Đã gửi": Check, "Đã xem": CheckCheck };
type Status = keyof typeof statusIcons;

/** Cuộc trò chuyện đang mở; chưa có id nghĩa là chat mới với `receiverId` */
interface Open {
  id?: string;
  receiverId?: string;
  name: string;
  avatarUrl?: string | null;
  isGroup: boolean;
}

/** Tìm người dùng; `multiple` để chọn nhiều người vào nhóm */
function PeoplePicker({ selected, onPick, exclude = [], fill }: { selected: string[]; onPick: (id: string, name: string, avatarUrl?: string | null) => void; exclude?: string[]; fill?: boolean }) {
  const me = useAuth((s) => s.user?.id);
  const [search, setSearch] = useState("");
  return (
    <div className="space-y-3">
      <div className={fill ? "sticky top-0 z-10 bg-white pb-1" : ""}>
        <SearchBox value={search} onChange={setSearch} placeholder="Tìm theo họ tên..." />
      </div>
      <Loader load={() => userService.getUsers({ FullName: search || undefined, PageNumber: 1, PageSize: 50 })} deps={[search]}>
        {(data) => (
          <div className={fill ? "" : "max-h-72 overflow-y-auto"}>
            {asList(data)
              .filter((u) => u.userId !== me && !exclude.includes(u.userId))
              .map((u) => (
                <button type="button" key={u.userId} onClick={() => onPick(u.userId, u.fullName, u.avatarUrl)} aria-pressed={selected.includes(u.userId)} className={`flex w-full items-center gap-3 rounded-xl px-3 py-2 text-left ${selected.includes(u.userId) ? "bg-brand-50 ring-1 ring-brand-600" : "hover:bg-slate-50"}`}>
                  <Avatar name={u.fullName} url={u.avatarUrl} size={36} />
                  <span className="flex-1 text-sm font-medium">{u.fullName}</span>
                  <span className="text-xs text-slate-400">{roleLabel[u.role] ?? u.role}</span>
                </button>
              ))}
          </div>
        )}
      </Loader>
    </div>
  );
}

function NewGroup({ onClose, onCreated }: { onClose: () => void; onCreated: (open: Open) => void }) {
  const upload = useUploadField("avatar");
  const [name, setName] = useState("");
  const [members, setMembers] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  async function create(e: FormEvent) {
    e.preventDefault();
    if (members.length < 2) return toast("Nhóm cần ít nhất 2 thành viên", false);
    setBusy(true);
    const done = await run(async () => {
      upload.assertReady();
      const res = await conversationService.createGroup({ groupName: name.trim(), memberIds: members, uploadedPublicId: upload.publicId });
      upload.consume();
      onCreated({ id: res.data, name: name.trim(), isGroup: true });
    }, "Đã tạo nhóm");
    if (!done) setBusy(false);
  }
  return (
    <Modal title="Tạo nhóm chat" onClose={onClose}>
      <form onSubmit={create} className="space-y-4">
        <input required className={inputClass} placeholder="Tên nhóm" aria-label="Tên nhóm" value={name} onChange={(e) => setName(e.target.value)} />
        <FileUpload upload={upload} label="Ảnh nhóm (không bắt buộc)" accept="image/*" />
        <p className="text-sm text-slate-500">Đã chọn {members.length} người</p>
        <PeoplePicker selected={members} onPick={(id) => setMembers((m) => (m.includes(id) ? m.filter((x) => x !== id) : [...m, id]))} />
        <div className="flex justify-end">
          <Button type="submit" busy={busy}>Tạo nhóm</Button>
        </div>
      </form>
    </Modal>
  );
}

function GroupInfo({ open, members, onClose, onChanged, onLeft }: { open: Open; members: MemberInfo[]; onClose: () => void; onChanged: (patch: Partial<Open>) => void; onLeft: () => void }) {
  const upload = useUploadField("avatar");
  const [adding, setAdding] = useState<string[]>();
  const [editing, setEditing] = useState(false);
  return (
    <Modal title={open.name} onClose={onClose}>
      <div className="max-h-64 space-y-1 overflow-y-auto">
        {members.map((m) => (
          <div key={m.userId} className="flex items-center gap-3 py-1.5">
            <Avatar name={m.fullName} url={m.avatarUrl} size={36} />
            <span className="text-sm font-medium">{m.fullName}</span>
          </div>
        ))}
      </div>
      <div className="mt-4 flex flex-wrap gap-2">
        <Button variant="soft" icon={UserPlus} onClick={() => setAdding([])}>Thêm người</Button>
        <Button variant="soft" icon={Pencil} onClick={() => setEditing(true)}>Sửa nhóm</Button>
        <Button
          variant="danger"
          icon={LogOut}
          onClick={async () => {
            if ((await confirm("Rời nhóm", `Rời khỏi nhóm "${open.name}"?`)) && (await run(() => conversationService.leaveGroup(open.id!), "Đã rời nhóm"))) onLeft();
          }}
        >
          Rời nhóm
        </Button>
      </div>
      {adding && (
        <Modal title="Thêm thành viên" top onClose={() => setAdding(undefined)}>
          <PeoplePicker selected={adding} exclude={members.map((m) => m.userId)} onPick={(id) => setAdding((a) => (a!.includes(id) ? a!.filter((x) => x !== id) : [...a!, id]))} />
          <div className="mt-4 flex justify-end">
            <Button
              disabled={adding.length === 0}
              onClick={async () => {
                if (await run(() => conversationService.addMembersToGroup({ conversationId: open.id!, memberIds: adding }), "Đã thêm thành viên")) onClose();
              }}
            >
              Thêm
            </Button>
          </div>
        </Modal>
      )}
      {editing && (
        <FormModal
          title="Sửa nhóm"
          initial={{ name: open.name }}
          fields={[{ name: "name", label: "Tên nhóm" }]}
          extra={<FileUpload upload={upload} label="Ảnh nhóm mới" accept="image/*" />}
          onClose={() => setEditing(false)}
          onSubmit={async (v) => {
            upload.assertReady();
            const form = new FormData();
            form.append("ConversationName", v.name.trim());
            if (upload.publicId) form.append("UploadedPublicId", upload.publicId);
            const res = await conversationService.updateGroup(open.id!, form);
            upload.consume();
            onChanged({ name: v.name.trim(), avatarUrl: res.data?.avatarUrl ?? open.avatarUrl });
          }}
        />
      )}
    </Modal>
  );
}

function Room({ open, live, onBack, onOpened, onChanged, onLeft }: {
  open: Open;
  live?: LiveConversation;
  onBack: () => void;
  onOpened: (id: string) => void;
  onChanged: (patch: Partial<Open>) => void;
  onLeft: () => void;
}) {
  const me = useAuth((s) => s.user!);
  const [messages, setMessages] = useState<MessageResponse[]>([]);
  const [members, setMembers] = useState<MemberInfo[]>([]);
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const [loading, setLoading] = useState(!!open.id);
  const [error, setError] = useState("");
  const [info, setInfo] = useState(false);
  const bottom = useRef<HTMLDivElement>(null);

  async function refresh(id: string) {
    try {
      const res = await conversationService.getMessages(id, { pageNumber: 1, pageSize: 100 });
      // API trả tin mới nhất trước
      setMessages([...res.data.messageResponse.items].reverse());
      setMembers(res.data.memberInfos);
      setError("");
    } catch (e) {
      setError((e as Error).message);
    }
    setLoading(false);
  }

  useEffect(() => {
    if (open.id) refresh(open.id);
  }, [open.id]);

  // Có tin mới hoặc tin bị thu hồi thì tải lại
  useEffect(() => {
    const last = live?.lastMessage;
    if (open.id && last && !messages.some((m) => m.id === last.id && m.isDeleted === last.isDeleted)) refresh(open.id);
  }, [live?.lastMessage?.id, live?.recalledId]);

  useEffect(() => {
    bottom.current?.scrollIntoView({ block: "nearest" });
  }, [messages.length]);

  // Trạng thái tin cuối của tôi, cách tính giống app mobile
  const last = messages.at(-1);
  const [, rerender] = useState(0);
  const lastAge = last ? Date.now() - new Date(last.createdAt).getTime() : Infinity;
  useEffect(() => {
    // Firebase cập nhật số chưa đọc chậm vài giây, đợi rồi mới tính "Đã xem"
    if (lastAge > 3000) return;
    const timer = setTimeout(() => rerender((n) => n + 1), 3100 - lastAge);
    return () => clearTimeout(timer);
  }, [last?.id]);

  function statusOf(m: MessageResponse): Status {
    if (m.status === "Đang gửi" || m.status === "Đã xem") return m.status;
    const other = live?.members.find((id) => id !== me.id);
    if (!open.isGroup && other && live?.unreadCounts[other] === 0 && lastAge > 3000) return "Đã xem";
    return "Đã gửi";
  }

  async function send(e: FormEvent) {
    e.preventDefault();
    const content = text.trim();
    if (!content || sending) return;
    setSending(true);
    setText("");
    // Hiện tin ngay với trạng thái "Đang gửi", lỗi thì gỡ ra và trả lại nội dung
    const tempId = `temp-${Date.now()}`;
    const temp: MessageResponse = { id: tempId, senderId: me.id, senderName: me.fullName, conversationId: open.id ?? "", type: "Text", content, status: "Đang gửi", createdAt: new Date().toISOString() };
    setMessages((list) => [...list, temp]);
    try {
      const res = await conversationService.sendMessage(open.id ? { conversationId: open.id, content } : { receiverId: open.receiverId, content });
      setMessages((list) => list.map((m) => (m.id === tempId ? { ...m, status: "Đã gửi" } : m)));
      const id = open.id ?? res.data;
      if (!open.id) onOpened(id);
      await refresh(id);
    } catch (err) {
      setMessages((list) => list.filter((m) => m.id !== tempId));
      setText(content);
      toast((err as Error).message, false);
    }
    setSending(false);
  }

  return (
    <div className="flex h-full min-w-0 flex-col">
      <header className="flex items-center gap-3 border-b border-slate-100 p-3">
        <button onClick={onBack} className="p-1 md:hidden" aria-label="Quay lại">
          <ArrowLeft size={20} />
        </button>
        <Avatar name={open.name} url={open.avatarUrl} size={40} />
        <b className="min-w-0 flex-1 truncate">{open.name}</b>
        {open.isGroup && <IconButton icon={Info} label="Thông tin nhóm" onClick={() => setInfo(true)} />}
      </header>
      <div className="flex-1 overflow-y-auto bg-slate-50 px-4 py-3">
        {loading && <Loading />}
        {error && <ErrorBox message={error} onRetry={() => refresh(open.id!)} />}
        {!loading && !error && messages.length === 0 && <Empty text="Hãy gửi lời chào đầu tiên" />}
        {messages.map((m, i) => {
          const mine = m.senderId === me.id;
          const prev = messages[i - 1];
          const next = messages[i + 1];
          const newDay = !prev || new Date(prev.createdAt).toDateString() !== new Date(m.createdAt).toDateString();
          const isSystem = m.type?.toLowerCase() === "system";
          // Tin liên tiếp của cùng một người thì gộp lại, chỉ tin cuối nhóm có ảnh đại diện
          const firstOfRun = newDay || !prev || prev.senderId !== m.senderId || prev.type?.toLowerCase() === "system";
          const lastOfRun = !next || next.senderId !== m.senderId || new Date(next.createdAt).toDateString() !== new Date(m.createdAt).toDateString();
          const status = mine && m === last && !m.isDeleted ? statusOf(m) : undefined;
          const StatusIcon = status && statusIcons[status];
          return (
            <div key={m.id}>
              {newDay && (
                <p className="my-4 text-center">
                  <span className="rounded-full bg-slate-200/70 px-3 py-1 text-[11px] font-semibold tracking-wide text-slate-500 uppercase">{dayLabel(m.createdAt)}</span>
                </p>
              )}
              {isSystem ? (
                <p className="my-3 text-center text-xs text-slate-500">{m.content}</p>
              ) : (
                <div className={`group flex items-end gap-2 ${mine ? "justify-end" : ""} ${firstOfRun ? "mt-3" : "mt-0.5"}`}>
                  {!mine && (
                    <span className="w-7 shrink-0">{lastOfRun && <Avatar name={m.senderName} url={members.find((x) => x.userId === m.senderId)?.avatarUrl} size={28} />}</span>
                  )}
                  {mine && !m.isDeleted && !m.id.startsWith("temp-") && (
                    <span className="opacity-0 group-hover:opacity-100 focus-within:opacity-100">
                      <IconButton
                        icon={Undo2}
                        label="Thu hồi"
                        onClick={async () => {
                          if ((await confirm("Thu hồi tin nhắn", "Thu hồi tin nhắn này?")) && (await run(() => conversationService.deleteMessage(m.id), "Đã thu hồi"))) refresh(open.id!);
                        }}
                      />
                    </span>
                  )}
                  <div className={`flex max-w-[70%] flex-col ${mine ? "items-end" : "items-start"}`}>
                    {!mine && open.isGroup && firstOfRun && <p className="mb-0.5 ml-1 text-xs text-slate-500">{m.senderName}</p>}
                    <p
                      className={`rounded-2xl px-3.5 py-2 text-sm break-words whitespace-pre-line ${
                        m.isDeleted ? "bg-slate-200 text-slate-500 italic" : mine ? "bg-brand-600 text-white" : "border border-slate-200/70 bg-white"
                      } ${status === "Đang gửi" ? "opacity-70" : ""}`}
                      title={time(m.createdAt)}
                    >
                      {m.isDeleted ? "Tin nhắn đã được thu hồi" : m.content}
                    </p>
                    {(lastOfRun || status) && (
                      <p className="mt-1 flex items-center gap-1 px-1 text-[11px] text-slate-400">
                        {clock(m.createdAt)}
                        {StatusIcon && (
                          <span className={`flex items-center gap-0.5 ${status === "Đã xem" ? "text-brand-600" : ""}`}>
                            · <StatusIcon size={13} aria-hidden /> {status}
                          </span>
                        )}
                      </p>
                    )}
                  </div>
                </div>
              )}
            </div>
          );
        })}
        <div ref={bottom} />
      </div>
      <form onSubmit={send} className="flex gap-2 border-t border-slate-100 p-3">
        <input className={inputClass} placeholder="Nhập tin nhắn..." aria-label="Tin nhắn" value={text} onChange={(e) => setText(e.target.value)} />
        <Button type="submit" busy={sending} icon={Send} aria-label="Gửi" />
      </form>
      {info && (
        <GroupInfo
          open={open}
          members={members}
          onClose={() => (setInfo(false), refresh(open.id!))}
          onChanged={onChanged}
          onLeft={() => (setInfo(false), onLeft())}
        />
      )}
    </div>
  );
}

export default function Chat() {
  const { live, failed } = useLiveConversations();
  const [open, setOpen] = useState<Open>();
  const [tab, setTab] = useState<"chats" | "people">("chats");
  const [search, setSearch] = useState("");
  const [group, setGroup] = useState(false);
  const list = useLoad(() => conversationService.getMyConversations({ displayName: search || undefined, pageNumber: 1, pageSize: 50 }), [search]);

  // Firestore báo có thay đổi thì tải lại danh sách; không có Firebase thì hỏi lại định kỳ
  const signature = live.map((c) => `${c.id}:${c.lastMessageAt}`).join();
  useEffect(() => {
    if (signature) list.reload();
  }, [signature]);
  useEffect(() => {
    if (!failed) return;
    const timer = setInterval(list.reload, 10000);
    return () => clearInterval(timer);
  }, [failed]);

  const conversations = [...asList<ConversationResponse>(list.data)].sort((a, b) => b.lastUpdatedAt.localeCompare(a.lastUpdatedAt));

  async function startWith(userId: string, name: string, avatarUrl?: string | null) {
    await attempt(async () => {
      const res = await conversationService.checkConversation(userId);
      setOpen({ id: res.data.conversationId ?? undefined, receiverId: userId, name, avatarUrl, isGroup: false });
    });
    setTab("chats");
  }

  // Được mở từ nút "Nhắn tin" ở trang khác: vào thẳng cuộc trò chuyện với người đó
  const target = useLocation().state as { userId: string; name: string; avatarUrl?: string | null } | null;
  useEffect(() => {
    if (target?.userId) startWith(target.userId, target.name, target.avatarUrl);
  }, [target?.userId]);

  return (
    <div className="flex h-[calc(100vh-8rem)] min-h-96 overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
      <aside className={`w-full flex-col border-r border-slate-100 md:flex md:w-80 ${open ? "hidden" : "flex"}`}>
        <div className="space-y-3 p-3">
          <div className="flex items-center justify-between">
            <Tabs value={tab} onChange={setTab} tabs={[{ value: "chats", label: "Tin nhắn" }, { value: "people", label: "Danh bạ" }]} />
            <IconButton icon={SquarePen} label="Tạo nhóm" onClick={() => setGroup(true)} />
          </div>
          {tab === "chats" && <SearchBox value={search} onChange={setSearch} placeholder="Tìm cuộc trò chuyện..." />}
          {failed && <p className="rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-700">Chưa kết nối được realtime, tin nhắn cập nhật sau vài giây.</p>}
        </div>
        <div className="flex-1 overflow-y-auto px-2 pb-2">
          {tab === "people" ? (
            <PeoplePicker fill selected={[]} onPick={startWith} />
          ) : list.error ? (
            <ErrorBox message={list.error} onRetry={list.reload} />
          ) : !list.data ? (
            <Loading />
          ) : conversations.length === 0 ? (
            <Empty text="Chưa có cuộc trò chuyện" />
          ) : (
            conversations.map((c) => {
              const unread = open?.id === c.conversationId ? 0 : (live.find((l) => l.id === c.conversationId)?.unread ?? c.unReadCount);
              return (
                <button key={c.conversationId} onClick={() => setOpen({ id: c.conversationId, name: c.displayName, avatarUrl: c.avatarUrl, isGroup: c.isGroup })} className={`flex w-full items-center gap-3 rounded-2xl p-2.5 text-left ${open?.id === c.conversationId ? "bg-brand-50" : "hover:bg-slate-50"}`}>
                  <Avatar name={c.displayName} url={c.avatarUrl} size={44} />
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-1.5">
                      {c.isGroup && <Users size={13} className="shrink-0 text-slate-400" />}
                      <b className="truncate text-sm">{c.displayName}</b>
                    </span>
                    <span className={`block truncate text-xs ${unread ? "font-semibold text-slate-800" : "text-slate-500"}`}>{c.lastMessage}</span>
                  </span>
                  {unread > 0 && <span className="rounded-full bg-rose-500 px-2 py-0.5 text-xs font-bold text-white">{unread}</span>}
                </button>
              );
            })
          )}
        </div>
      </aside>
      <section className={`min-w-0 flex-1 ${open ? "" : "hidden md:block"}`}>
        {open ? (
          <Room
            key={open.id ?? open.receiverId}
            open={open}
            live={live.find((l) => l.id === open.id)}
            onBack={() => setOpen(undefined)}
            onOpened={(id) => (setOpen({ ...open, id }), list.reload())}
            onChanged={(patch) => (setOpen({ ...open, ...patch }), list.reload())}
            onLeft={() => (setOpen(undefined), list.reload())}
          />
        ) : (
          <div className="grid h-full place-items-center text-slate-400">
            <div className="text-center">
              <MessagesSquare size={56} className="mx-auto mb-3 opacity-40" />
              Chọn một cuộc trò chuyện để bắt đầu
            </div>
          </div>
        )}
      </section>
      {group && <NewGroup onClose={() => setGroup(false)} onCreated={(o) => (setGroup(false), setOpen(o), list.reload())} />}
    </div>
  );
}
