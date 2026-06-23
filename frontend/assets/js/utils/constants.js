/**
 * utils/constants.js — App-wide constants
 */

// ── Weather Tag → Label mapping ───────────────────────────────
export const WEATHER_TAG_LABEL = {
  rain:  "🌧️ Mưa",
  sunny: "☀️ Nắng nóng",
  cold:  "🧊 Lạnh",
  windy: "💨 Gió",
  all:   "🌀 Mọi thời tiết",
};

// ── Order status mapping ──────────────────────────────────────
export const ORDER_STATUS = {
  pending:    { label: "Chờ xác nhận", color: "#fbbf24", bg: "rgba(251,191,36,0.12)" },
  processing: { label: "Đang xử lý",   color: "#38bdf8", bg: "rgba(56,189,248,0.12)" },
  shipped:    { label: "Đang giao",     color: "#818cf8", bg: "rgba(129,140,248,0.12)" },
  delivered:  { label: "Đã giao",       color: "#4ade80", bg: "rgba(74,222,128,0.12)" },
  cancelled:  { label: "Đã hủy",        color: "#f87171", bg: "rgba(248,113,113,0.12)" },
};

// ── Payment method ────────────────────────────────────────────
export const PAYMENT_METHOD = {
  cod:     "💵 Thanh toán khi nhận hàng (COD)",
  banking: "🏦 Chuyển khoản ngân hàng",
  momo:    "📱 Ví MoMo",
};

// ── Sort options cho Shop ─────────────────────────────────────
export const SORT_OPTIONS = [
  { value: "-createdAt", label: "Mới nhất" },
  { value: "-sold",      label: "Bán chạy nhất" },
  { value: "price",      label: "Giá tăng dần" },
  { value: "-price",     label: "Giá giảm dần" },
];

// ── UV Index levels ───────────────────────────────────────────
export const UV_LEVELS = [
  { max: 2,  label: "Thấp",     color: "#4ade80" },
  { max: 5,  label: "Trung bình", color: "#fbbf24" },
  { max: 7,  label: "Cao",      color: "#fb923c" },
  { max: 10, label: "Rất cao",  color: "#ef4444" },
  { max: 99, label: "Nguy hiểm", color: "#a855f7" },
];

export const getUVLevel = (index) =>
  UV_LEVELS.find(l => index <= l.max) || UV_LEVELS[UV_LEVELS.length - 1];
