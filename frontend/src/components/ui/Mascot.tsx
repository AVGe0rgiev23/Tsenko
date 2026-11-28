import { brand } from "@/design/brand";

const SIZES = {
  sm: "h-12 w-12",
  lg: "h-40 w-32 lg:h-96 lg:w-80",
} as const;

/**
 * The avatar. Its space is always reserved so the layout doesn't jump when the
 * drawing arrives. Without an image: outlined placeholder in dev, empty in production.
 */
export function Mascot({ size = "lg" }: { size?: keyof typeof SIZES }) {
  if (brand.mascotSrc) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={brand.mascotSrc} alt={brand.mascotAlt} className={`${SIZES[size]} object-contain`} />
    );
  }
  const showPlaceholder = process.env.NODE_ENV !== "production";
  return (
    <div
      aria-hidden="true"
      className={`${SIZES[size]} flex items-center justify-center rounded-xl text-center text-sm text-muted ${
        showPlaceholder ? "border-2 border-dashed border-line" : ""
      }`}
    >
      {showPlaceholder && size === "lg" ? "Аватар — идва скоро" : null}
    </div>
  );
}
