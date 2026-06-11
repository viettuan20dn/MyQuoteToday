export const quoteCategories = [
  "Cuộc sống",
  "Động lực",
  "Công việc",
  "Học tập",
  "Tình yêu",
  "Gia đình",
  "Tình bạn",
  "Thành công",
  "Chữa lành",
  "Phát triển bản thân"
] as const;

export type QuoteCategory = (typeof quoteCategories)[number];
