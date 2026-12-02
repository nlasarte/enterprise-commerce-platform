export function retryAfterMs(value: string | null, now = Date.now()): number | undefined {
  const header = value?.trim();
  if (!header) return undefined;

  if (/^\d+$/.test(header)) return Number(header) * 1000;
  // HTTP dates contain a weekday and a month. Avoid Date.parse's numeric date shortcuts.
  const date = /[a-z]{3}/i.test(header) ? Date.parse(header) : NaN;
  return Number.isNaN(date) ? undefined : Math.max(0, date - now);
}
