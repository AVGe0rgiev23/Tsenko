"use client";

// Inline <script> that runs once while the HTML is parsed, without React's
// "Encountered a script tag" warning. Pattern from the bundled Next.js guide
// "Preventing flash before hydration": text/javascript on the server (so it
// runs), text/plain on the client (so React doesn't warn); suppressHydrationWarning
// accepts the difference. It is a Client Component so the two renders differ.

export function InlineScript({ html }: { html: string }) {
  return (
    <script
      type={typeof window === "undefined" ? "text/javascript" : "text/plain"}
      suppressHydrationWarning
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}
