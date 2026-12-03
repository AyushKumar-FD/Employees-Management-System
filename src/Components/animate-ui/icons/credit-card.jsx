'use client';;
import * as React from 'react';
import { motion } from 'motion/react';

import { getVariants, useAnimateIconContext, IconWrapper } from '@animate-ui/react/icons';

const animations = {
  default: {
    card: {
      initial: { transform: 'rotate3d(0, 1, 0, 0deg)', perspective: 600 },
      animate: {
        transform: 'rotate3d(0, 1, 0, 360deg)',
        perspective: 600,
        transition: { ease: 'easeInOut', duration: 0.7 },
      },
    }
  }
};

function IconComponent({
  size,
  ...props
}) {
  const { controls } = useAnimateIconContext();
  const variants = getVariants(animations);

  return (
    <motion.svg
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      {...props}
    >
      <motion.g variants={variants.card} initial="initial" animate={controls}>
        <rect width={20} height={14} x={2} y={5} rx={2} />
        <line x1={2} x2={22} y1={10} y2={10} />
        <path d="M6 14h2" />
      </motion.g>
    </motion.svg>
  );
}

function CreditCard(props) {
  return <IconWrapper icon={IconComponent} {...props} />;
}

export { animations, CreditCard, CreditCard as CreditCardIcon };
