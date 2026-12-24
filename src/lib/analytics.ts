// Lightweight GA4 event helper (safe when blocked by ad blockers)
declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
  }
}

export function trackEvent(
  eventName: string,
  params?: Record<string, string | number | boolean>
): void {
  if (typeof window === "undefined") return;
  try {
    if (typeof window.gtag === "function") {
      window.gtag("event", eventName, params || {});
    } else if (Array.isArray(window.dataLayer)) {
      window.dataLayer.push(["event", eventName, params || {}]);
    }
  } catch {
    // ignore analytics errors
  }
}
