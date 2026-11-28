import { View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { usePalette } from '@/theme/ThemeProvider';
import type { ColorToken } from '@/theme/tokens';

/** Same values as ReceiptLineStatus in frontend/src/lib/api/types.ts. */
export type ReceiptLineStatus = 'match' | 'rounding' | 'higher' | 'lower' | 'not_found';

/** Text for each status. A status is never shown by colour alone: icon + this text. */
export const STATUS_LABEL: Record<ReceiptLineStatus, string> = {
  match: 'Съвпада',
  rounding: 'Закръгляне',
  higher: 'По-скъпо от обявеното',
  lower: 'По-евтино от обявеното',
  not_found: 'Не е в данните · не се брои',
};

/** Colour for the icon and the status text. */
export const STATUS_COLOR: Record<ReceiptLineStatus, ColorToken> = {
  match: 'cool',
  rounding: 'muted',
  higher: 'hot',
  lower: 'fg',
  not_found: 'muted',
};

// Same shapes as the website: tick, waves, arrow up, arrow down, empty circle.
const PATHS: Record<ReceiptLineStatus, string> = {
  match: 'M5 12l5 5 9-10',
  rounding: 'M4 10c3-3 5 3 8 0s5 3 8 0M4 15c3-3 5 3 8 0s5 3 8 0',
  higher: 'M12 19V5M6 11l6-6 6 6',
  lower: 'M12 5v14M6 13l6 6 6-6',
  not_found: 'M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16z',
};

export function StatusIcon({ status, size = 22 }: { status: ReceiptLineStatus; size?: number }) {
  const p = usePalette();
  // Hidden from screen readers: the status text next to it says the same thing.
  // aria-hidden works on iOS, Android and the web; on the Svg itself the web got unknown DOM attributes.
  return (
    <View aria-hidden>
      <Svg width={size} height={size} viewBox="0 0 24 24">
        <Path
          d={PATHS[status]}
          fill="none"
          stroke={p[STATUS_COLOR[status]]}
          strokeWidth={status === 'not_found' ? 2 : 3}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </Svg>
    </View>
  );
}
