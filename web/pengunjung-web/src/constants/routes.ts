export const ROUTES = {
  HOME: '/',
  CATALOG: '/catalog',
  RECOMMENDATIONS: '/recommendations',
  BOOK_DETAIL: (id = ':id') => `/books/${id}`,
  CART: '/cart',
  CHECKOUT: '/checkout',
  LOGIN: '/login',
  REGISTER: '/register',
  LIBRARY: '/library',
  ACCOUNT: '/account',
  ORDERS: '/orders',
  ORDER_DETAIL: (id = ':id') => `/orders/${id}`,
} as const;
