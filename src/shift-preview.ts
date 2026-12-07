// A local duration preview only; not a payroll, attendance or DST calculation.
function minutesOf(value: string): number | null {
  if (!/^\d{2}:\d{2}$/.test(value)) return null;
  const [hours, minutes] = value.split(":").map(Number);
  return hours < 24 && minutes < 60 ? hours * 60 + minutes : null;
}

export function calculateShiftMinutes(start: string, end: string, breakMinutes: string) {
  const from = minutesOf(start), to = minutesOf(end);
  if (from === null || to === null || from === to || !/^\d{1,4}$/.test(breakMinutes)) return null;
  const overnight = to < from;
  const grossMinutes = to - from + (overnight ? 1440 : 0);
  const pause = Number(breakMinutes);
  if (pause > grossMinutes) return null;
  return { grossMinutes, netMinutes: grossMinutes - pause, overnight };
}
