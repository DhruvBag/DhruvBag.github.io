const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** "2025-05" → "May 2025", "2021" → "2021", "present" → "Present", "" → "". */
export function formatDate(value: string): string {
  const v = value.trim();
  if (!v) return '';
  if (v.toLowerCase() === 'present') return 'Present';
  const m = /^(\d{4})-(\d{1,2})$/.exec(v);
  if (m) {
    const month = MONTHS[Number(m[2]) - 1];
    return month ? `${month} ${m[1]}` : v;
  }
  return v;
}

/** "May 2025 – Present"; either side may be empty. */
export function formatRange(start: string, end: string): string {
  const s = formatDate(start);
  const e = formatDate(end);
  if (s && e) return `${s} – ${e}`;
  return s || e;
}
