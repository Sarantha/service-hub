import React from 'react'
import { Link } from 'react-router-dom'
import { IconTool } from '@tabler/icons-react'

/** ServiceHub wordmark for the dark public pages. */
export const Logo = ({ to = '/', className = '' }) => (
  <Link to={to} className={`group inline-flex items-center gap-2.5 ${className}`} aria-label="ServiceHub home">
    <span className="relative w-9 h-9 rounded-md bg-signalDeep flex items-center justify-center shadow-[0_8px_24px_-8px_rgba(30,111,191,0.9)] transition-transform duration-300 group-hover:-rotate-12">
      <IconTool size={18} className="text-white" stroke={2} />
    </span>
    <span className="font-display text-[22px] font-bold uppercase italic tracking-wide text-white leading-none">
      Service<span className="text-signal">Hub</span>
    </span>
  </Link>
)

/** Labelled input for dark surfaces (landing lookup, login). */
export const DarkField = ({ label, id, icon: Icon, required = false, trailing, className = '', ...props }) => (
  <div className={className}>
    <label htmlFor={id} className="form-label-dark">
      {label} {required && <span className="text-signal" aria-hidden="true">*</span>}
    </label>
    <div className="relative">
      {Icon && (
        <Icon size={17} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-white/40 pointer-events-none" aria-hidden="true" />
      )}
      <input id={id} required={required} className={`form-input-dark ${Icon ? 'pl-11' : ''} ${trailing ? 'pr-12' : ''}`} {...props} />
      {trailing && <div className="absolute right-1.5 top-1/2 -translate-y-1/2">{trailing}</div>}
    </div>
  </div>
)

/** Short accent bar under section titles; grows in from the left. */
export const AccentBar = ({ className = '' }) => (
  <span className={`block h-[3px] w-12 bg-signal rounded-full ${className}`} aria-hidden="true" />
)
