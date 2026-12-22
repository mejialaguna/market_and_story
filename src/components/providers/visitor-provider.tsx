'use client';

import { createContext, useCallback, useContext, useEffect, useRef, useState, type FC, type ReactNode } from 'react';

interface VisitorContextValue {
  isSignedIn: boolean;
  isInWishlist: (productId: number) => boolean;
  setInWishlist: (productId: number, saved: boolean) => Promise<void>;
  refresh: () => Promise<void>;
  /** Resolves when the guest cookie is set. Wait for it before saving anything. */
  whenReady: () => Promise<void>;
}

const VisitorContext = createContext<VisitorContextValue | null>(null);

export const VisitorProvider: FC<{ children: ReactNode }> = ({ children }) => {
  const [isSignedIn, setIsSignedIn] = useState(false);
  const [wishlistIds, setWishlistIds] = useState<ReadonlySet<number>>(new Set());

  const firstLoad = useRef<Promise<void>>(Promise.resolve());

  const refresh = useCallback(async (): Promise<void> => {
    try {
      const response = await fetch('/api/account/me');
      if (!response.ok) {return;}
      const data: { isSignedIn: boolean; wishlistIds: number[] } = await response.json();
      setIsSignedIn(data.isSignedIn);
      setWishlistIds(new Set(data.wishlistIds));
    } catch {
      // Offline: keep what we have.
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- loads from the server on mount
    firstLoad.current = refresh();
  }, [refresh]);

  const whenReady = useCallback(() => firstLoad.current, []);

  const isInWishlist = useCallback((productId: number) => wishlistIds.has(productId), [wishlistIds]);

  const setInWishlist = useCallback(async (productId: number, saved: boolean): Promise<void> => {
    await whenReady();
    try {
      const response = await fetch('/api/wishlist', {
        method: saved ? 'POST' : 'DELETE',
        // eslint-disable-next-line @typescript-eslint/naming-convention
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ productId }),
      });
      // 409 means it was already saved.
      if (!response.ok && response.status !== 409) {return;}

      setWishlistIds((previous) => {
        const next = new Set(previous);
        if (saved) {
          next.add(productId);
        } else {
          next.delete(productId);
        }
        return next;
      });
    } catch {
      // The heart stays as it was, which shows that nothing changed.
    }
  }, [whenReady]);

  return (
    <VisitorContext.Provider value={{ isSignedIn, isInWishlist, setInWishlist, refresh, whenReady }}>
      {children}
    </VisitorContext.Provider>
  );
};

export function useVisitor(): VisitorContextValue {
  const context = useContext(VisitorContext);
  if (!context) {
    throw new Error('useVisitor must be used within a VisitorProvider');
  }
  return context;
}
