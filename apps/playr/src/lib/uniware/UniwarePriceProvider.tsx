'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useState, ReactNode } from 'react';
import type { BluorngProduct } from '@/lib/bluorng-data';
import { applyHandleOverlay, getStaticUniwareOverlay } from '@/lib/uniware/overlay';
import type { UniwareOverlay } from '@/lib/uniware/types';

interface UniwarePricesValue {
  overlay: UniwareOverlay;
  applyProduct: (product: BluorngProduct) => BluorngProduct;
}

const UniwarePricesContext = createContext<UniwarePricesValue>({
  overlay: getStaticUniwareOverlay(),
  applyProduct: (product) => applyHandleOverlay(product),
});

export function UniwarePriceProvider({ children }: { children: ReactNode }) {
  const [overlay, setOverlay] = useState<UniwareOverlay>(getStaticUniwareOverlay);

  useEffect(() => {
    let cancelled = false;
    fetch('/api/catalog/uniware-overlay')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!cancelled && data && data.byHandle) setOverlay(data);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, []);

  const applyProduct = useCallback(
    (product: BluorngProduct) => applyHandleOverlay(product, overlay),
    [overlay]
  );

  const value = useMemo(() => ({ overlay, applyProduct }), [overlay, applyProduct]);

  return (
    <UniwarePricesContext.Provider value={value}>
      {children}
    </UniwarePricesContext.Provider>
  );
}

export function useUniwarePrices() {
  return useContext(UniwarePricesContext);
}
