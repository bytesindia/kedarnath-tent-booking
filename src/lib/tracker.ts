"use client";

const VISITOR_KEY = "ktb_visitor_id";
const FP_CACHE_KEY = "ktb_fp_id";

let fpPromise: Promise<string | null> | null = null;

export function getVisitorId(): string {
  if (typeof window === "undefined") return "ssr";
  try {
    let id = window.localStorage.getItem(VISITOR_KEY);
    if (!id || id.length < 8) {
      id =
        typeof crypto !== "undefined" && "randomUUID" in crypto
          ? crypto.randomUUID()
          : `v_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
      window.localStorage.setItem(VISITOR_KEY, id);
    }
    return id;
  } catch {
    return `tmp_${Date.now()}`;
  }
}

function readCachedFingerprint(): string | null {
  if (typeof window === "undefined") return null;
  try {
    const cached = window.sessionStorage.getItem(FP_CACHE_KEY);
    return cached && cached.length >= 8 ? cached : null;
  } catch {
    return null;
  }
}

export function getFingerprintId(): Promise<string | null> {
  if (typeof window === "undefined") return Promise.resolve(null);
  const cached = readCachedFingerprint();
  if (cached) return Promise.resolve(cached);

  if (!fpPromise) {
    fpPromise = import("@fingerprintjs/fingerprintjs")
      .then((mod) => mod.default.load())
      .then((agent) => agent.get())
      .then((result) => {
        const fpId = result?.visitorId ? String(result.visitorId).slice(0, 80) : null;
        if (fpId) {
          try {
            window.sessionStorage.setItem(FP_CACHE_KEY, fpId);
          } catch {
            // ignore storage restrictions
          }
        }
        return fpId;
      })
      .catch(() => null);
  }
  return fpPromise;
}

export function trackEvent(
  eventType: string,
  opts?: {
    language?: string;
    meta?: Record<string, string | number | boolean | null>;
  }
) {
  if (typeof window === "undefined") return;
  try {
    const visitorId = getVisitorId();
    const pagePath = window.location.pathname;
    const referrer = document.referrer ? document.referrer.slice(0, 200) : null;

    const send = (fpId: string | null) => {
      const payload = JSON.stringify({
        visitor_id: visitorId,
        fingerprint_id: fpId,
        event_type: eventType,
        page_path: pagePath,
        language: opts?.language ?? null,
        referrer,
        meta: opts?.meta ?? {},
      });

      if (navigator.sendBeacon) {
        const blob = new Blob([payload], { type: "application/json" });
        navigator.sendBeacon("/api/track-event", blob);
      } else {
        fetch("/api/track-event", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: payload,
          keepalive: true,
        }).catch(() => {});
      }
    };

    const cached = readCachedFingerprint();
    if (cached) {
      send(cached);
    } else {
      getFingerprintId().then(send).catch(() => send(null));
    }
  } catch {
    // Tracking must never break user interaction
  }
}

export function captureLead(data: {
  phone: string;
  whatsapp?: string;
  name?: string;
  preferred_language?: string;
  check_in?: string;
  nights?: number;
  persons?: number;
  estimated_amount?: number;
  last_step?: string;
}) {
  if (typeof window === "undefined") return;
  try {
    const visitorId = getVisitorId();
    getFingerprintId()
      .catch(() => null)
      .then((fpId) =>
        fetch("/api/leads/capture", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            visitor_id: visitorId,
            fingerprint_id: fpId,
            ...data,
          }),
          keepalive: true,
        })
      )
      .catch(() => {});
  } catch {
    // Silent non-blocking lead capture
  }
}
