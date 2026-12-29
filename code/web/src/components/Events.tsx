import { CalendarDays, Clock, Megaphone, Pencil, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { termOptions, yearOptions } from "../lib/options";
import { hm, inputDate } from "../lib/format";
import { asList } from "../lib/list";
import { eventService } from "../services/event.service";
import { useConfig } from "../store/config";
import { Badge, Button, confirm, FormModal, Hero, IconButton, Loader, run, SearchBox, Select, type Values } from "./kit";
import { Card, Empty } from "./ui";

export default function Events({ canEdit = false }: { canEdit?: boolean }) {
  const config = useConfig();
  const [year, setYear] = useState(String(config.schoolYear));
  const [term, setTerm] = useState(String(config.term));
  const [search, setSearch] = useState("");
  const [version, setVersion] = useState(0);
  const [form, setForm] = useState<{ id?: string; initial: Values }>();

  return (
    <div className="space-y-6">
      <Hero
        title="Sự kiện"
        subtitle="Hoạt động chung của nhà trường"
        icon={Megaphone}
       
        actions={canEdit && <Button icon={Plus} onClick={() => setForm({ initial: { schoolYear: year, term } })}>Thêm sự kiện</Button>}
      />
      <Card>
        <div className="flex flex-wrap gap-3">
          <SearchBox value={search} onChange={setSearch} placeholder="Tìm sự kiện..." />
          <Select className="max-w-52" value={year} onChange={setYear} options={yearOptions(config.schoolYear)} />
          <Select className="max-w-40" value={term} onChange={setTerm} options={termOptions} />
        </div>
      </Card>
      <Loader load={() => eventService.getEvents({ Title: search, SchoolYear: Number(year), Term: Number(term) })} deps={[year, term, search, version]}>
        {(data, reload) => {
          const events = asList(data);
          if (events.length === 0) return <Empty text="Chưa có sự kiện" />;
          return (
            <div className="grid gap-4 md:grid-cols-2">
              {events.map((e) => {
                const day = new Date(e.eventDate);
                const past = day < new Date(new Date().toDateString());
                return (
                  <article key={e.eventId} className={`flex gap-4 rounded-2xl border bg-gradient-to-br to-white p-4 shadow-sm transition hover:-translate-y-0.5 hover:shadow-lg ${past ? "border-indigo-100 from-indigo-50" : "border-rose-200 from-rose-50"}`}>
                    <div className={`flex w-20 shrink-0 flex-col items-center justify-center rounded-xl bg-gradient-to-br py-3 text-white shadow-md ${past ? "from-indigo-300 to-indigo-500" : "from-orange-400 to-rose-500"}`}>
                      <CalendarDays size={16} className="mb-1 opacity-80" />
                      <span className="text-2xl font-bold">{day.getDate()}</span>
                      <span className="text-[11px] font-semibold uppercase">Tháng {day.getMonth() + 1}</span>
                    </div>
                    <div className="min-w-0 flex-1">
                      <Badge tone={past ? "blue" : "green"}>{past ? "Đã kết thúc" : "Sắp diễn ra"}</Badge>
                      <h3 className="mt-1.5 font-semibold text-slate-900">{e.title}</h3>
                      <p className="line-clamp-2 text-sm text-slate-500">{e.body}</p>
                      <p className="mt-1 flex items-center gap-1.5 text-xs font-medium text-slate-500">
                        <Clock size={13} className={past ? "text-indigo-500" : "text-rose-500"} /> {hm(e.startTime)} – {hm(e.finishTime)}
                      </p>
                    </div>
                    {canEdit && (
                      <div className="flex flex-col">
                        <IconButton
                          icon={Pencil}
                          label="Sửa"
                          onClick={() => setForm({ id: e.eventId, initial: { title: e.title, body: e.body, eventDate: inputDate(e.eventDate), startTime: hm(e.startTime), finishTime: hm(e.finishTime), schoolYear: String(e.schoolYear), term: String(e.term) } })}
                        />
                        <IconButton
                          icon={Trash2}
                          danger
                          label="Xoá"
                          onClick={async () => {
                            if ((await confirm("Xoá sự kiện", `Xoá "${e.title}"?`)) && (await run(() => eventService.deleteEvent(e.eventId), "Đã xoá sự kiện"))) reload();
                          }}
                        />
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          );
        }}
      </Loader>
      {form && (
        <FormModal
          title={form.id ? "Sửa sự kiện" : "Thêm sự kiện"}
          initial={form.initial}
          fields={[
            { name: "title", label: "Tiêu đề" },
            { name: "body", label: "Nội dung", type: "textarea" },
            { name: "eventDate", label: "Ngày diễn ra", type: "date" },
            { name: "startTime", label: "Bắt đầu", type: "time", half: true },
            { name: "finishTime", label: "Kết thúc", type: "time", half: true },
            { name: "schoolYear", label: "Năm học", type: "select", options: yearOptions(config.schoolYear), half: true },
            { name: "term", label: "Học kỳ", type: "select", options: termOptions, half: true },
          ]}
          onClose={() => setForm(undefined)}
          onSubmit={async (v) => {
            const payload = { title: v.title, body: v.body, eventDate: v.eventDate, startTime: `${v.startTime}:00`, finishTime: `${v.finishTime}:00`, schoolYear: Number(v.schoolYear), term: Number(v.term) };
            if (form.id) await eventService.updateEvent(form.id, payload);
            else await eventService.createEvent(payload);
            setVersion((x) => x + 1);
          }}
        />
      )}
    </div>
  );
}
