import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, useReducedMotion, type Variants } from 'motion/react';
import type { Order } from '../../../types/order.types';
import { ROUTES } from '../../../constants/routes';
import { orderService } from '../../../services/order.service';
import { formatCurrency } from '../../../utils/formatCurrency';
import { EmptyState } from '../../../components/shared/EmptyState';
import { SimulationBadge } from '../../../components/ui/Badge';
import { Spinner } from '../../../components/ui/Spinner';
import { OrderTable } from '../components/OrderTable';

type HistoryLoadState = 'loading' | 'ready' | 'error';

const riseVariants: Variants = {
  hidden: { opacity: 0, y: 12 },
  visible: {
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.25,
      ease: 'easeOut',
    },
  },
};

export function PurchaseHistoryPage() {
  const navigate = useNavigate();
  const reduceMotion = useReducedMotion();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loadState, setLoadState] = useState<HistoryLoadState>('loading');
  const [reloadKey, setReloadKey] = useState<number>(0);

  useEffect(() => {
    let active = true;

    async function loadOrders() {
      setLoadState('loading');
      try {
        const result = await orderService.getCustomerOrders();
        if (!active) return;
        setOrders(result);
        setLoadState('ready');
      } catch {
        if (active) {
          setLoadState('error');
        }
      }
    }

    void loadOrders();
    return () => {
      active = false;
    };
  }, [reloadKey]);

  const paidOrders = orders.filter((order) => order.paymentStatus === 'paid');
  const pendingOrders = orders.filter((order) => order.paymentStatus === 'pending');
  const totalPaidAmount = paidOrders.reduce((sum, order) => sum + order.totalAmount, 0);
  const hasSimulation = orders.some((order) => order.isSimulation);

  const statusBreakdownParts: string[] = [];
  if (paidOrders.length > 0) statusBreakdownParts.push(`${paidOrders.length} lunas`);
  if (pendingOrders.length > 0) statusBreakdownParts.push(`${pendingOrders.length} menunggu`);
  const otherCount = orders.length - paidOrders.length - pendingOrders.length;
  if (otherCount > 0) statusBreakdownParts.push(`${otherCount} lainnya`);

  return (
    <div className="nb-section" style={{ backgroundColor: 'var(--nb-paper)' }}>
      <div className="nb-container nb-stack-6">
        <motion.header
          className="nb-orders-masthead"
          initial={reduceMotion ? false : 'hidden'}
          animate="visible"
          variants={riseVariants}
        >
          <div className="nb-orders-masthead-lead">
            {loadState === 'ready' && hasSimulation && (
              <div style={{ marginBottom: '10px' }}>
                <SimulationBadge />
              </div>
            )}
            <h1 className="nb-h1 nb-orders-masthead-title">Riwayat Pembelian</h1>
            <p className="nb-body-sm nb-orders-masthead-desc">
              Arsip pesanan, bukti transaksi, dan status pembayaran e-book pada akun Anda.
            </p>
          </div>

          {loadState === 'ready' && orders.length > 0 && (
            <div className="nb-orders-masthead-ledger" aria-label="Ringkasan transaksi akun">
              <div className="nb-orders-ledger-stat">
                <span className="nb-orders-ledger-label">Total pesanan</span>
                <strong className="nb-mono nb-orders-ledger-value">{orders.length}</strong>
                {statusBreakdownParts.length > 0 && (
                  <span className="nb-orders-ledger-sub">
                    {statusBreakdownParts.join(', ')}
                  </span>
                )}
              </div>

              <div className="nb-orders-ledger-stat">
                <span className="nb-orders-ledger-label">Belanja lunas</span>
                <strong className="nb-mono nb-orders-ledger-value">
                  {paidOrders.length > 0 && totalPaidAmount === 0
                    ? 'Gratis'
                    : formatCurrency(totalPaidAmount)}
                </strong>
                <span className="nb-orders-ledger-sub">
                  {paidOrders.length > 0 && totalPaidAmount === 0
                    ? 'E-book gratis (Rp 0)'
                    : `${paidOrders.length} transaksi terverifikasi`}
                </span>
              </div>
            </div>
          )}
        </motion.header>

        {loadState === 'loading' && (
          <Spinner label="Memuat riwayat pembelian Anda..." />
        )}

        {loadState === 'error' && (
          <EmptyState
            tone="pink"
            title="Riwayat pembelian belum bisa dimuat"
            description="Terjadi kendala saat mengambil daftar pesanan akun Anda. Periksa koneksi lalu coba lagi."
            actionLabel="Coba lagi"
            onAction={() => setReloadKey((k) => k + 1)}
          />
        )}

        {loadState === 'ready' && (
          <div>
            {orders.length === 0 ? (
              <EmptyState
                title="Belum ada pesanan e-book"
                description="Pesanan yang Anda buat di katalog akan tercatat di sini beserta rincian pembayarannya."
                actionLabel="Jelajahi katalog e-book"
                onAction={() => navigate(ROUTES.CATALOG)}
              />
            ) : (
              <OrderTable orders={orders} />
            )}
          </div>
        )}
      </div>
    </div>
  );
}
