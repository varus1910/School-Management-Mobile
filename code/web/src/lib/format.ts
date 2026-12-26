export const money = (n: number) => `${Math.round(n).toLocaleString("vi-VN")}đ`;

export const date = (iso: string) => new Date(iso).toLocaleDateString("vi-VN");

export const dateTime = (iso: string) =>
  new Date(iso).toLocaleString("vi-VN", { hour: "2-digit", minute: "2-digit", day: "2-digit", month: "2-digit" });

/** 1 = Thứ hai ... 7 = Chủ nhật, giống backend */
export const todayOfWeek = () => new Date().getDay() || 7;

export const percent = (n: number) => `${Number(n.toFixed(1)).toLocaleString("vi-VN")}%`;
