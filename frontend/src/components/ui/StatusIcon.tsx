import type { ReceiptLineStatus } from "@/lib/api/types";

/** Text for each receipt-line status. Status is never shown by colour alone. */
export const STATUS_LABEL: Record<ReceiptLineStatus, string> = {
  match: "Съвпада",
  rounding: "Закръгляне",
  higher: "По-скъпо от обявеното",
  lower: "По-евтино от обявеното",
  not_found: "Не е в данните · не се брои",
};

const PATHS: Record<ReceiptLineStatus, string> = {
  match: "M5 12l5 5 9-10",
  rounding: "M4 10c3-3 5 3 8 0s5 3 8 0M4 15c3-3 5 3 8 0s5 3 8 0",
  higher: "M12 19V5M6 11l6-6 6 6",
  lower: "M12 5v14M6 13l6 6 6-6",
  not_found: "M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16z",
};

export function StatusIcon({ status, size = 16 }: { status: ReceiptLineStatus; size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={status === "not_found" ? 2 : 3}
      aria-hidden="true"
      className={status === "higher" ? "text-hot" : status === "not_found" ? "text-muted" : ""}
    >
      <path d={PATHS[status]} />
    </svg>
  );
}
