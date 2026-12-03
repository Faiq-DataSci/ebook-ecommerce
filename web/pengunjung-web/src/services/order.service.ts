import {
  INITIAL_MOCK_ORDERS,
  INITIAL_PURCHASED_LIBRARY,
  MOCK_BOOKS,
} from '../data/mock-books';
import type { Book } from '../types/book.types';
import type {
  Order,
  OrderItemSnapshot,
  PurchasedBookAccess,
  QrisPayload,
} from '../types/order.types';
import { fetchAuthenticatedApi, getStoredAccessToken } from './api/apiClient';
import { API_ENDPOINTS } from './api/endpoints';

const ORDERS_STORAGE_KEY = 'ebook_store_sim_orders';
const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const ORDER_ACCENTS: Order['bookCoverAccent'][] = [
  'blue',
  'yellow',
  'green',
  'orange',
  'pink',
];

interface RawBackendPayment {
  id: string;
  provider?: string;
  paymentMethod?: string;
  amount?: string | number;
  status?: string;
  externalRef?: string | null;
  qrPayload?: QrisPayload | null;
  expiresAt?: string | null;
  paidAt?: string | null;
}

interface RawBackendOrderItem {
  ebookId: string;
  unitPrice?: string | number;
  ebook?: {
    id: string;
    title: string;
    author: string;
    coverUrl?: string | null;
    category?: { name: string; slug?: string } | null;
  };
}

interface RawBackendOrder {
  id: string;
  orderNumber: string;
  userId?: string;
  totalAmount: string | number;
  status: 'PENDING' | 'PAID' | 'FAILED' | 'EXPIRED' | 'CANCELLED';
  expiresAt: string;
  createdAt: string;
  items?: RawBackendOrderItem[];
  payments?: RawBackendPayment[];
}

function accentFromSeed(seed: string): Order['bookCoverAccent'] {
  let hash = 0;
  for (let i = 0; i < seed.length; i += 1) {
    hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  }
  return ORDER_ACCENTS[hash % ORDER_ACCENTS.length];
}

function mapBackendOrderItem(
  rawItem: RawBackendOrderItem,
  index: number,
): OrderItemSnapshot {
  const slugPrefix = (rawItem.ebook?.category?.slug || 'EBK')
    .replace(/[^a-zA-Z0-9]/g, '')
    .slice(0, 3)
    .toUpperCase();

  return {
    ebookId: rawItem.ebookId,
    title: rawItem.ebook?.title ?? 'E-Book Digital',
    author: rawItem.ebook?.author ?? 'Penulis',
    categoryName: rawItem.ebook?.category?.name ?? 'Umum',
    unitPrice: Number(rawItem.unitPrice ?? 0),
    coverAccent: accentFromSeed(rawItem.ebookId || String(index)),
    coverCode: `${slugPrefix || 'EBK'}-${String(index + 1).padStart(2, '0')}`,
    coverImage: rawItem.ebook?.coverUrl ?? undefined,
  };
}

