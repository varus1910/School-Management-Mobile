import { Hammer } from "lucide-react";
import type { NavItem } from "../components/nav";
import { Card } from "../components/ui";

export default function ComingSoon({ item }: { item: NavItem }) {
  return (
    <Card>
      <div className="flex flex-col items-center py-16 text-center">
        <span className="mb-4 rounded-2xl bg-brand-50 p-4 text-brand-600">
          <Hammer size={32} />
        </span>
        <h2 className="text-lg font-semibold">{item.label} đang được xây dựng</h2>
        <p className="mt-1 text-sm text-slate-500">Chức năng này sẽ có ở đợt {item.phase}.</p>
      </div>
    </Card>
  );
}
