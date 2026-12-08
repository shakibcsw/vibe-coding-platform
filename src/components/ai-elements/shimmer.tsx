'use client';

import { cn } from '@/lib/utils';
import { motion } from 'motion/react';
import { type CSSProperties, type ElementType, type JSX, memo, useMemo } from 'react';

export type TextShimmerProps = {
  children: string;
  as?: ElementType;
  className?: string;
  duration?: number;
  spread?: number;
};

const motionCache = new Map<any, any>();

const getMotionComponent = (Component: ElementType) => {
  if (!motionCache.has(Component)) {
    motionCache.set(Component, motion.create(Component as keyof JSX.IntrinsicElements));
  }
  return motionCache.get(Component);
};

const ShimmerComponent = ({
  children,
  as: Component = 'p',
  className,
  duration = 2,
  spread = 2,
}: TextShimmerProps) => {
  const MotionComponent = useMemo(() => getMotionComponent(Component), [Component]);

  const dynamicSpread = useMemo(() => (children?.length ?? 0) * spread, [children, spread]);

  return (
    // eslint-disable-next-line react-hooks/static-components
    <MotionComponent
      initial={{ backgroundPosition: '-120% center' }}
      animate={{ backgroundPosition: '120% center' }}
      className={cn(
        'relative inline-block bg-[length:250%_100%,auto] bg-clip-text text-transparent',
        '[background-repeat:no-repeat,padding-box] [--bg:linear-gradient(90deg,#0000_calc(50%-var(--spread)),#3b82f6,#0000_calc(50%+var(--spread)))]',
        className,
      )}
      style={
        {
          '--spread': `${dynamicSpread}px`,
          backgroundImage:
            'var(--bg), linear-gradient(var(--color-muted-foreground), var(--color-muted-foreground))',
        } as CSSProperties
      }
      transition={{
        repeat: Number.POSITIVE_INFINITY,
        duration,
        ease: 'linear',
      }}
    >
      {children}
    </MotionComponent>
  );
};

export const Shimmer = memo(ShimmerComponent);