function mapBackendOrder(
  raw: RawBackendOrder,
  explicitPayment?: RawBackendPayment,
): Order {
  const mappedItems: OrderItemSnapshot[] =
    raw.items && raw.items.length > 0
      ? raw.items.map((item, idx) => mapBackendOrderItem(item, idx))
      : [
          {
            ebookId: 'unknown',
            title: 'E-Book Digital',
            author: 'Penulis',
            categoryName: 'Umum',
            unitPrice: Number(raw.totalAmount ?? 0),
            coverAccent: 'blue',
            coverCode: 'EBK-01',
          },
        ];

  const firstItem = mappedItems[0];
  const latestPayment = explicitPayment ?? raw.payments?.[0];
  const paymentStatus: Order['paymentStatus'] =
    raw.status === 'PAID'
      ? 'paid'
      : raw.status === 'PENDING'
        ? 'pending'
        : raw.status === 'EXPIRED'
          ? 'expired'
          : 'failed';
  const orderStatus: Order['orderStatus'] =
    raw.status === 'PAID'
      ? 'completed'
      : raw.status === 'PENDING'
        ? 'pending'
        : 'cancelled';

  const isFreeOrder = Number(raw.totalAmount ?? 0) <= 0;
  const paymentProvider = latestPayment?.provider ?? (isFreeOrder ? 'free' : 'xendit');
  const paymentMethod = latestPayment?.paymentMethod ?? (isFreeOrder ? 'FREE' : 'QRIS');

  const verificationNote =
    raw.status === 'PAID'
      ? paymentMethod.toUpperCase() === 'FREE'
        ? 'E-book gratis berhasil diklaim dan hak akses baca PDF telah diaktifkan di Pustaka Saya.'
        : 'Pembayaran QRIS terverifikasi otomatis oleh backend melalui webhook.'
      : raw.status === 'CANCELLED'
        ? 'Pesanan dibatalkan sebelum pembayaran selesai. Tidak ada hak akses e-book yang diberikan.'
        : raw.status === 'EXPIRED'
          ? 'Batas waktu pembayaran berakhir sebelum verifikasi diterima.'
          : raw.status === 'FAILED'
            ? 'Pembayaran gagal diverifikasi oleh sistem.'
            : 'Scan kode QRIS dinamis sebelum batas waktu berakhir. Status akan terverifikasi otomatis melalui webhook.';

  return {
    id: raw.id,
    orderNumber: raw.orderNumber,
    customerId: raw.userId ?? 'customer',
    bookId: firstItem.ebookId,
    bookTitle: firstItem.title,
    bookAuthor: firstItem.author,
    bookCategory: firstItem.categoryName,
    bookCoverAccent: firstItem.coverAccent,
    bookCoverCode: firstItem.coverCode,
    items: mappedItems,
    orderDate: raw.createdAt,
    expiresAt: latestPayment?.expiresAt ?? raw.expiresAt,
    totalAmount: Number(raw.totalAmount ?? 0),
    paymentStatus,
    orderStatus,
    transactionReference: latestPayment?.externalRef ?? undefined,
    paymentProvider,
    paymentMethod,
    qrPayload: latestPayment?.qrPayload ?? null,
    paymentConfigurationNote:
      paymentMethod.toUpperCase() === 'QRIS'
        ? `QRIS Dinamis via ${paymentProvider.toUpperCase()} (terhubung ke backend REST API).`
        : 'Diproses melalui backend REST API resmi.',
    verificationNote,
    isSimulation: false,
  };
}

function buildSimulatedQrisPayload(
  orderNumber: string,
  amount: number,
  expiresAt: string,
): QrisPayload {
  const cleanAmount = String(Math.max(0, Math.round(amount)));
  const amountTag = `54${String(cleanAmount.length).padStart(2, '0')}${cleanAmount}`;
  const cleanOrder = orderNumber.replace(/[^A-Za-z0-9-]/g, '').slice(0, 25);
  const refSub = `01${String(cleanOrder.length).padStart(2, '0')}${cleanOrder}`;
  const refTag = `62${String(refSub.length).padStart(2, '0')}${refSub}`;
  const qrString = `00020101021226580016ID.CO.BUKUKITA.SIM00118DATA-SIMULASI-QRIS0303UMI520459425303360${amountTag}5802ID5918BUKU KITA SIMULASI6007JAKARTA${refTag}6304SIM1`;

  return {
    qrId: `qr-sim-${cleanOrder.toLowerCase()}`,
    qrString,
    amount: Math.max(0, Math.round(amount)),
    currency: 'IDR',
    expiresAt,
  };
}

function normalizeStoredOrder(order: Order): Order {
  const items: OrderItemSnapshot[] =
    Array.isArray(order.items) && order.items.length > 0
      ? order.items.map((item) => {
          if (item.coverImage) return item;
          const fallbackMock = MOCK_BOOKS.find((b) => b.id === item.ebookId);
          return fallbackMock?.coverImage
            ? { ...item, coverImage: fallbackMock.coverImage }
            : item;
        })
      : [
          {
            ebookId: order.bookId,
            title: order.bookTitle,
            author: order.bookAuthor,
            categoryName: order.bookCategory,
            unitPrice: order.totalAmount,
            coverAccent: order.bookCoverAccent,
            coverCode: order.bookCoverCode,
            coverImage: MOCK_BOOKS.find((b) => b.id === order.bookId)?.coverImage,
          },
        ];

  const qrPayload =
    order.qrPayload ??
    (order.paymentStatus === 'pending'
      ? buildSimulatedQrisPayload(
          order.orderNumber,
          order.totalAmount,
          order.expiresAt,
        )
      : null);

  return {
    ...order,
    items,
    paymentProvider: order.paymentProvider ?? 'xendit',
    paymentMethod: order.paymentMethod ?? 'QRIS',
    qrPayload,
  };
}

