import Link from "next/link";
import { brand } from "@/design/brand";

/** The logo, linking home. Text until the drawn logo exists (see design/brand.ts). */
export function Logo() {
  return (
    <Link href="/" className="flex min-h-11 items-center text-xl font-extrabold tracking-tight text-fg">
      {brand.logoSrc ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={brand.logoSrc} alt={brand.name} className="h-8 w-auto" />
      ) : (
        brand.name
      )}
    </Link>
  );
}
