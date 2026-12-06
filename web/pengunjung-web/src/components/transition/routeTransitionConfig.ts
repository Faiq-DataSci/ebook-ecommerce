import { ROUTES } from '../../constants/routes';

export interface RouteTransitionMeta {
  headline: string;
  lines: readonly string[];
}

export const CORE_ROUTE_TRANSITIONS = {
  home: {
    headline: 'WELCOME TO YOUR DIGITAL LIBRARY',
    lines: ['WELCOME TO', 'YOUR DIGITAL', 'LIBRARY'],
  },
  catalog: {
    headline: 'EXPLORE THE COLLECTION',
    lines: ['EXPLORE THE', 'COLLECTION'],
  },
  categories: {
    headline: 'FIND YOUR NEXT READ',
    lines: ['FIND YOUR', 'NEXT READ'],
  },
  recommendations: {
    headline: 'DISCOVER YOUR NEXT BOOK',
    lines: ['DISCOVER YOUR', 'NEXT BOOK'],
  },
  about: {
    headline: 'A WORLD OF STORIES',
    lines: ['A WORLD', 'OF STORIES'],
  },
} as const satisfies Record<string, RouteTransitionMeta>;

const SECONDARY_ROUTE_TRANSITIONS: Record<string, RouteTransitionMeta> = {
  bookDetail: {
    headline: 'INSIDE THIS EDITION',
    lines: ['INSIDE THIS', 'EDITION'],
  },
  library: {
    headline: 'YOUR PERSONAL BOOKSHELF',
    lines: ['YOUR PERSONAL', 'BOOKSHELF'],
  },
  cart: {
    headline: 'YOUR READING CART',
    lines: ['YOUR READING', 'CART'],
  },
  checkout: {
    headline: 'COMPLETE YOUR ORDER',
    lines: ['COMPLETE', 'YOUR ORDER'],
  },
  orders: {
    headline: 'YOUR ORDER ARCHIVE',
    lines: ['YOUR ORDER', 'ARCHIVE'],
  },
  orderDetail: {
    headline: 'TRANSACTION RECEIPT',
    lines: ['TRANSACTION', 'RECEIPT'],
  },
  account: {
    headline: 'YOUR READER PROFILE',
    lines: ['YOUR READER', 'PROFILE'],
  },
  login: {
    headline: 'SIGN IN TO READ',
    lines: ['SIGN IN', 'TO READ'],
  },
  register: {
    headline: 'JOIN THE LIBRARY',
    lines: ['JOIN THE', 'LIBRARY'],
  },
  demoQris: {
    headline: 'SCAN QRIS PAYMENT',
    lines: ['SCAN QRIS', 'PAYMENT'],
  },
  fallback: {
    headline: 'BUKU KITA DIGITAL LIBRARY',
    lines: ['BUKU KITA', 'DIGITAL LIBRARY'],
  },
};

export interface TransitionLocationLike {
  pathname: string;
  search?: string;
  hash?: string;
}

function normalizePathname(pathname: string): string {
  if (!pathname || pathname === '/') {
    return '/';
  }
  return pathname.replace(/\/+$/, '') || '/';
}

export function resolveRouteTransitionMeta(
  target: TransitionLocationLike,
): RouteTransitionMeta {
  const pathname = normalizePathname(target.pathname);
  const searchParams = new URLSearchParams(target.search ?? '');
  const hash = (target.hash ?? '').toLowerCase();

  if (pathname === '/about' || hash === '#tentang-toko') {
    return CORE_ROUTE_TRANSITIONS.about;
  }

  if (
    pathname === '/categories' ||
    hash === '#kategori-buku' ||
    (pathname === ROUTES.CATALOG && searchParams.has('category'))
  ) {
    return CORE_ROUTE_TRANSITIONS.categories;
  }

  if (pathname === ROUTES.HOME) {
    return CORE_ROUTE_TRANSITIONS.home;
  }

  if (pathname === ROUTES.CATALOG || pathname.startsWith(`${ROUTES.CATALOG}/`)) {
    return CORE_ROUTE_TRANSITIONS.catalog;
  }

  if (
    pathname === ROUTES.RECOMMENDATIONS ||
    pathname.startsWith(`${ROUTES.RECOMMENDATIONS}/`)
  ) {
    return CORE_ROUTE_TRANSITIONS.recommendations;
  }

  if (pathname.startsWith('/books/')) {
    return SECONDARY_ROUTE_TRANSITIONS.bookDetail;
  }

  if (pathname === ROUTES.LIBRARY || pathname.startsWith(`${ROUTES.LIBRARY}/`)) {
    return SECONDARY_ROUTE_TRANSITIONS.library;
  }

  if (pathname === ROUTES.CART) {
    return SECONDARY_ROUTE_TRANSITIONS.cart;
  }

  if (pathname === ROUTES.CHECKOUT) {
    return SECONDARY_ROUTE_TRANSITIONS.checkout;
  }

  if (pathname.startsWith(`${ROUTES.ORDERS}/`)) {
    return SECONDARY_ROUTE_TRANSITIONS.orderDetail;
  }

  if (pathname === ROUTES.ORDERS) {
    return SECONDARY_ROUTE_TRANSITIONS.orders;
  }

  if (pathname === ROUTES.ACCOUNT) {
    return SECONDARY_ROUTE_TRANSITIONS.account;
  }

  if (pathname === ROUTES.LOGIN) {
    return SECONDARY_ROUTE_TRANSITIONS.login;
  }

  if (pathname === ROUTES.REGISTER) {
    return SECONDARY_ROUTE_TRANSITIONS.register;
  }

  if (pathname === ROUTES.DEMO_QRIS_SCANNER) {
    return SECONDARY_ROUTE_TRANSITIONS.demoQris;
  }

  return SECONDARY_ROUTE_TRANSITIONS.fallback;
}
