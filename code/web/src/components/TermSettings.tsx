import { useState } from "react";
import { get } from "../lib/api";
import { termOptions } from "../lib/options";
import { type SchoolYearInfo, schoolYearInfoService } from "../services/schoolYearInfo.service";
import { useConfig } from "../store/config";
import { FormModal, attempt } from "./kit";

/** Nhãn năm học trên thanh tiêu đề; admin bấm vào để đổi năm học / học kỳ hiện tại */
export default function TermSettings({ canEdit }: { canEdit: boolean }) {
  const { schoolYear, term, load } = useConfig();
  const [info, setInfo] = useState<{ current: SchoolYearInfo | null }>();
  const label = `Năm học ${schoolYear} – ${schoolYear + 1} · HK${term}`;
  const style = "ml-auto hidden rounded-full bg-brand-50 px-3 py-1 text-xs font-semibold text-brand-700 sm:block";
  if (!canEdit) return <span className={style}>{label}</span>;
  return (
    <>
      <button
        className={`${style} hover:bg-brand-100`}
        title="Đổi năm học, học kỳ"
        onClick={() => attempt(async () => setInfo({ current: await get<SchoolYearInfo | null>("/school-year-info") }))}
      >
        {label} ✎
      </button>
      {info && (
        <FormModal
          title="Năm học hiện tại"
          initial={{ schoolYear: info.current?.schoolYear ?? schoolYear, term: String(info.current?.term ?? term) }}
          fields={[
            { name: "schoolYear", label: "Năm bắt đầu năm học", type: "number" },
            { name: "term", label: "Học kỳ", type: "select", options: termOptions },
          ]}
          onClose={() => setInfo(undefined)}
          onSubmit={async (v) => {
            const data = { schoolYear: Number(v.schoolYear), term: Number(v.term) };
            if (info.current?.id) await schoolYearInfoService.updateSchoolYearInfo(info.current.id, data);
            else await schoolYearInfoService.createSchoolYearInfo(data);
            await load();
          }}
        />
      )}
    </>
  );
}
