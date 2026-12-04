const pad = (n: number) => String(n).padStart(2, '0');
const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
const DAY_MS = 86_400_000;

export const timeOfDay = (iso: string) => {
  const d = new Date(iso);
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

/** Giờ trong ngày hôm nay, còn lại ngày/tháng: dùng cho dòng trong danh sách */
export const listTime = (iso: string | null) => {
  if (!iso) return '';
  const d = new Date(iso);
  return startOfDay(d) === startOfDay(new Date()) ? timeOfDay(iso) : `${pad(d.getDate())}/${pad(d.getMonth() + 1)}`;
};

export const dayKey = (iso: string) => startOfDay(new Date(iso));

/** Nhãn mốc ngày ngăn cách các tin */
export const dayLabel = (iso: string) => {
  const d = new Date(iso);
  const diff = Math.round((startOfDay(new Date()) - startOfDay(d)) / DAY_MS);
  if (diff === 0) return 'Hôm nay';
  if (diff === 1) return 'Hôm qua';
  return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`;
};

/** Tin cùng người gửi cách nhau dưới mức này thì gộp thành một cụm */
export const JOIN_MS = 5 * 60 * 1000;

/** Tin ở vị trí `index` là tin cuối của cụm (tin kế tiếp khác người, khác ngày hoặc cách quá xa); avatar hiện ở đây như Messenger */
export const endsRun = (messages: { senderId: string; createdAt: string }[], index: number): boolean => {
  const next = messages[index + 1];
  const current = messages[index];
  return !next || next.senderId !== current.senderId || dayKey(next.createdAt) !== dayKey(current.createdAt) || +new Date(next.createdAt) - +new Date(current.createdAt) >= JOIN_MS;
};
