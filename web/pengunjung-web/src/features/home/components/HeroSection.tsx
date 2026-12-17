import {
  Award,
  CheckCircle2,
  FileText,
  Lock,
  ShieldCheck,
} from 'lucide-react';
import { motion, useReducedMotion, type Variants } from 'motion/react';
import { useAuth } from '../../auth/hooks/useAuth';
import { Badge, SimulationBadge } from '../../../components/ui/Badge';
import { AnimatedSpiralCanvas } from '../../../components/background/AnimatedSpiralCanvas';
import { usePageTransition } from '../../../components/transition';
import { HERO_CONTENT } from '../constants/heroContent';

// Motion terorkestrasi hero zona A (design.md bagian 13: maks 500ms, presisi mekanis)
const heroContainerVariants: Variants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.08,
      delayChildren: 0.04,
    },
  },
};

const badgeClusterVariants: Variants = {
  hidden: { opacity: 0, y: -10 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.35, ease: 'easeOut' },
  },
};

const headlineContainerVariants: Variants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.1,
    },
  },
};

const headlineLineVariants: Variants = {
  hidden: { opacity: 0, y: 16 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.4, ease: 'easeOut' },
  },
};

const descriptionVariants: Variants = {
  hidden: { opacity: 0, y: 12 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.35, ease: 'easeOut' },
  },
};

const trustBarVariants: Variants = {
  hidden: { opacity: 0, y: 10 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.3, ease: 'easeOut' },
  },
};

export function HeroSection() {
  const { customer, isAuthenticated, showSimulationUi } = useAuth();
  const { isIntroActive } = usePageTransition();
  const reduceMotion = useReducedMotion();

  return (
    <section className="nb-hero-editorial-section" aria-label="Hero Beranda BUKU KITA">
      {/* Pola Latar Geometris Neubrutalist Grid 32px (design.md bagian 4) */}
      <div className="nb-hero-grid-pattern" aria-hidden="true" />

      {/* Animated Spiral Canvas Background (mulai dari awal setelah intro selesai) */}
      <AnimatedSpiralCanvas paused={isIntroActive} />

      <motion.div
        className="nb-hero-editorial-container"
        initial={reduceMotion ? false : 'hidden'}
        animate="visible"
        variants={heroContainerVariants}
      >
        {/* 1. Header Badges: Status Platform & Autentikasi (design.md bagian 2.1 & 5.4) */}
        <motion.div className="nb-hero-badge-cluster" variants={badgeClusterVariants}>
          {showSimulationUi && <SimulationBadge />}
          <Badge tone="yellow">
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
              <Award size={14} strokeWidth={2.5} aria-hidden="true" />
              {HERO_CONTENT.primaryBadge}
            </span>
          </Badge>
          {isAuthenticated ? (
            <Badge tone="green">
              <span>
                {HERO_CONTENT.activeSessionBadgePrefix}
                {customer?.fullName ?? HERO_CONTENT.defaultCustomerName}
              </span>
            </Badge>
          ) : (
            <Badge tone="blue">
              <span>{HERO_CONTENT.guestBadge}</span>
            </Badge>
          )}
        </motion.div>

        {/* 2. Headline Display Neubrutalist (Syne 800, Blok Aksen Miring nb-yellow di Zona A) */}
        <motion.h1
          className="nb-hero-editorial-title"
          variants={headlineContainerVariants}
        >
          {HERO_CONTENT.headlineLines.map((line) => (
            <motion.span
              key={line}
              className="nb-hero-title-line"
              variants={headlineLineVariants}
            >
              {line}
            </motion.span>
          ))}
        </motion.h1>

        {/* 3. Deskripsi Singkat: Max Width Terukur & Tipografi Inter Nyaman Dibaca */}
        <motion.p className="nb-hero-editorial-description" variants={descriptionVariants}>
          {HERO_CONTENT.description}
        </motion.p>

        {/* 4. Bar Nilai & Jaminan Layanan (Space Mono, border-thin 2px) */}
        <motion.div className="nb-hero-trust-bar" variants={trustBarVariants}>
          <div className="nb-hero-trust-item">
            <FileText size={15} strokeWidth={2.5} aria-hidden="true" />
            <span>{HERO_CONTENT.trustItems[0]}</span>
          </div>
          <span className="nb-hero-trust-divider" aria-hidden="true">•</span>
          <div className="nb-hero-trust-item">
            <Lock size={15} strokeWidth={2.5} aria-hidden="true" />
            <span>{HERO_CONTENT.trustItems[1]}</span>
          </div>
          <span className="nb-hero-trust-divider" aria-hidden="true">•</span>
          <div className="nb-hero-trust-item">
            <CheckCircle2 size={15} strokeWidth={2.5} aria-hidden="true" />
            <span>{HERO_CONTENT.trustItems[2]}</span>
          </div>
          <span className="nb-hero-trust-divider" aria-hidden="true">•</span>
          <div className="nb-hero-trust-item">
            <ShieldCheck size={15} strokeWidth={2.5} aria-hidden="true" />
            <span>{HERO_CONTENT.trustItems[3]}</span>
          </div>
        </motion.div>
      </motion.div>
    </section>
  );
}
