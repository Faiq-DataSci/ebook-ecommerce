import { createContext, useContext } from 'react';
import type { Book } from '../../../types/book.types';
import type {
  CartActionResult,
  CartItem,
  CartToastItem,
} from '../../../types/cart.types';

export type AddToCartInput = Pick<
  Book,
  | 'id'
  | 'title'
  | 'author'
  | 'categoryId'
  | 'categoryName'
  | 'price'
  | 'coverAccent'
  | 'coverCode'
  | 'isSimulation'
> &
  Partial<
    Pick<Book, 'originalPrice' | 'coverImage' | 'pageCount' | 'rating' | 'formats'>
  >;

export interface CartContextValue {
  items: CartItem[];
  selectedItems: CartItem[];
  totalItemsCount: number;
  selectedCount: number;
  isAllSelected: boolean;
  subtotalPrice: number;
  toasts: CartToastItem[];
  addToCart: (book: AddToCartInput, options?: { silent?: boolean }) => CartActionResult;
  removeItem: (bookId: string) => void;
  removeItems: (bookIds: string[]) => void;
  removeSelectedItems: () => void;
  toggleItemSelection: (bookId: string) => void;
  toggleSelectAll: () => void;
  clearCart: () => void;
  isInCart: (bookId: string) => boolean;
  pushCartToast: (
    message: string,
    tone?: CartToastItem['tone'],
    showCartLink?: boolean,
    showCheckoutLink?: boolean,
  ) => void;
  dismissCartToast: (id: string) => void;
}

export const CartContext = createContext<CartContextValue | null>(null);

export function useCart(): CartContextValue {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error('useCart harus digunakan di dalam CartProvider.');
  }
  return context;
}
