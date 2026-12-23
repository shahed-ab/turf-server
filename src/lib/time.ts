export function getBangladeshDateAndHour(): {
  todayStr: string;
  currentHour: number;
} {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Dhaka",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    hour12: false,
  }).formatToParts(new Date());

  const get = (type: string) =>
    parts.find((part) => part.type === type)?.value ?? "";
  const hourNum = Number(get("hour"));

  return {
    todayStr: `${get("year")}-${get("month")}-${get("day")}`,
    currentHour: hourNum === 24 ? 0 : hourNum,
  };
}

export function isPastSlot(date: string, startHour: number): boolean {
  const { todayStr, currentHour } = getBangladeshDateAndHour();
  return date < todayStr || (date === todayStr && startHour <= currentHour);
}

export function formatHour(hour: number): string {
  const normalized = hour % 24;
  const suffix = normalized >= 12 ? "PM" : "AM";
  const display = normalized % 12 === 0 ? 12 : normalized % 12;
  return `${display}:00 ${suffix}`;
}

export function formatSlotLabel(startHour: number): string {
  return `${formatHour(startHour)} – ${formatHour(startHour + 1)}`;
}
