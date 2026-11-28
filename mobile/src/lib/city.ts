import type { City } from '@/lib/api/types';

/**
 * The selected city. Fixed to Бургас for now; Г3 adds the picker and saves the
 * choice on the phone. Screens read the city only through useCity().
 */
const DEFAULT_CITY: City = { code: '07079', name: 'Бургас' };

export function useCity(): City {
  return DEFAULT_CITY;
}
