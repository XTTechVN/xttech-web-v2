export interface IsoDateRange {
  fromDate: string;
  toDate: string;
}

const pad = (n: number) => String(n).padStart(2, '0');
const toIsoDate = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

/** Từ ngày 1 tới ngày cuối của tháng lệch `offset` tháng so với tháng hiện tại */
function getMonthDateRange(offset: number): IsoDateRange {
  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth() + offset;
  return {
    fromDate: toIsoDate(new Date(year, month, 1)),
    toDate: toIsoDate(new Date(year, month + 1, 0)),
  };
}

export function getCurrentMonthDateRange(): IsoDateRange {
  return getMonthDateRange(0);
}

export function getPreviousMonthDateRange(): IsoDateRange {
  return getMonthDateRange(-1);
}

export function getCurrentYearDateRange(): IsoDateRange {
  const year = new Date().getFullYear();
  return { fromDate: `${year}-01-01`, toDate: `${year}-12-31` };
}
