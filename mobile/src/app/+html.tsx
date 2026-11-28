import { ScrollViewStyleReset } from 'expo-router/html';
import type { ReactNode } from 'react';

// Web only: the root HTML for the web build. Runs in Node, no DOM access.
export default function Root({ children }: { children: ReactNode }) {
  return (
    <html lang="bg">
      <head>
        <meta charSet="utf-8" />
        <meta httpEquiv="X-UA-Compatible" content="IE=edge" />
        <meta name="viewport" content="width=device-width, initial-scale=1, shrink-to-fit=no" />
        <ScrollViewStyleReset />
        {/* Background before JS loads, so dark mode never flashes white. */}
        <style dangerouslySetInnerHTML={{ __html: background }} />
      </head>
      <body>{children}</body>
    </html>
  );
}

const background = `
body { background-color: #221F1D; }
@media (prefers-color-scheme: light) { body { background-color: #FFFFFF; } }`;
