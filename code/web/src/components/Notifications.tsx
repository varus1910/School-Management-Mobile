import { Bell, Send, Trash2 } from "lucide-react";
import { useState } from "react";
import { dateTime } from "../lib/format";
import { asList } from "../lib/list";
import { notificationService } from "../services/notification.service";
import { userService } from "../services/user.service";
import { useAuth } from "../store/auth";
import { Button, Hero, IconButton, Loader, type Option, Pager, PAGE_SIZE, run, attempt } from "./kit";
import SendNotification from "./SendNotification";
import { Card, Empty } from "./ui";

export default function Notifications() {
  const [page, setPage] = useState(1);
  const admin = useAuth((s) => s.user?.role === "admin");
  const [sending, setSending] = useState<Option[]>();
  const [version, setVersion] = useState(0);
  const compose = () =>
    attempt(async () => setSending(asList(await userService.getUsers({ PageSize: 1000 })).map((u) => ({ value: u.userId, label: u.fullName }))));
  return (
    <div className="space-y-6">
      <Hero title="Thông báo" subtitle="Tin mới từ nhà trường" icon={Bell} theme="rose" actions={admin && <Button icon={Send} onClick={compose}>Gửi thông báo</Button>} />
      <Loader load={() => notificationService.getAllNotifications({ pageNumber: page, pageSize: PAGE_SIZE })} deps={[page, version]}>
        {(data, reload) => (
          <Card>
            {asList(data).length === 0 && <Empty text="Bạn chưa có thông báo nào" />}
            <ul className="space-y-2">
              {asList(data).map((n) => (
                <li key={n.id} className={`flex items-start gap-3 rounded-2xl p-4 ${n.isRead ? "bg-slate-50" : "bg-brand-50"}`}>
                  <span className="rounded-xl bg-white p-2.5 text-brand-600 shadow-sm">
                    <Bell size={18} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold">{n.title}</p>
                    <p className="text-sm whitespace-pre-line text-slate-600">{n.content}</p>
                    <p className="mt-1 text-xs text-slate-400">{dateTime(n.createdAt)}</p>
                  </div>
                  <IconButton icon={Trash2} danger label="Xoá thông báo" onClick={async () => (await run(() => notificationService.deleteNotification(n.id), "Đã xoá")) && reload()} />
                </li>
              ))}
            </ul>
            <Pager page={page} total={data.totalCount} pageSize={PAGE_SIZE} onChange={setPage} />
          </Card>
        )}
      </Loader>
      {sending && <SendNotification people={sending} onClose={() => setSending(undefined)} onSent={() => setVersion((v) => v + 1)} />}
    </div>
  );
}
