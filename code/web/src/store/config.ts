import { create } from "zustand";
import { get } from "../lib/api";

interface ConfigState {
  schoolYear: number;
  term: number;
  loaded: boolean;
  load: () => Promise<void>;
}

// Năm học và học kỳ hiện tại do admin cấu hình
export const useConfig = create<ConfigState>((set) => ({
  schoolYear: new Date().getFullYear(),
  term: 1,
  loaded: false,
  load: async () => {
    try {
      const info = await get<{ schoolYear: number; term: number } | null>("/school-year-info");
      if (info?.schoolYear) set({ schoolYear: info.schoolYear, term: info.term });
    } catch {
      // giữ giá trị mặc định
    }
    set({ loaded: true });
  },
}));
