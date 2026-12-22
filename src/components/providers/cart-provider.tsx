'use client';

import { createContext, useContext, useState, useEffect, useCallback, type FC, type ReactNode } from 'react';

import { MAX_QUANTITY } from '@/lib/cart-limits';

export interface CartItem {
  productId: number;
  title: string;
  slug: string;
  price: number;
  thumbnail: string;
  quantity: number;
}

interface CartContextValue {
  items: CartItem[];
  /** False until the saved bag has been read, so pages do not call it empty too early. */
  isLoaded: boolean;
  addToCart: (product: Omit<CartItem, 'quantity'>) => void;
  removeFromCart: (productId: number) => void;
  updateQuantity: (productId: number, quantity: number) => void;
  setPrices: (prices: Array<{ productId: number; price: number }>) => void;
  clearCart: () => void;
  getCartCount: () => number;
  getCartTotal: () => number;
}

const CartContext = createContext<CartContextValue | null>(null);

const STORAGE_KEY = 'market-and-story-cart';

function loadCart(): CartItem[] {
  if (typeof window === 'undefined') {return [];}
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    const items: CartItem[] = stored ? JSON.parse(stored) : [];
    return items.map((item) => ({ ...item, quantity: Math.min(item.quantity, MAX_QUANTITY) }));
  } catch {
    return [];
  }
}

function saveCart(items: CartItem[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  } catch {
    // localStorage may be full or unavailable
  }
}

export const CartProvider: FC<{ children: ReactNode }> = ({ children }) => {
  const [items, setItems] = useState<CartItem[]>([]);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    const saved = loadCart();
    // eslint-disable-next-line react-hooks/set-state-in-effect -- hydrating from localStorage on mount
    setItems(saved);
    setMounted(true);
  }, []);

  useEffect(() => {
    if (mounted) {
      saveCart(items);
    }
  }, [items, mounted]);

  const addToCart = useCallback((product: Omit<CartItem, 'quantity'>) => {
    setItems((prev) => {
      const existing = prev.find((item) => item.productId === product.productId);
      if (existing) {
        return prev.map((item) =>
          item.productId === product.productId
            ? { ...item, quantity: Math.min(item.quantity + 1, MAX_QUANTITY) }
            : item
        );
      }
      return [...prev, { ...product, quantity: 1 }];
    });
  }, []);

  const removeFromCart = useCallback((productId: number) => {
    setItems((prev) => prev.filter((item) => item.productId !== productId));
  }, []);

  const updateQuantity = useCallback((productId: number, quantity: number) => {
    if (quantity < 1) {return;}
    setItems((prev) =>
      prev.map((item) =>
        item.productId === productId ? { ...item, quantity: Math.min(quantity, MAX_QUANTITY) } : item
      )
    );
  }, []);

  const setPrices = useCallback((prices: Array<{ productId: number; price: number }>) => {
    setItems((prev) =>
      prev.map((item) => ({
        ...item,
        price: prices.find((p) => p.productId === item.productId)?.price ?? item.price,
      }))
    );
  }, []);

  const clearCart = useCallback(() => {
    setItems([]);
  }, []);

  const getCartCount = useCallback(() => {
    return items.reduce((sum, item) => sum + item.quantity, 0);
  }, [items]);

  const getCartTotal = useCallback(() => {
    return items.reduce((sum, item) => sum + item.price * item.quantity, 0);
  }, [items]);

  return (
    <CartContext.Provider
      value={{
        items,
        isLoaded: mounted,
        addToCart,
        removeFromCart,
        updateQuantity,
        setPrices,
        clearCart,
        getCartCount,
        getCartTotal,
      }}
    >
      {children}
    </CartContext.Provider>
  );
};

export function useCart(): CartContextValue {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error('useCart must be used within a CartProvider');
  }
  return context;
}
