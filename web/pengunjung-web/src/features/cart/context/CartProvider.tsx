import {
  useCallback,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import type {
  CartActionResult,
  CartItem,
  CartToastItem,
} from '../../../types/cart.types';
import { useAuth } from '../../auth/hooks/useAuth';
import {
  CartContext,
  type AddToCartInput,
  type CartContextValue,
} from '../hooks/useCart';

const CART_STORAGE_PREFIX = 'ebook_store_cart_v2_';

function storageKeyFor(ownerId: string): string {
  return `${CART_STORAGE_PREFIX}${ownerId}`;
}

function readStoredCart(ownerId: string): CartItem[] {
  try {
    const raw = window.localStorage.getItem(storageKeyFor(ownerId));
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (entry): entry is CartItem =>
        Boolean(entry) &&
        typeof entry === 'object' &&
        typeof (entry as CartItem).bookId === 'string' &&
        typeof (entry as CartItem).title === 'string' &&
        typeof (entry as CartItem).price === 'number',
    );
  } catch {
    return [];
  }
}

function writeStoredCart(ownerId: string, items: CartItem[]): void {
  try {
    window.localStorage.setItem(storageKeyFor(ownerId), JSON.stringify(items));
  } catch {
    // Abaikan kendala kuota localStorage atau mode privat browser
  }
}

export function CartProvider({ children }: { children: ReactNode }) {
  const { customer, isAuthenticated } = useAuth();
  const ownerId = isAuthenticated && customer?.id ? customer.id : null;

  const [cartStore, setCartStore] = useState<Record<string, CartItem[]>>(() =>
    ownerId ? { [ownerId]: readStoredCart(ownerId) } : {},
  );
  const [toasts, setToasts] = useState<CartToastItem[]>([]);

  const items = useMemo<CartItem[]>(() => {
    if (!ownerId) return [];
    if (Object.prototype.hasOwnProperty.call(cartStore, ownerId)) {
      return cartStore[ownerId];
    }
    return readStoredCart(ownerId);
  }, [cartStore, ownerId]);

  const updateActiveItems = useCallback(
    (updater: (current: CartItem[]) => CartItem[]) => {
      if (!ownerId) return;
      setCartStore((prev) => {
        const current = Object.prototype.hasOwnProperty.call(prev, ownerId)
          ? prev[ownerId]
          : readStoredCart(ownerId);
        const next = updater(current);
        writeStoredCart(ownerId, next);
        return { ...prev, [ownerId]: next };
      });
    },
    [ownerId],
  );

  const dismissCartToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const pushCartToast = useCallback(
    (
      message: string,
      tone: CartToastItem['tone'] = 'yellow',
      showCartLink = false,
      showCheckoutLink = false,
    ) => {
      const id = `cart-toast-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [
        ...prev.slice(-2),
        { id, message, tone, showCartLink, showCheckoutLink },
      ]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((item) => item.id !== id));
      }, 4500);
    },
    [],
  );

  const addToCart = useCallback(
    (book: AddToCartInput, options?: { silent?: boolean }): CartActionResult => {
      if (!ownerId) {
        if (!options?.silent) {
          pushCartToast(
            'Masuk ke akun pelanggan terlebih dahulu untuk menggunakan Keranjang Belanja.',
            'yellow',
            false,
            false,
          );
        }
        return { added: false, alreadyExists: false, requiresAuth: true, item: null };
      }

      const existing = items.find((item) => item.bookId === book.id);
      if (existing) {
        const updatedItem: CartItem = { ...existing, isSelected: true };
        updateActiveItems((prev) =>
          prev.map((item) => (item.bookId === book.id ? updatedItem : item)),
        );
        if (!options?.silent) {
          pushCartToast(
            `"${book.title}" sudah ada di keranjang (1 lisensi per e-book).`,
            'lavender',
            true,
            true,
          );
        }
        return { added: false, alreadyExists: true, item: updatedItem };
      }

      const newItem: CartItem = {
        bookId: book.id,
        title: book.title,
        author: book.author,
        categoryId: book.categoryId,
        categoryName: book.categoryName,
        price: book.price,
        originalPrice: book.originalPrice,
        coverImage: book.coverImage,
        coverAccent: book.coverAccent,
        coverCode: book.coverCode,
        pageCount: book.pageCount,
        rating: book.rating,
        formats: book.formats,
        isSelected: true,
        addedAt: new Date().toISOString(),
        isSimulation: book.isSimulation,
      };

      updateActiveItems((prev) => [newItem, ...prev]);
      if (!options?.silent) {
        pushCartToast(
          `Masuk keranjang: "${book.title}"`,
          'green',
          true,
          true,
        );
      }
      return { added: true, alreadyExists: false, item: newItem };
    },
    [ownerId, items, updateActiveItems, pushCartToast],
  );

  const removeItem = useCallback(
    (bookId: string) => {
      updateActiveItems((prev) => prev.filter((item) => item.bookId !== bookId));
    },
    [updateActiveItems],
  );

  const removeItems = useCallback(
    (bookIds: string[]) => {
      if (bookIds.length === 0) return;
      const removalSet = new Set(bookIds);
      updateActiveItems((prev) =>
        prev.filter((item) => !removalSet.has(item.bookId)),
      );
    },
    [updateActiveItems],
  );

  const removeSelectedItems = useCallback(() => {
    updateActiveItems((prev) => prev.filter((item) => !item.isSelected));
  }, [updateActiveItems]);

  const toggleItemSelection = useCallback(
    (bookId: string) => {
      updateActiveItems((prev) =>
        prev.map((item) =>
          item.bookId === bookId
            ? { ...item, isSelected: !item.isSelected }
            : item,
        ),
      );
    },
    [updateActiveItems],
  );

  const toggleSelectAll = useCallback(() => {
    updateActiveItems((prev) => {
      if (prev.length === 0) return prev;
      const allSelected = prev.every((item) => item.isSelected);
      return prev.map((item) => ({ ...item, isSelected: !allSelected }));
    });
  }, [updateActiveItems]);

  const clearCart = useCallback(() => {
    updateActiveItems(() => []);
  }, [updateActiveItems]);

  const isInCart = useCallback(
    (bookId: string) => Boolean(ownerId) && items.some((item) => item.bookId === bookId),
    [ownerId, items],
  );

  const selectedItems = useMemo(
    () => items.filter((item) => item.isSelected),
    [items],
  );

  const totalItemsCount = items.length;
  const selectedCount = selectedItems.length;
  const isAllSelected =
    items.length > 0 && items.every((item) => item.isSelected);

  const subtotalPrice = useMemo(
    () => selectedItems.reduce((sum, item) => sum + item.price, 0),
    [selectedItems],
  );

  const value = useMemo<CartContextValue>(
    () => ({
      items,
      selectedItems,
      totalItemsCount,
      selectedCount,
      isAllSelected,
      subtotalPrice,
      toasts,
      addToCart,
      removeItem,
      removeItems,
      removeSelectedItems,
      toggleItemSelection,
      toggleSelectAll,
      clearCart,
      isInCart,
      pushCartToast,
      dismissCartToast,
    }),
    [
      items,
      selectedItems,
      totalItemsCount,
      selectedCount,
      isAllSelected,
      subtotalPrice,
      toasts,
      addToCart,
      removeItem,
      removeItems,
      removeSelectedItems,
      toggleItemSelection,
      toggleSelectAll,
      clearCart,
      isInCart,
      pushCartToast,
      dismissCartToast,
    ],
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}
