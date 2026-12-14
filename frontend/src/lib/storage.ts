export const KEYS = {
  search: "tc.search",
  truck: "tc.selectedTruck",
  booking: "tc.booking",
  online: "tc.driver.online",
  kyc: "tc.admin.kyc",
  session: "tc.session",
  request: "tc.bookingRequest",
} as const;

export function load<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export function save<T>(key: string, value: T): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* storage unavailable: the demo keeps working in memory */
  }
}

export function remove(key: string): void {
  try {
    window.localStorage.removeItem(key);
  } catch {
    /* ignore */
  }
}
