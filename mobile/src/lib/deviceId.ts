import AsyncStorage from '@react-native-async-storage/async-storage';

// A random ID created once per install and sent as X-Device-Id (team doc §18.3).
// The backend uses it only for rate limits, never to identify a person.

const KEY = 'tsenko.deviceId';
let cached: string | null = null;

function randomId(): string {
  // UUID v4 shape. Not for security: only to tell installs apart for rate limits.
  const hex = '0123456789abcdef';
  let out = '';
  for (let i = 0; i < 36; i++) {
    if (i === 8 || i === 13 || i === 18 || i === 23) out += '-';
    else if (i === 14) out += '4';
    else if (i === 19) out += hex[8 + ((Math.random() * 4) | 0)]; // variant: 8, 9, a or b
    else out += hex[(Math.random() * 16) | 0];
  }
  return out;
}

// The first requests on app start ask at the same time; they must all wait for
// the same lookup, or each would create (and save) its own ID.
let pending: Promise<string> | null = null;

async function loadOrCreate(): Promise<string> {
  try {
    const saved = await AsyncStorage.getItem(KEY);
    if (saved) return saved;
  } catch {
    // storage unavailable: fall through to a per-session ID
  }
  const id = randomId();
  AsyncStorage.setItem(KEY, id).catch(() => {});
  return id;
}

export function getDeviceId(): Promise<string> {
  if (cached) return Promise.resolve(cached);
  pending ??= loadOrCreate().then((id) => (cached = id));
  return pending;
}
