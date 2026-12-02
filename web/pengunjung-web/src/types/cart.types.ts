import type { Book } from './book.types';

export interface CartItem {
  bookId: string;
  title: string;
  author: string;
  categoryId: string;
  categoryName: string;
  price: number;
  originalPrice?: number;
  coverImage?: string;
  coverAccent: Book['coverAccent'];
  coverCode: string;
  pageCount?: number;
  rating?: number;
  formats?: string[];
  isSelected: boolean;
  addedAt: string;
  isSimulation: boolean;
}

export interface CartActionResult {
  added: boolean;
  alreadyExists: boolean;
  requiresAuth?: boolean;
  item: CartItem | null;
}

export interface CartToastItem {
  id: string;
  message: string;
  tone: 'yellow' | 'green' | 'pink' | 'lavender';
  showCartLink?: boolean;
  showCheckoutLink?: boolean;
}
