import React, { useEffect, useId } from 'react'
import { AnimatePresence, m } from 'motion/react'
import { IconX } from '@tabler/icons-react'
import { EASE_OUT } from './motion'

export const Modal = ({
  isOpen,
  onClose,
  title,
  children,
  footer,
  className = '',
}) => {
  const titleId = useId()

  useEffect(() => {
    if (!isOpen) return
    document.body.style.overflow = 'hidden'
    const onKey = (e) => { if (e.key === 'Escape') onClose?.() }
    window.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = 'unset'
      window.removeEventListener('keydown', onKey)
    }
  }, [isOpen, onClose])

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4">
          {/* Backdrop */}
          <m.div
            className="fixed inset-0 bg-navy/50 backdrop-blur-sm"
            onClick={onClose}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, transition: { duration: 0.18 } }}
            transition={{ duration: 0.25 }}
            aria-hidden="true"
          />

          {/* Dialog — rises as a sheet on phones, scales in on larger screens */}
          <m.div
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
            className={`relative bg-white rounded-t-2xl sm:rounded-xl shadow-lg border border-slate-100 max-w-lg w-full flex flex-col max-h-[92vh] sm:max-h-[90vh] overflow-hidden ${className}`}
            initial={{ opacity: 0, y: 24, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.98, transition: { duration: 0.18 } }}
            transition={{ duration: 0.35, ease: EASE_OUT }}
          >
            {/* Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
              <h3 id={titleId} className="font-display text-[22px] font-bold uppercase tracking-wide text-navy leading-tight">{title}</h3>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close dialog"
                className="w-9 h-9 -mr-2 inline-flex items-center justify-center text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-50 transition-colors"
              >
                <IconX size={18} />
              </button>
            </div>

            {/* Body content */}
            <div className="flex-1 overflow-y-auto px-6 py-4 text-sm font-normal text-slate-800">
              {children}
            </div>

            {/* Footer */}
            {footer && (
              <div className="flex flex-wrap items-center justify-end gap-3 px-6 py-4 border-t border-slate-100 bg-slate-50">
                {footer}
              </div>
            )}
          </m.div>
        </div>
      )}
    </AnimatePresence>
  )
}

export default Modal
