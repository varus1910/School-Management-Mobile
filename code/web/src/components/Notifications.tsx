import { Bell, Trash2 } from "lucide-react";
import { useState } from "react";
import { dateTime } from "../lib/format";
import { asList } from "../lib/list";
import { notificationService } from "../services/notification.service";
import { Hero, IconButton, Loader, Pager, PAGE_SIZE, run } from "./kit";
import { Card, Empty } from "./ui";

export default function Notifications() {
  const [page, setPage] = useState(1);
  return (
    <div className="space-y-6">
      <Hero title="Thông báo" subtitle="Tin mới từ nhà trường" icon={Bell} theme="rose" />
      <Loader load={() => notificationService.getAllNotifications({ pageNumber: page, pageSize: PAGE_SIZE })} deps={[page]}>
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
    </div>
  );
}
