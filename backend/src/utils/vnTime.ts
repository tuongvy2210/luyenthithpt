const VN_FORMAT = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Asia/Ho_Chi_Minh',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

/** Ngày YYYY-MM-DD theo giờ Việt Nam của một thời điểm, không phụ thuộc múi giờ của máy chủ */
export function vnYmd(d: Date): string {
  const part = Object.fromEntries(VN_FORMAT.formatToParts(d).map((p) => [p.type, p.value]));
  return `${part.year}-${part.month}-${part.day}`;
}

/** Ngày hiện tại ở Việt Nam, biểu diễn bằng 0 giờ theo giờ máy chủ để so với `new Date('YYYY-MM-DDT00:00:00')` */
export function vnStartOfDay(d: Date): Date {
  return new Date(`${vnYmd(d)}T00:00:00`);
}
