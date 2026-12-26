import { Pencil, Plus, Trash2, UserPlus, Wallet } from "lucide-react";
import { useState } from "react";
import { Badge, Button, confirm, FormModal, Hero, IconButton, ListCard, PAGE_SIZE, run, Select, statusTone, Tabs, type Values } from "../../components/kit";
import { date, inputDate, money } from "../../lib/format";
import { asList } from "../../lib/list";
import { yearOptions } from "../../lib/options";
import { classYearService } from "../../services/classYear.service";
import { feeDetailService, feeService } from "../../services/fee.service";
import { studentService } from "../../services/student.service";
import { useConfig } from "../../store/config";
import type { FeeDetailResponse, FeeResponse } from "../../types/fee";

type Choice = { value: string; label: string }[];

export default function FeesPage() {
  const current = useConfig((s) => s.schoolYear);
  const [year, setYear] = useState(current);
  const [tab, setTab] = useState<"fees" | "details">("fees");
  const [version, setVersion] = useState(0);
  const [fee, setFee] = useState<{ row?: FeeResponse; classes: Choice }>();
  const [single, setSingle] = useState<Choice>();
  const [discount, setDiscount] = useState<FeeDetailResponse>();
  const [feeId, setFeeId] = useState<string>();
  const refresh = () => setVersion((v) => v + 1);

  const openFee = (row?: FeeResponse) =>
    run(async () => {
      const classes = await classYearService.getClassYears({ schoolYear: String(year), pageSize: 100 });
      setFee({ row, classes: classes.map((c) => ({ value: c.classYearId, label: c.className })) });
    }, "Nhập thông tin khoản thu");

  const openSingle = () =>
    run(async () => {
      const students = asList(await studentService.getStudents({ PageSize: 500 }));
      setSingle(students.map((s) => ({ value: s.studentId, label: `${s.fullName} (${s.className ?? "chưa có lớp"})` })));
    }, "Chọn học sinh cần thu");

  return (
    <div className="space-y-6">
      <Hero
        title="Học phí"
        subtitle="Tạo khoản thu cho lớp, theo dõi và miễn giảm cho từng học sinh"
        icon={Wallet}
        theme="orange"
        actions={
          <>
            <Button icon={Plus} onClick={() => openFee()}>Khoản thu theo lớp</Button>
            <Button icon={UserPlus} onClick={openSingle}>Thu riêng một học sinh</Button>
          </>
        }
      />
      <div className="flex flex-wrap items-center gap-3">
        <Tabs
          value={tab}
          onChange={(t) => (setTab(t), setFeeId(undefined))}
          tabs={[
            { value: "fees", label: "Khoản thu" },
            { value: "details", label: "Học sinh đóng phí" },
          ]}
        />
        <Select className="!w-56" value={year} onChange={(v) => (setYear(Number(v)), setFeeId(undefined))} options={yearOptions(current)} />
        {feeId && <Button variant="ghost" onClick={() => setFeeId(undefined)}>Bỏ lọc theo khoản thu</Button>}
      </div>

      {tab === "fees" ? (
        <ListCard<FeeResponse>
          key="fees"
          deps={[year, version]}
          load={({ page }) => feeService.getFees({ schoolYear: year, pageNumber: page, pageSize: PAGE_SIZE })}
          rowKey={(f) => f.id}
          onRowClick={(f) => (setFeeId(f.id), setTab("details"))}
          empty="Chưa có khoản thu trong năm học này"
          columns={[
            { label: "Khoản thu", render: (f) => <b>{f.title}</b> },
            { label: "Lớp", render: (f) => f.className },
            { label: "Số tiền", render: (f) => <span className="font-semibold text-brand-700">{money(f.amount)}</span> },
            { label: "Hạn đóng", render: (f) => date(f.dueDate) },
          ]}
          actions={(row) => (
            <>
              <IconButton icon={Pencil} label="Sửa" onClick={() => openFee(row)} />
              <IconButton
                icon={Trash2}
                danger
                label="Xoá"
                onClick={async () => {
                  if ((await confirm("Xoá khoản thu", `Xoá "${row.title}" của lớp ${row.className}?`)) && (await run(() => feeService.deleteFee(row.id), "Đã xoá"))) refresh();
                }}
              />
            </>
          )}
        />
      ) : (
        <ListCard<FeeDetailResponse>
          key="details"
          deps={[year, version, feeId]}
          search="Tìm theo tên học sinh..."
          load={({ page, search }) => feeService.getAllFeeDetails({ schoolYear: year, feeId, studentName: search || undefined, pageNumber: page, pageSize: PAGE_SIZE })}
          rowKey={(d) => d.id}
          columns={[
            { label: "Học sinh", render: (d) => <b>{d.studentName}</b> },
            { label: "Nội dung", render: (d) => d.reason },
            { label: "Phải đóng", render: (d) => money(d.amountDue) },
            { label: "Đã đóng", render: (d) => money(d.amountPaid) },
            { label: "Trạng thái", render: (d) => <Badge tone={statusTone(d.status)}>{d.status}</Badge> },
          ]}
          actions={(row) => (row.status === "Đã đóng" ? null : <IconButton icon={Pencil} label="Miễn giảm" onClick={() => setDiscount(row)} />)}
        />
      )}

      {fee && (
        <FormModal
          title={fee.row ? "Sửa khoản thu" : "Tạo khoản thu cho lớp"}
          initial={fee.row ? { title: fee.row.title, amount: fee.row.amount, dueDate: inputDate(fee.row.dueDate), classYearId: fee.row.classYearId } : {}}
          fields={[
            { name: "title", label: "Tên khoản thu" },
            { name: "classYearId", label: "Lớp", type: "select", options: fee.classes },
            { name: "amount", label: "Số tiền (đồng)", type: "number", half: true },
            { name: "dueDate", label: "Hạn đóng", type: "date", half: true },
          ]}
          onClose={() => setFee(undefined)}
          onSubmit={async (v: Values) => {
            const payload = { title: v.title, classYearId: v.classYearId, amount: Number(v.amount), dueDate: v.dueDate, schoolYear: year };
            if (fee.row) await feeService.updateFee(fee.row.id, payload);
            else await feeService.createFee(payload);
            refresh();
          }}
        />
      )}
      {single && (
        <FormModal
          title="Thu riêng một học sinh"
          fields={[
            { name: "studentId", label: "Học sinh", type: "select", options: single },
            { name: "reason", label: "Nội dung thu" },
            { name: "amountDue", label: "Số tiền (đồng)", type: "number" },
          ]}
          onClose={() => setSingle(undefined)}
          onSubmit={async (v) => {
            await feeDetailService.createFeeDetail({ studentId: v.studentId, reason: v.reason, amountDue: Number(v.amountDue), schoolYear: year });
            refresh();
          }}
        />
      )}
      {discount && (
        <FormModal
          title={`Miễn giảm – ${discount.studentName}`}
          initial={{ amountDue: discount.amountDue }}
          fields={[{ name: "amountDue", label: "Số tiền phải đóng mới (đồng)", type: "number" }]}
          onClose={() => setDiscount(undefined)}
          onSubmit={async (v) => {
            await feeDetailService.updateFeeDetail(discount.id, { amountDue: Number(v.amountDue) });
            refresh();
          }}
        />
      )}
    </div>
  );
}
