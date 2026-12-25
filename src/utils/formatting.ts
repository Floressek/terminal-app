export const formatDate = (date: Date) =>
  `${date.toLocaleString('en-GB', { month: 'short' })} ${String(date.getDate()).padStart(2)} ` +
  date.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });

export function formatDuration(ms: number) {
  const minutes = Math.floor(ms / 60000);
  const seconds = Math.floor(ms / 1000) % 60;
  return minutes ? `${minutes} min ${seconds} s` : `${seconds} s`;
}

export const pick = <T>(list: readonly T[], random = Math.random) =>
  list[Math.floor(random() * list.length)] as T;
