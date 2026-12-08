/* eslint-disable react-refresh/only-export-components */
import React from 'react'
import { LazyMotion, MotionConfig, domAnimation, m } from 'motion/react'

// ── Motion tokens ─────────────────────────────────────────────────────────────
// One rhythm for the whole app: a long, soft deceleration on the way in and a
// quicker exit (~65% of the enter duration).
export const EASE_OUT = [0.16, 1, 0.3, 1]
export const EASE_IN = [0.4, 0, 1, 1]
export const DURATION = { enter: 0.7, small: 0.35, exit: 0.22 }

/**
 * App-wide motion setup.
 * - LazyMotion + domAnimation loads only the animation features we use
 *   (no layout/drag), keeping the bundle light on low-end phones.
 * - reducedMotion="user" turns transform animations off for anyone with
 *   "reduce motion" enabled; content still fades so nothing is hidden.
 */
export const MotionProvider = ({ children }) => (
  <LazyMotion features={domAnimation} strict>
    <MotionConfig reducedMotion="user" transition={{ duration: DURATION.enter, ease: EASE_OUT }}>
      {children}
    </MotionConfig>
  </LazyMotion>
)

const VIEWPORT = { once: true, margin: '0px 0px -12% 0px' }

/** Fades and rises its children into place the first time they scroll into view. */
export const Reveal = ({ as = 'div', delay = 0, y = 28, className, children, ...rest }) => {
  const Tag = m[as]
  return (
    <Tag
      className={className}
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={VIEWPORT}
      transition={{ duration: DURATION.enter, ease: EASE_OUT, delay }}
      {...rest}
    >
      {children}
    </Tag>
  )
}

const staggerParent = (gap, delay) => ({
  hidden: {},
  show: { transition: { staggerChildren: gap, delayChildren: delay } },
})

export const staggerChild = {
  hidden: { opacity: 0, y: 24 },
  show: { opacity: 1, y: 0, transition: { duration: 0.6, ease: EASE_OUT } },
}

/** Container whose <StaggerItem> children enter one after another. */
export const Stagger = ({ as = 'div', gap = 0.06, delay = 0, className, children, onMount = false, ...rest }) => {
  const Tag = m[as]
  const trigger = onMount ? { animate: 'show' } : { whileInView: 'show', viewport: VIEWPORT }
  return (
    <Tag className={className} variants={staggerParent(gap, delay)} initial="hidden" {...trigger} {...rest}>
      {children}
    </Tag>
  )
}

export const StaggerItem = ({ as = 'div', className, children, variants = staggerChild, ...rest }) => {
  const Tag = m[as]
  return (
    <Tag className={className} variants={variants} {...rest}>
      {children}
    </Tag>
  )
}

/**
 * Headline line that slides up from behind a mask — the signature entrance
 * for big condensed titles. Wrap each visual line separately.
 */
export const MaskLine = ({ children, delay = 0, className = '' }) => (
  <span className={`block overflow-hidden pb-[0.08em] ${className}`}>
    <m.span
      className="block"
      initial={{ y: '110%' }}
      animate={{ y: '0%' }}
      transition={{ duration: 0.9, ease: EASE_OUT, delay }}
    >
      {children}
    </m.span>
  </span>
)
