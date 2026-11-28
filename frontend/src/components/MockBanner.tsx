import { USE_MOCKS } from "@/lib/api/client";

/** Makes it impossible to mistake mock data for real data. */
export function MockBanner() {
  if (!USE_MOCKS) return null;
  return <p role="status">ТЕСТОВИ ДАННИ (mock) — не са реални цени.</p>;
}
