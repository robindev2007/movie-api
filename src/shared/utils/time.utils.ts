export type TimeDuration =
  `${number}${"s" | "m" | "h" | "d" | "w" | "mon" | "y"}`;

export const parseDuration = (duration: TimeDuration): number => {
  const unitMap: Record<string, number> = {
    s: 1,
    m: 60,
    h: 3600,
    d: 86400,
    w: 604800,
    mon: 2592000,
    y: 31536000,
  };

  const match = duration.match(/^(\d+)([a-z]+)$/);
  if (!match) return 3600; // Default 1h

  const [_, value, unit] = match;
  return parseInt(value!) * (unitMap[unit!] || 3600);
};
