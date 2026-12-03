import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { BookMarked } from 'lucide-react';
import { motion, useReducedMotion, type Variants } from 'motion/react';
import type { Order, PurchasedBookAccess } from '../../../types/order.types';
import { ROUTES } from '../../../constants/routes';
import { orderService } from '../../../services/order.service';
import { EmptyState } from '../../../components/shared/EmptyState';
import { Badge, SimulationBadge } from '../../../components/ui/Badge';
import { Card } from '../../../components/ui/Card';
import { Spinner } from '../../../components/ui/Spinner';
import { PurchasedBookCard } from '../components/PurchasedBookCard';
import { NonVerifiedOrdersSection } from '../components/NonVerifiedOrdersSection';
import { EbookReaderModal } from '../components/EbookReaderModal';

type LibraryLoadState = 'loading' | 'ready' | 'error';

const containerVariants: Variants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.08,
      delayChildren: 0.04,
    },
  },
};

const riseVariants: Variants = {
  hidden: { opacity: 0, y: 16 },
  visible: {
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.35,
      ease: 'easeOut',
    },
  },
};

const cardItemVariants: Variants = {
  hidden: { opacity: 0, y: 18 },
  visible: {
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.35,
      ease: 'easeOut',
    },
  },
};

export function LibraryPage() {
  const navigate = useNavigate();
  const reduceMotion = useReducedMotion();

  const [libraryItems, setLibraryItems] = useState<PurchasedBookAccess[]>([]);
  const [nonVerifiedOrders, setNonVerifiedOrders] = useState<Order[]>([]);
  const [loadState, setLoadState] = useState<LibraryLoadState>('loading');
  const [reloadKey, setReloadKey] = useState<number>(0);
  const [activeReaderItem, setActiveReaderItem] =
    useState<PurchasedBookAccess | null>(null);

  useEffect(() => {
    let active = true;

    async function loadLibrary() {
      setLoadState('loading');
      try {
        const [authorizedBooks, allOrders] = await Promise.all([
          orderService.getAuthorizedLibrary(),
          orderService.getCustomerOrders(),
        ]);
        if (!active) return;
        setLibraryItems(authorizedBooks);
        setNonVerifiedOrders(
          allOrders.filter((order) => order.paymentStatus !== 'paid'),
        );
        setLoadState('ready');
      } catch {
        if (active) setLoadState('error');
      }
    }

    void loadLibrary();
    return () => {
      active = false;
    };
  }, [reloadKey]);

  return (
    <div className="nb-section" style={{ backgroundColor: 'var(--nb-paper)' }}>
      <div className="nb-container">
        {/* Welcome Header */}
        <motion.div
          initial={reduceMotion ? false : 'hidden'}
          animate="visible"
          variants={riseVariants}
        >
          <Card
            tone="yellow"
            zone="B"
            padding="lg"
            style={{ marginBottom: 'var(--nb-space-6)' }}
          >
            <div className="nb-stack-3">
              <div className="nb-cluster" style={{ gap: '8px' }}>
                {loadState === 'ready' &&
                  libraryItems.some((item) => item.isSimulation) && (
                    <SimulationBadge />
                  )}
                <Badge
                  tone="white"
                  icon={<BookMarked size={14} strokeWidth={2.25} aria-hidden="true" />}
                >
                  Pustaka Digital Pelanggan
                </Badge>
              </div>
              <h1 className="nb-h1">
                Selamat Datang di Pustaka Digital Anda
              </h1>
              <p className="nb-body" style={{ color: 'var(--nb-black)' }}>
                Kelola dan baca koleksi e-book PDF yang pembayarannya telah
                terverifikasi resmi pada akun Anda.
              </p>
            </div>
          </Card>
        </motion.div>

        {loadState === 'loading' && (
          <Spinner label="Memverifikasi hak akses pustaka digital pelanggan..." />
        )}

        {loadState === 'error' && (
          <EmptyState
            tone="pink"
            title="Gagal Memuat Pustaka Digital"
            description="Terjadi kendala saat memeriksa daftar hak akses e-book Anda. Silakan muat ulang halaman."
            actionLabel="Muat Ulang Pustaka"
            onAction={() => setReloadKey((k) => k + 1)}
          />
        )}

        {loadState === 'ready' && (
          <>
            {libraryItems.length === 0 ? (
              <EmptyState
                title="Pustaka digital Anda menunggu buku pertamanya."
                description="Anda belum memiliki e-book dengan pembayaran terverifikasi. Telusuri katalog untuk memilih buku digital pertama Anda."
                actionLabel="Jelajahi E-Book di Katalog"
                onAction={() => navigate(ROUTES.CATALOG)}
              />
            ) : (
              <motion.div
                className="nb-library-grid"
                initial={reduceMotion ? false : 'hidden'}
                animate="visible"
                variants={containerVariants}
              >
                {libraryItems.map((item) => (
                  <motion.div key={item.id} variants={cardItemVariants}>
                    <PurchasedBookCard
                      item={item}
                      onOpenReader={setActiveReaderItem}
                    />
                  </motion.div>
                ))}
              </motion.div>
            )}

            {/* Non-verified Orders Section */}
            <NonVerifiedOrdersSection orders={nonVerifiedOrders} />
          </>
        )}
      </div>

      {/* Reader Modal */}
      <EbookReaderModal
        item={activeReaderItem}
        onClose={() => setActiveReaderItem(null)}
      />
    </div>
  );
}
