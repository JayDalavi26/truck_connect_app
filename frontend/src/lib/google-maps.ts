export const MAPS_API_KEY = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY ?? "";
export const GOOGLE_MAPS_ENABLED = process.env.NEXT_PUBLIC_ENABLE_GOOGLE_MAPS === "true";
let loading: Promise<void> | null = null;

declare global {
  interface Window {
    truckConnectMapsReady?: () => void;
    gm_authFailure?: () => void;
  }
}

export function loadGoogleMaps(): Promise<void> {
  if (!MAPS_API_KEY) return Promise.reject(new Error("Set NEXT_PUBLIC_GOOGLE_MAPS_API_KEY to a restricted Google Maps browser key, then restart/rebuild the website."));
  if (loading) return loading;
  loading = new Promise((resolve, reject) => {
    const fail = (message: string) => {
      window.clearTimeout(timeout);
      window.dispatchEvent(new Event("truckconnect-map-error"));
      reject(new Error(message));
    };
    const timeout = window.setTimeout(() => fail("Google Maps timed out. Check your connection and key configuration."), 20000);
    window.truckConnectMapsReady = () => { window.clearTimeout(timeout); resolve(); };
    window.gm_authFailure = () => fail("Google Maps authentication failed. Check billing, API enablement and website restrictions.");
    const script = document.createElement("script");
    const query = new URLSearchParams({ key: MAPS_API_KEY, v: "weekly", callback: "truckConnectMapsReady" });
    script.src = `https://maps.googleapis.com/maps/api/js?${query}`;
    script.async = true;
    script.onerror = () => fail("Could not load Google Maps. Check your connection.");
    document.head.appendChild(script);
  });
  return loading;
}