function readStoredOrders(): Order[] {
  try {
    const raw = window.localStorage.getItem(ORDERS_STORAGE_KEY);
    if (!raw) return INITIAL_MOCK_ORDERS.map(normalizeStoredOrder);
    const parsed = JSON.parse(raw) as Order[];
    return Array.isArray(parsed) && parsed.length > 0
      ? parsed.map(normalizeStoredOrder)
      : INITIAL_MOCK_ORDERS.map(normalizeStoredOrder);
  } catch {
    return INITIAL_MOCK_ORDERS.map(normalizeStoredOrder);
  }
}

export function orderContainsBook(order: Order, bookId: string): boolean {
  if (order.bookId === bookId) return true;
  return order.items?.some((item) => item.ebookId === bookId) ?? false;
}

export function getOrderItems(order: Order): OrderItemSnapshot[] {
  if (Array.isArray(order.items) && order.items.length > 0) {
    return order.items;
  }
  return [
    {
      ebookId: order.bookId,
      title: order.bookTitle,
      author: order.bookAuthor,
      categoryName: order.bookCategory,
      unitPrice: order.totalAmount,
      coverAccent: order.bookCoverAccent,
      coverCode: order.bookCoverCode,
    },
  ];
}

export const orderService = {
  async getCustomerOrders(): Promise<Order[]> {
    if (getStoredAccessToken()) {
      try {
        const res = await fetchAuthenticatedApi<RawBackendOrder[]>(
          `${API_ENDPOINTS.ORDERS_ME}?page=1&limit=50`,
        );
        if (res.ok && Array.isArray(res.body?.data)) {
          return res.body.data.map((item) => mapBackendOrder(item));
        }
      } catch {
        // Fallback ke DATA SIMULASI bila backend offline
      }
    }
    return readStoredOrders();
  },

  async getOrderById(orderId: string): Promise<Order | null> {
    if (getStoredAccessToken() && UUID_REGEX.test(orderId)) {
      try {
        const res = await fetchAuthenticatedApi<RawBackendOrder>(
          API_ENDPOINTS.ORDER_BY_ID(orderId),
        );
        if (res.ok && res.body?.data) {
          return mapBackendOrder(res.body.data);
        }
        if (res.status === 404 || res.status === 403) return null;
      } catch {
        // Fallback ke DATA SIMULASI bila backend offline
      }
    }
    const orders = readStoredOrders();
    return orders.find((order) => order.id === orderId) ?? null;
  },

  async getSignedAccessUrl(
    bookId: string,
  ): Promise<{ signedUrl: string; expiresIn: number } | null> {
    if (!getStoredAccessToken() || !UUID_REGEX.test(bookId)) return null;
    try {
      const res = await fetchAuthenticatedApi<{
        signedUrl: string;
        expiresIn?: number;
        expiresInSeconds?: number;
      }>(API_ENDPOINTS.BOOK_ACCESS_URL(bookId));
      if (res.ok && res.body?.data?.signedUrl) {
        return {
          signedUrl: res.body.data.signedUrl,
          expiresIn:
            res.body.data.expiresIn ?? res.body.data.expiresInSeconds ?? 60,
        };
      }
    } catch {
      return null;
    }
    return null;
  },

  async createOrder(
    ebookIds: string[],
    customerId: string,
    booksSnapshot: Array<
      Pick<
        Book,
        | 'id'
        | 'title'
        | 'author'
        | 'categoryName'
        | 'price'
        | 'coverAccent'
        | 'coverCode'
        | 'coverImage'
      >
    > = [],
  ): Promise<Order> {
    const uniqueIds = Array.from(
      new Set(ebookIds.map((id) => id.trim()).filter(Boolean)),
    );
    if (uniqueIds.length === 0) {
      throw new Error('Pilih minimal satu e-book untuk membuat pesanan.');
    }

    const canUseBackend =
      Boolean(getStoredAccessToken()) &&
      uniqueIds.every((id) => UUID_REGEX.test(id));

    if (canUseBackend) {
      try {
        const res = await fetchAuthenticatedApi<{
          order: RawBackendOrder;
          payment?: RawBackendPayment;
        }>(API_ENDPOINTS.ORDERS, {
          method: 'POST',
          body: { ebookIds: uniqueIds },
          timeoutMs: 10000,
        });

        if (res.ok && res.body?.data?.order) {
          return mapBackendOrder(res.body.data.order, res.body.data.payment);
        }

        const serverMessage =
          res.body?.error?.message ||
          res.body?.message ||
          (res.status === 409
            ? 'Satu atau lebih e-book pada pesanan ini sudah Anda miliki.'
            : res.status === 401
              ? 'Sesi autentikasi berakhir. Silakan masuk ulang.'
              : `Gagal membuat pesanan pada backend (HTTP ${res.status}).`);
        throw new Error(serverMessage);
      } catch (err) {
        const isNetworkError =
          err instanceof TypeError ||
          (err instanceof DOMException && err.name === 'AbortError');
        if (!isNetworkError) {
          throw err;
        }
        // Backend tidak terjangkau -> lanjut ke fallback DATA SIMULASI
      }
    }

    const snapshotMap = new Map(booksSnapshot.map((b) => [b.id, b]));
    const resolvedItems: OrderItemSnapshot[] = [];

    for (const id of uniqueIds) {
      const fromSnapshot = snapshotMap.get(id);
      const fromMock = MOCK_BOOKS.find((item) => item.id === id);
      const source = fromSnapshot ?? fromMock;
      if (!source) {
        throw new Error(
          `E-book dengan ID "${id}" tidak ditemukan di katalog aktif.`,
        );
      }
      resolvedItems.push({
        ebookId: source.id,
        title: source.title,
        author: source.author,
        categoryName: source.categoryName,
        unitPrice: source.price,
        coverAccent: source.coverAccent,
        coverCode: source.coverCode,
        coverImage: source.coverImage,
      });
    }

    const existingOrders = readStoredOrders();
    const ownedBookTitles = resolvedItems
      .filter((item) =>
        existingOrders.some(
          (ord) =>
            ord.paymentStatus === 'paid' &&
            ord.orderStatus === 'completed' &&
            orderContainsBook(ord, item.ebookId),
        ),
      )
      .map((item) => item.title);

    if (ownedBookTitles.length > 0) {
      throw new Error(
        `Anda sudah memiliki hak akses untuk: ${ownedBookTitles.join(', ')}. Hapus judul tersebut dari keranjang sebelum melanjutkan checkout.`,
      );
    }

    const now = new Date();
    const expires = new Date(now.getTime() + 24 * 60 * 60 * 1000);
    const sequence = 1000 + existingOrders.length + 1;
    const totalAmount = resolvedItems.reduce(
      (sum, item) => sum + item.unitPrice,
      0,
    );
    const firstItem = resolvedItems[0];

    const orderNumber = `ORD-20261202-${sequence}`;
    const expiresAtIso = expires.toISOString();

    const newOrder: Order = {
      id: `ord-sim-${sequence}`,
      orderNumber,
      customerId,
      bookId: firstItem.ebookId,
      bookTitle: firstItem.title,
      bookAuthor: firstItem.author,
      bookCategory: firstItem.categoryName,
      bookCoverAccent: firstItem.coverAccent,
      bookCoverCode: firstItem.coverCode,
      items: resolvedItems,
      orderDate: now.toISOString(),
      expiresAt: expiresAtIso,
      totalAmount,
      paymentStatus: 'pending',
      orderStatus: 'pending',
      transactionReference: `TRX-SIM-${sequence}`,
      paymentProvider: 'xendit',
      paymentMethod: 'QRIS',
      qrPayload: buildSimulatedQrisPayload(orderNumber, totalAmount, expiresAtIso),
      paymentConfigurationNote:
        'DATA SIMULASI: Kode QRIS di atas adalah pratinjau simulasi lokal. Pembayaran QRIS Dinamis Xendit aktif otomatis saat backend REST API dan sesi Supabase terhubung.',
      verificationNote:
        'DATA SIMULASI: Pesanan baru dibuat dalam status menunggu pembayaran. Hak akses baca e-book tetap terkunci sebelum verifikasi webhook diterima dari backend.',
      isSimulation: true,
    };

    const updated = [newOrder, ...existingOrders];
    window.localStorage.setItem(ORDERS_STORAGE_KEY, JSON.stringify(updated));
    return newOrder;
  },

  async createSimulatedOrder(
    bookId: string,
    customerId: string,
  ): Promise<Order> {
    return orderService.createOrder([bookId], customerId);
  },

  async cancelOrder(orderId: string): Promise<Order> {
    if (getStoredAccessToken() && UUID_REGEX.test(orderId)) {
      try {
        const res = await fetchAuthenticatedApi<RawBackendOrder>(
          API_ENDPOINTS.ORDER_CANCEL(orderId),
          { method: 'POST', timeoutMs: 8000 },
        );
        if (res.ok && res.body?.data) {
          return mapBackendOrder(res.body.data);
        }
        throw new Error(
          res.body?.error?.message ||
            res.body?.message ||
            'Pesanan tidak dapat dibatalkan karena status sudah berubah.',
        );
      } catch (err) {
        if (
          !(err instanceof TypeError) &&
          !(err instanceof DOMException && err.name === 'AbortError')
        ) {
          throw err;
        }
      }
    }

    const existingOrders = readStoredOrders();
    const targetIndex = existingOrders.findIndex((ord) => ord.id === orderId);
    if (targetIndex === -1) {
      throw new Error('Pesanan tidak ditemukan pada riwayat akun Anda.');
    }

    const target = existingOrders[targetIndex];
    if (target.paymentStatus !== 'pending' || target.orderStatus !== 'pending') {
      throw new Error(
        'Hanya pesanan dengan status menunggu pembayaran yang dapat dibatalkan.',
      );
    }

    const cancelledOrder: Order = {
      ...target,
      paymentStatus: 'failed',
      orderStatus: 'cancelled',
      verificationNote:
        'DATA SIMULASI: Pesanan dibatalkan oleh pelanggan sebelum pembayaran diverifikasi. Tidak ada hak akses e-book yang diberikan.',
    };

    const updated = [...existingOrders];
    updated[targetIndex] = cancelledOrder;
    window.localStorage.setItem(ORDERS_STORAGE_KEY, JSON.stringify(updated));
    return cancelledOrder;
  },

  async getAuthorizedLibrary(): Promise<PurchasedBookAccess[]> {
    const orders = await orderService.getCustomerOrders();
    const paidOrders = orders.filter(
      (order) =>
        order.paymentStatus === 'paid' && order.orderStatus === 'completed',
    );

    const seenBookIds = new Set<string>();
    const accesses: PurchasedBookAccess[] = [];

    for (const order of paidOrders) {
      const items = getOrderItems(order);
      for (const item of items) {
        if (seenBookIds.has(item.ebookId)) continue;
        seenBookIds.add(item.ebookId);

        const existingAccess = INITIAL_PURCHASED_LIBRARY.find(
          (entry) => entry.bookId === item.ebookId,
        );
        const mockBook = MOCK_BOOKS.find((b) => b.id === item.ebookId);
        const resolvedCoverImage =
          item.coverImage || existingAccess?.coverImage || mockBook?.coverImage;

        if (existingAccess && order.isSimulation) {
          accesses.push({
            ...existingAccess,
            coverImage: resolvedCoverImage,
          });
          continue;
        }

        accesses.push({
          id: `acc-${order.id}-${item.ebookId}`,
          customerId: order.customerId,
          bookId: item.ebookId,
          orderId: order.id,
          orderNumber: order.orderNumber,
          title: item.title,
          author: item.author,
          categoryName: item.categoryName,
          coverAccent: item.coverAccent,
          coverCode: item.coverCode,
          coverImage: resolvedCoverImage,
          purchaseDate: order.orderDate,
          paymentStatus: 'paid',
          accessStatus: 'granted',
          previewExcerpt:
            mockBook?.description ??
            'Hak akses baca e-book aktif karena pembayaran telah terverifikasi.',
          isSimulation: order.isSimulation,
        });
      }
    }

    return accesses;
  },

  resetSimulatedOrders(): Order[] {
    window.localStorage.removeItem(ORDERS_STORAGE_KEY);
    return INITIAL_MOCK_ORDERS.map(normalizeStoredOrder);
  },
};
