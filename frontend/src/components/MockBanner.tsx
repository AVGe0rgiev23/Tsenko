import { USE_MOCKS } from "@/lib/api/client";

/** Makes it impossible to mistake mock data for real data. */
export function MockBanner() {
  if (!USE_MOCKS) return null;
  return (
    <p role="status" className="bg-hot px-5 py-1.5 text-center text-[13px] font-extrabold text-bg">
      ТЕСТОВИ ДАННИ (mock) — не са реални цени
    </p>
  );
}
