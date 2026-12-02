import type { HTMLAttributes, ReactNode } from 'react';

export type CardTone =
  | 'white'
  | 'paper'
  | 'yellow'
  | 'blue'
  | 'orange'
  | 'green'
  | 'pink'
  | 'muted';

interface CardProps extends HTMLAttributes<HTMLDivElement> {
  tone?: CardTone;
  zone?: 'A' | 'B' | 'C';
  interactive?: boolean;
  padding?: 'sm' | 'md' | 'lg';
  children: ReactNode;
}

const toneColorMap: Record<CardTone, string> = {
  white: 'var(--nb-white)',
  paper: 'var(--nb-paper)',
  yellow: 'var(--nb-yellow)',
  blue: 'var(--nb-blue)',
  orange: 'var(--nb-orange)',
  green: 'var(--nb-green)',
  pink: 'var(--nb-pink)',
  muted: 'var(--nb-muted)',
};

export function Card({
  tone = 'white',
  zone = 'B',
  interactive = false,
  padding = 'md',
  children,
  className = '',
  style,
  ...rest
}: CardProps) {
  const zoneClass =
    zone === 'A'
      ? 'nb-card-zone-a'
      : zone === 'C'
        ? 'nb-card-zone-c'
        : 'nb-card-zone-b';

  const padClass = `nb-card-pad-${padding}`;

  return (
    <div
      className={`nb-card-box ${zoneClass} ${padClass} ${interactive ? 'nb-pressable' : ''} ${className}`.trim()}
      style={{
        backgroundColor: toneColorMap[tone],
        ...style,
      }}
      {...rest}
    >
      {children}
    </div>
  );
}
