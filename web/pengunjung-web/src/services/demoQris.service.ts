import { APP_CONFIG } from '../constants/app.constants';
import { API_ENDPOINTS } from './api/endpoints';

export type DemoWalletSource =
  | 'GOPAY_DEMO'
  | 'DANA_DEMO'
  | 'OVO_DEMO'
  | 'SHOPEEPAY_DEMO'
  | 'QRIS_DEMO';

export interface DemoQrisStatusResponse {
  demoEnabled: boolean;
  provider: string;
  isProductionGateway: boolean;
  label: string;
}

export interface DemoQrisLookupItem {
  ebookId: string;
  title: string;
  author: string;
  unitPrice: number;
}

export interface DemoQrisLookupResult {
  isDemoMode: boolean;
  modeLabel: string;
  merchantName: string;
  paymentId: string;
  orderId: string;
  orderNumber: string;
  externalRef: string | null;
  qrId: string | null;
  provider: string;
  paymentMethod: string;
  amount: number;
  status: 'PENDING' | 'VERIFIED' | 'FAILED' | 'EXPIRED';
  orderStatus: 'PENDING' | 'PAID' | 'FAILED' | 'EXPIRED' | 'CANCELLED';
  expiresAt: string;
  paidAt: string | null;
  transactionCode: string | null;
  items: DemoQrisLookupItem[];
}

export interface DemoQrisPayResult {
  isDemoMode: boolean;
  modeLabel: string;
  processed: boolean;
  idempotentReplay: boolean;
  status: string;
  orderId: string;
  orderNumber: string;
  externalRef: string;
  transactionCode: string;
  amount: number;
  walletSource: DemoWalletSource;
  xenditSimulated: boolean;
  xenditPaymentId: string | null;
  paidAt: string;
  message: string;
}

interface RawApiResponse<T> {
  success?: boolean;
  data?: T;
  message?: string;
  error?: {
    code?: string;
    message?: string;
  };
}

function buildLookupBody(code: string): Record<string, string> {
  const trimmed = code.trim();
  if (trimmed.toUpperCase().startsWith('PAY-')) {
    return { externalRef: trimmed };
  }
  if (trimmed.toUpperCase().startsWith('ORD-')) {
    return { orderNumber: trimmed };
  }
  return { qrString: trimmed };
}

async function requestDemoApi<T>(
  endpoint: string,
  options?: { method?: 'GET' | 'POST'; body?: Record<string, unknown> },
): Promise<T> {
  const response = await fetch(`${APP_CONFIG.API_BASE_URL}${endpoint}`, {
    method: options?.method ?? 'GET',
    cache: 'no-store',
    headers: {
      Accept: 'application/json',
      ...(options?.body ? { 'Content-Type': 'application/json' } : {}),
    },
    body: options?.body ? JSON.stringify(options.body) : undefined,
  });

  const json = (await response.json().catch(() => null)) as RawApiResponse<T> | null;

  if (!response.ok || !json?.success || !json.data) {
    throw new Error(
      json?.error?.message ||
        json?.message ||
        `Gagal menghubungi server backend (HTTP ${response.status})`,
    );
  }

  return json.data;
}

export const demoQrisService = {
  async getStatus(): Promise<DemoQrisStatusResponse> {
    return requestDemoApi<DemoQrisStatusResponse>(API_ENDPOINTS.DEMO_QRIS_STATUS);
  },

  async lookupByScannedCode(code: string): Promise<DemoQrisLookupResult> {
    const trimmed = code.trim();
    if (!trimmed) {
      throw new Error('Kode QRIS atau nomor pesanan tidak boleh kosong.');
    }
    return requestDemoApi<DemoQrisLookupResult>(API_ENDPOINTS.DEMO_QRIS_LOOKUP, {
      method: 'POST',
      body: buildLookupBody(trimmed),
    });
  },

  async payWithDemoWallet(
    code: string,
    walletSource: DemoWalletSource,
  ): Promise<DemoQrisPayResult> {
    const trimmed = code.trim();
    if (!trimmed) {
      throw new Error('Kode QRIS atau referensi pembayaran tidak ditemukan.');
    }
    return requestDemoApi<DemoQrisPayResult>(API_ENDPOINTS.DEMO_QRIS_PAY, {
      method: 'POST',
      body: {
        ...buildLookupBody(trimmed),
        walletSource,
      },
    });
  },
};
