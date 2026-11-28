import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';

/** Highest quantity per product, so a slip of the finger can't order 999 eggs. */
export const MAX_QUANTITY = 20;

type BasketValue = {
  /** product_id → quantity (only products with quantity ≥ 1). */
  quantities: Record<string, number>;
  /** Number of different products in the basket. */
  count: number;
  setQuantity: (productId: string, quantity: number) => void;
  clear: () => void;
  /** The items for POST /basket. */
  items: { product_id: string; quantity: number }[];
};

const BasketContext = createContext<BasketValue | null>(null);

/** The person's basket while the app is open. The prices always come from the backend. */
export function BasketProvider({ children }: { children: ReactNode }) {
  const [quantities, setQuantities] = useState<Record<string, number>>({});

  const setQuantity = useCallback((productId: string, quantity: number) => {
    setQuantities((prev) => {
      const next = { ...prev };
      const q = Math.max(0, Math.min(MAX_QUANTITY, Math.round(quantity)));
      if (q === 0) delete next[productId];
      else next[productId] = q;
      return next;
    });
  }, []);

  const clear = useCallback(() => setQuantities({}), []);

  const value = useMemo(() => {
    const items = Object.entries(quantities).map(([product_id, quantity]) => ({ product_id, quantity }));
    return { quantities, count: items.length, setQuantity, clear, items };
  }, [quantities, setQuantity, clear]);

  return <BasketContext.Provider value={value}>{children}</BasketContext.Provider>;
}

export function useBasket(): BasketValue {
  const ctx = useContext(BasketContext);
  if (!ctx) throw new Error('useBasket must be used inside <BasketProvider>');
  return ctx;
}
