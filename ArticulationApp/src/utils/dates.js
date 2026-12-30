export const dayKey = (d = new Date()) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

const parse = key => {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d, 12);
};

export const addDays = (key, n) => {
  const d = parse(key);
  d.setDate(d.getDate() + n);
  return dayKey(d);
};

export const daysBetween = (from, to) => Math.round((parse(to) - parse(from)) / 86_400_000);
export const weekdayLetter = key => 'SMTWTFS'[parse(key).getDay()];
export const lastDays = (today, n) => Array.from({ length: n }, (_, i) => addDays(today, i - n + 1));

export const greeting = hour =>
  hour < 4 ? 'Hello' : hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';
