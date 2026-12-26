export function formatLiters(liters: number, compact = false): string {
  const abs = Math.abs(liters);
  const sign = liters < 0 ? '-' : '';
  if (compact) {
    if (abs >= 1_000_000) {
      return `${sign}${(abs / 1_000_000).toFixed(2)} ML`;
    }
    if (abs >= 1_000) {
      return `${sign}${(abs / 1_000).toFixed(1)} kL`;
    }
    return `${sign}${Math.round(abs).toLocaleString('en-IN')} L`;
  }
  return `${sign}${Math.round(abs).toLocaleString('en-IN')} L`;
}

export function formatMld(liters: number): string {
  return `${(liters / 1_000_000).toFixed(2)} MLD`;
}

export function formatLpm(lpm: number): string {
  return `${Math.round(lpm).toLocaleString('en-IN')} L/min`;
}

export function formatPct(val: number, decimals = 1): string {
  return `${val.toFixed(decimals)}%`;
}

export function formatTimeShort(iso: string): string {
  try {
    const d = new Date(iso);
    return d.toLocaleTimeString('en-IN', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false,
    });
  } catch {
    return '--:--:--';
  }
}

export function formatDateTimeShort(iso: string): string {
  try {
    const d = new Date(iso);
    return d.toLocaleString('en-IN', {
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    });
  } catch {
    return iso;
  }
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}
