import React, { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { AnimatePresence, m, useReducedMotion, useScroll, useTransform } from 'motion/react'
import {
  IconArrowRight,
  IconArrowUpRight,
  IconFileText,
  IconBox,
  IconReceipt,
  IconDeviceLaptop,
  IconLayoutDashboard,
  IconTrendingUp,
  IconFileDescription,
  IconAlertTriangle,
  IconSearch,
  IconDownload,
  IconCar,
  IconClipboardList,
  IconTools,
  IconPackageOff,
  IconCircleCheck,
  IconTruckDelivery,
  IconShieldCheck,
  IconBuildingStore,
  IconReceiptTax,
  IconDeviceMobile,
  IconMenu2,
  IconX,
  IconPhone,
  IconHistory,
  IconFileTypePdf,
} from '@tabler/icons-react'
import { lookupVehicleHistory, downloadVehicleHistoryPdf } from '../services/portalService'
import { formatRegNo } from '../utils/inputFormatters'
import { EASE_OUT, MaskLine, Reveal, Stagger, StaggerItem } from '../components/motion'
import { AccentBar, DarkField, Logo } from '../components/public'

import heroSm from '../assets/photos/hero-workshop-960.webp'
import heroLg from '../assets/photos/hero-workshop-1920.webp'
import ctaSm from '../assets/photos/cta-garage-960.webp'
import ctaLg from '../assets/photos/cta-garage-1600.webp'
import historyPhoto from '../assets/photos/history-service.webp'
import modDashboard from '../assets/photos/module-dashboard.webp'
import modJobCards from '../assets/photos/module-jobcards.webp'
import modInventory from '../assets/photos/module-inventory.webp'
import modBilling from '../assets/photos/module-billing.webp'
import modPortal from '../assets/photos/module-portal.webp'

const fmtDate = (d) => d ? new Date(d).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' }) : '—'

const NAV_LINKS = [
  { href: '#modules', label: 'Modules' },
  { href: '#the-bay', label: 'The Bay' },
  { href: '#why', label: 'Why ServiceHub' },
  { href: '#service-history', label: 'Service History' },
]

// ── Navbar — transparent over the hero, frosted once the page scrolls ────────
const Navbar = () => {
  const [scrolled, setScrolled] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  useEffect(() => {
    if (!menuOpen) return
    const onKey = (e) => { if (e.key === 'Escape') setMenuOpen(false) }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [menuOpen])

  return (
    <header
      className={`fixed inset-x-0 top-0 z-50 transition-[background-color,border-color,backdrop-filter] duration-300 border-b ${
        scrolled || menuOpen ? 'bg-ink/85 backdrop-blur-lg border-white/10' : 'bg-transparent border-transparent'
      }`}
    >
      <nav className="max-w-[1240px] mx-auto px-5 sm:px-8 h-[72px] flex items-center justify-between gap-6" aria-label="Main">
        <Logo />

        <ul className="hidden lg:flex items-center gap-8">
          {NAV_LINKS.map((l) => (
            <li key={l.href}>
              <a href={l.href} className="relative text-[13px] font-semibold uppercase tracking-[0.12em] text-white/70 hover:text-white transition-colors after:absolute after:left-0 after:-bottom-1.5 after:h-[2px] after:w-full after:bg-signal after:origin-left after:scale-x-0 hover:after:scale-x-100 after:transition-transform after:duration-300">
                {l.label}
              </a>
            </li>
          ))}
        </ul>

        <div className="flex items-center gap-2">
          <Link to="/login" className="hidden sm:inline-flex h-11 px-4 items-center text-[13px] font-bold uppercase tracking-[0.1em] text-white/80 hover:text-white transition-colors" id="nav-login-btn">
            Sign in
          </Link>
          <Link to="/login" className="btn-signal !h-11 !px-5" id="nav-launch-btn">
            Launch <span className="hidden sm:inline">console</span> <IconArrowRight size={16} />
          </Link>
          <button
            type="button"
            className="lg:hidden w-11 h-11 inline-flex items-center justify-center rounded-md text-white/80 hover:text-white hover:bg-white/5 transition-colors"
            aria-label={menuOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={menuOpen}
            aria-controls="mobile-menu"
            onClick={() => setMenuOpen((o) => !o)}
          >
            {menuOpen ? <IconX size={22} /> : <IconMenu2 size={22} />}
          </button>
        </div>
      </nav>

      <AnimatePresence>
        {menuOpen && (
          <m.div
            id="mobile-menu"
            className="lg:hidden overflow-hidden border-t border-white/10"
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8, transition: { duration: 0.18 } }}
            transition={{ duration: 0.3, ease: EASE_OUT }}
          >
            <ul className="px-5 sm:px-8 py-3">
              {NAV_LINKS.map((l) => (
                <li key={l.href}>
                  <a href={l.href} onClick={() => setMenuOpen(false)} className="flex items-center justify-between h-12 text-[15px] font-semibold uppercase tracking-[0.1em] text-white/80 hover:text-white border-b border-white/5">
                    {l.label} <IconArrowRight size={16} className="text-signal" />
                  </a>
                </li>
              ))}
              <li className="sm:hidden">
                <Link to="/login" className="flex items-center h-12 text-[15px] font-semibold uppercase tracking-[0.1em] text-white/80">Sign in</Link>
              </li>
            </ul>
          </m.div>
        )}
      </AnimatePresence>
    </header>
  )
}

// ── Hero ───────────────────────────────────────────────────────────────────────
const HERO_POINTS = ['Digital job cards', 'Live inventory', 'VAT-ready billing']

const Hero = () => (
  <section className="relative min-h-[max(100svh,640px)] flex items-center overflow-hidden bg-ink" aria-labelledby="hero-title">
    {/* Photo — a slow settle-in on load (transform only, so it stays smooth) */}
    <m.img
      src={heroLg}
      srcSet={`${heroSm} 960w, ${heroLg} 1920w`}
      sizes="100vw"
      alt=""
      fetchPriority="high"
      decoding="async"
      className="absolute inset-0 w-full h-full object-cover object-[65%_center]"
      initial={{ scale: 1.12, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      transition={{ duration: 2.2, ease: EASE_OUT }}
    />
    {/* Legibility scrims: left-to-right for the copy, bottom fade into the page */}
    <div className="absolute inset-0 bg-gradient-to-t sm:bg-gradient-to-r from-ink via-ink/75 sm:via-ink/85 to-ink/30 sm:to-ink/20" aria-hidden="true" />
    <div className="absolute inset-0 bg-gradient-to-t from-ink via-transparent to-ink/60" aria-hidden="true" />
    <div className="absolute -left-40 top-1/3 w-[520px] h-[520px] rounded-full bg-signalDeep/25 blur-[120px]" aria-hidden="true" />

    <div className="relative w-full max-w-[1240px] mx-auto px-5 sm:px-8 pt-28 pb-20 grid lg:grid-cols-[1.25fr_0.75fr] gap-12 items-center">
      <div>
        <m.div className="eyebrow mb-6" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, delay: 0.1 }}>
          <span className="w-8 h-[2px] bg-signal" aria-hidden="true" /> Station Management System
        </m.div>

        <h1 id="hero-title" className="display-title text-white text-[clamp(3.25rem,9vw,7rem)]">
          <MaskLine delay={0.15}>Intake to invoice.</MaskLine>
          <MaskLine delay={0.28} className="text-signal">One console.</MaskLine>
        </h1>

        <m.p
          className="mt-7 max-w-[520px] text-[16px] sm:text-[17px] leading-relaxed text-white/70"
          initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, delay: 0.5 }}
        >
          Digital job cards, live parts inventory, technician workloads and VAT-ready billing —
          run the whole workshop from intake to delivery, with a self-service portal your customers actually use.
        </m.p>

        <m.div
          className="mt-9 flex flex-wrap gap-3"
          initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, delay: 0.62 }}
        >
          <Link to="/login" className="btn-signal" id="hero-admin-btn">
            Launch the console <IconArrowRight size={17} />
          </Link>
          <a href="#service-history" className="btn-ghost-dark" id="hero-features-btn">
            <IconHistory size={17} /> Check service history
          </a>
        </m.div>

        <m.ul
          className="mt-10 flex flex-wrap items-center gap-x-5 gap-y-2 text-[12px] font-semibold uppercase tracking-[0.14em] text-white/60"
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.8, delay: 0.85 }}
        >
          {HERO_POINTS.map((p, i) => (
            <li key={p} className="flex items-center gap-5">
              {i > 0 && <span className="w-1 h-1 rounded-full bg-signal" aria-hidden="true" />}
              {p}
            </li>
          ))}
        </m.ul>
      </div>

      {/* Live operations card — illustrative preview of the console */}
      <m.div
        className="hidden lg:block relative"
        initial={{ opacity: 0, y: 40 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 1, delay: 0.7, ease: EASE_OUT }}
        aria-hidden="true"
      >
        <m.div
          className="rounded-xl border border-white/10 bg-ink2/70 backdrop-blur-xl p-7 shadow-[0_40px_80px_-30px_rgba(0,0,0,0.9)]"
          animate={{ y: [0, -8, 0] }}
          transition={{ duration: 7, repeat: Infinity, ease: 'easeInOut' }}
        >
          <div className="flex items-center justify-between pb-4 mb-5 border-b border-white/10">
            <span className="font-display text-[15px] font-bold uppercase tracking-[0.12em] text-white">Live operations</span>
            <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-emerald-300">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-dot-pulse" /> Live
            </span>
          </div>
          <div className="text-[12px] text-white/55">Today's revenue</div>
          <div className="font-display text-[44px] font-bold text-white leading-tight tracking-tight">LKR 184,500</div>
          <div className="h-1.5 bg-white/10 rounded-full mt-3 overflow-hidden">
            <m.div
              className="h-full rounded-full bg-gradient-to-r from-signalDeep to-signal origin-left"
              initial={{ scaleX: 0 }} animate={{ scaleX: 0.78 }} transition={{ duration: 1.6, delay: 1.2, ease: EASE_OUT }}
            />
          </div>
          <p className="text-[12px] text-white/55 mt-2.5 flex items-center gap-1.5">
            <IconTrendingUp size={15} className="text-emerald-400" />
            <span className="text-emerald-300 font-bold">+12%</span> above the daily target
          </p>

          <div className="mt-6 grid gap-2.5">
            <div className="flex items-center gap-3 rounded-lg bg-white/[0.04] border border-white/10 px-3.5 py-3">
              <span className="w-9 h-9 rounded-md bg-signalDeep/25 text-signal flex items-center justify-center"><IconFileDescription size={18} /></span>
              <div>
                <div className="text-[13px] font-bold text-white">JC-1082 in progress</div>
                <div className="text-[11.5px] text-white/50">Toyota Aqua · Diagnostics</div>
              </div>
            </div>
            <div className="flex items-center gap-3 rounded-lg bg-bayAmber/10 border border-bayAmber/30 px-3.5 py-3">
              <span className="w-9 h-9 rounded-md bg-bayAmber/20 text-bayAmber flex items-center justify-center"><IconAlertTriangle size={18} /></span>
              <div>
                <div className="text-[13px] font-bold text-white">Low stock alert</div>
                <div className="text-[11.5px] text-bayAmber">Engine Oil 5W-30 · 3 left</div>
              </div>
            </div>
          </div>
        </m.div>
      </m.div>
    </div>
  </section>
)

// ── Makes strip — an infinite, GPU-only marquee of the makes workshops see ────
const MAKES = ['Toyota', 'Honda', 'Nissan', 'Suzuki', 'Mitsubishi', 'Mazda', 'Hyundai', 'Kia', 'Mercedes-Benz', 'BMW', 'Audi', 'Ford']

const MakesStrip = () => (
  <section className="relative border-y border-white/10 bg-ink2/60 py-7 overflow-hidden" aria-label="Makes serviced by ServiceHub workshops">
    <div className="max-w-[1240px] mx-auto px-5 sm:px-8 flex flex-col md:flex-row md:items-center gap-4 md:gap-10">
      <p className="shrink-0 text-[11px] font-bold uppercase tracking-[0.2em] text-white/50">Built for workshops servicing</p>
      <div className="relative flex-1 overflow-hidden [mask-image:linear-gradient(90deg,transparent,black_8%,black_92%,transparent)]">
        <div className="flex w-max animate-marquee hover:[animation-play-state:paused]">
          {[0, 1].map((copy) => (
            <ul key={copy} className="flex shrink-0 items-center" aria-hidden={copy === 1 || undefined}>
              {MAKES.map((make) => (
                <li key={make} className="px-7 font-display text-[22px] font-bold uppercase italic tracking-wide text-white/40 hover:text-white transition-colors whitespace-nowrap">
                  {make}
                </li>
              ))}
            </ul>
          ))}
        </div>
      </div>
    </div>
  </section>
)

// ── Section header ─────────────────────────────────────────────────────────────
const SectionHeader = ({ eyebrow, title, children, align = 'left', id }) => (
  <Reveal className={align === 'center' ? 'text-center max-w-[680px] mx-auto' : 'max-w-[640px]'}>
    <div className={`eyebrow mb-4 ${align === 'center' ? 'justify-center' : ''}`}>{eyebrow}</div>
    <h2 id={id} className="display-title text-white text-[clamp(2.5rem,5.5vw,4rem)]">{title}</h2>
    <AccentBar className={`mt-5 ${align === 'center' ? 'mx-auto' : ''}`} />
    {children && <p className="mt-5 text-[16px] leading-relaxed text-white/65">{children}</p>}
  </Reveal>
)

// ── Modules ───────────────────────────────────────────────────────────────────
const MODULES = [
  { letter: 'A', icon: IconLayoutDashboard, photo: modDashboard, title: 'Operations Dashboard', desc: "Branch KPIs — today's revenue, active and completed jobs, low stock — plus a live jobs table and technician workload balancer." },
  { letter: 'B', icon: IconFileText, photo: modJobCards, title: 'Digital Job Cards', desc: 'A guided four-stage intake with photo evidence, belongings checklist and interactive task lists for every vehicle.' },
  { letter: 'C', icon: IconBox, photo: modInventory, title: 'Smart Inventory', desc: 'Parts grouped by category with live stock valuation, reorder points and low-stock alerts before a job stalls.' },
  { letter: 'D', icon: IconReceipt, photo: modBilling, title: 'Billing & Invoicing', desc: 'Parts and labour roll into VAT-ready invoices, with payment status and method tracked through to settlement.' },
  { letter: 'E', icon: IconDeviceLaptop, photo: modPortal, title: 'Customer Portal', desc: 'A secure link for vehicle owners — service history, timelines, reminders and self-service booking.' },
]

const Modules = () => (
  <section id="modules" className="relative bg-ink py-24 sm:py-32" aria-labelledby="modules-title">
    <div className="max-w-[1240px] mx-auto px-5 sm:px-8">
      <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-8 mb-14">
        <SectionHeader id="modules-title" eyebrow="What it runs" title={<>Five modules.<br />One shop floor.</>} />
        <Reveal delay={0.1}>
          <Link to="/login" className="btn-ghost-dark">Open the console <IconArrowRight size={16} /></Link>
        </Reveal>
      </div>

      <Stagger className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4" gap={0.08}>
        {MODULES.map((mod) => (
          <StaggerItem key={mod.letter} className="flex">
          {/* Hover lift lives on the inner card: motion owns the wrapper's transform. */}
          <article className="group relative flex flex-col w-full rounded-lg overflow-hidden bg-ink2 border border-white/10 hover:border-signal/50 hover:-translate-y-1 hover:shadow-[0_30px_60px_-30px_rgba(30,111,191,0.6)] transition-[border-color,transform,box-shadow] duration-300">
            <div className="relative aspect-[16/9] sm:aspect-[4/3] overflow-hidden">
              <img src={mod.photo} alt="" loading="lazy" decoding="async" width="720" height="540" className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.07]" />
              <div className="absolute inset-0 bg-gradient-to-t from-ink2 via-ink2/20 to-transparent" aria-hidden="true" />
              <span className="absolute top-3 right-3 font-mono text-[10px] font-bold tracking-wider text-white/70 bg-ink/60 backdrop-blur px-2 py-1 rounded">MOD.{mod.letter}</span>
            </div>
            <div className="relative px-5 pb-6 flex-1 flex flex-col">
              <span className="-mt-7 mb-4 w-12 h-12 rounded-full bg-signalDeep text-white flex items-center justify-center ring-4 ring-ink2 shadow-lg transition-transform duration-300 group-hover:scale-110">
                <mod.icon size={21} />
              </span>
              <h3 className="font-display text-[21px] font-bold uppercase tracking-wide text-white leading-tight">{mod.title}</h3>
              <p className="mt-2 text-[13.5px] leading-relaxed text-white/60">{mod.desc}</p>
            </div>
          </article>
          </StaggerItem>
        ))}
      </Stagger>
    </div>
  </section>
)

// ── Why ServiceHub ────────────────────────────────────────────────────────────
const REASONS = [
  { icon: IconShieldCheck, title: 'Role-based access', desc: 'Super Admins, Service Advisors and Technicians each see exactly what their job needs.' },
  { icon: IconBuildingStore, title: 'Multi-branch ready', desc: 'Run every branch from one login, with records scoped to the branch they belong to.' },
  { icon: IconReceiptTax, title: 'VAT-ready billing', desc: 'Compliant invoices with your logo, odometer and next-service mileage on half an A4 sheet.' },
  { icon: IconDeviceMobile, title: 'Customer self-service', desc: 'Owners check history and book services from their phone — nothing to install.' },
]

const Why = () => (
  <section id="why" className="relative bg-ink2/40 border-y border-white/5 py-24 sm:py-28" aria-labelledby="why-title">
    <div className="max-w-[1240px] mx-auto px-5 sm:px-8">
      <SectionHeader id="why-title" align="center" eyebrow="Why ServiceHub" title="Built for the bay floor" />
      <Stagger className="mt-16 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-y-12 lg:divide-x lg:divide-white/10" gap={0.1}>
        {REASONS.map((r) => (
          <StaggerItem key={r.title} className="group text-center px-6">
            <span className="mx-auto w-16 h-16 rounded-full border border-signal/30 bg-signal/5 text-signal flex items-center justify-center transition-all duration-300 group-hover:bg-signalDeep group-hover:text-white group-hover:border-signalDeep">
              <r.icon size={28} stroke={1.6} />
            </span>
            <h3 className="mt-5 font-display text-[20px] font-bold uppercase tracking-wide text-white">{r.title}</h3>
            <p className="mt-2 text-[14px] leading-relaxed text-white/60 max-w-[260px] mx-auto">{r.desc}</p>
          </StaggerItem>
        ))}
      </Stagger>
    </div>
  </section>
)

// ── The Bay — ServiceHub's real five-stage Job Card lifecycle ──────────────────
const BAY_STAGES = [
  { key: 'Open', icon: IconClipboardList, sample: { job: 'JC-1082', vehicle: 'Toyota Aqua' } },
  { key: 'In Progress', icon: IconTools, sample: { job: 'JC-1079', vehicle: 'Honda Vezel' } },
  { key: 'Awaiting Parts', icon: IconPackageOff, sample: { job: 'JC-1077', vehicle: 'Suzuki Wagon R' }, attention: true },
  { key: 'Completed', icon: IconCircleCheck, sample: { job: 'JC-1074', vehicle: 'Nissan Leaf' } },
  { key: 'Delivered', icon: IconTruckDelivery, sample: { job: 'JC-1071', vehicle: 'Toyota Vitz' } },
]

const TheBay = () => (
  <section id="the-bay" className="relative bg-ink py-24 sm:py-32 overflow-hidden" aria-labelledby="bay-title">
    <div className="absolute inset-0 opacity-[0.06] pointer-events-none" aria-hidden="true" style={{
      backgroundImage: 'linear-gradient(#4FA3EC 1px, transparent 1px), linear-gradient(90deg, #4FA3EC 1px, transparent 1px)',
      backgroundSize: '48px 48px',
      maskImage: 'radial-gradient(ellipse at center, black 30%, transparent 75%)',
      WebkitMaskImage: 'radial-gradient(ellipse at center, black 30%, transparent 75%)',
    }} />
    <div className="relative max-w-[1240px] mx-auto px-5 sm:px-8">
      <SectionHeader id="bay-title" eyebrow={<><span className="w-1.5 h-1.5 rounded-full bg-bayAmber animate-dot-pulse" /> Live on the floor</>} title={<>The Bay.<br />Every job, every stage.</>}>
        No vehicle sits in limbo. A job card moves through five real stages from intake to delivery,
        and everyone on the floor — advisor, technician, owner — sees exactly where it stands.
      </SectionHeader>

      <div className="relative mt-16">
        {/* Progress rail that draws across as the section comes into view */}
        <div className="hidden md:block absolute left-[10%] right-[10%] top-[42px] h-[2px] bg-white/10" aria-hidden="true">
          <m.div
            className="h-full bg-gradient-to-r from-signal via-signal to-bayAmber origin-left"
            initial={{ scaleX: 0 }} whileInView={{ scaleX: 1 }} viewport={{ once: true, margin: '0px 0px -15% 0px' }}
            transition={{ duration: 1.8, ease: EASE_OUT, delay: 0.2 }}
          />
        </div>

        <Stagger as="ol" className="relative grid grid-cols-2 md:grid-cols-5 gap-3 md:gap-4" gap={0.12} delay={0.15}>
          {BAY_STAGES.map((stage, i) => (
            <StaggerItem as="li" key={stage.key} className={`relative rounded-lg border p-5 flex flex-col gap-4 backdrop-blur-sm transition-colors duration-300 ${
              stage.attention ? 'bg-bayAmber/10 border-bayAmber/40' : 'bg-ink2/80 border-white/10 hover:border-signal/40'
            } ${i === BAY_STAGES.length - 1 ? 'col-span-2 md:col-span-1' : ''}`}>
              <div className="flex items-center justify-between">
                <span className={`w-11 h-11 rounded-full flex items-center justify-center ring-4 ring-ink ${stage.attention ? 'bg-bayAmber text-ink' : 'bg-signalDeep text-white'}`}>
                  <stage.icon size={19} />
                </span>
                <span className="font-mono text-[11px] font-bold text-white/35">0{i + 1}</span>
              </div>
              <div className={`font-display text-[19px] font-bold uppercase tracking-wide ${stage.attention ? 'text-bayAmber' : 'text-white'}`}>{stage.key}</div>
              <div className="mt-auto pt-3 border-t border-white/10">
                <div className="font-mono text-[12px] font-semibold text-white/75">{stage.sample.job}</div>
                <div className="text-[11.5px] text-white/50">{stage.sample.vehicle}</div>
              </div>
            </StaggerItem>
          ))}
        </Stagger>
      </div>
    </div>
  </section>
)

// ── Service history — real public lookup (same API + behaviour as before) ─────
const ServiceHistory = () => {
  const [regNo, setRegNo] = useState('')
  const [phone, setPhone] = useState('')
  const [result, setResult] = useState(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [downloading, setDownloading] = useState(false)

  const handleSearch = async (e) => {
    e.preventDefault()
    setError('')
    setResult(null)
    setLoading(true)
    try {
      const res = await lookupVehicleHistory(regNo.trim(), phone.trim())
      setResult(res?.data?.data || null)
    } catch (err) {
      setError(err.message || 'No matching vehicle found.')
    } finally {
      setLoading(false)
    }
  }

  const handleDownload = async () => {
    setDownloading(true)
    try {
      const response = await downloadVehicleHistoryPdf(regNo.trim(), phone.trim())
      const blob = new Blob([response.data], { type: 'application/pdf' })
      const url = window.URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.setAttribute('download', `${result.vehicle.regNo}-service-history.pdf`)
      document.body.appendChild(link)
      link.click()
      link.remove()
      window.URL.revokeObjectURL(url)
    } catch (err) {
      setError(err.message || 'Failed to download service history PDF.')
    } finally {
      setDownloading(false)
    }
  }

  return (
    <section id="service-history" className="relative bg-ink py-24 sm:py-32" aria-labelledby="history-title">
      <div className="max-w-[1240px] mx-auto px-5 sm:px-8 grid lg:grid-cols-2 gap-12 lg:gap-16 items-start">
        <div>
          <SectionHeader id="history-title" eyebrow="For vehicle owners" title={<>Your car's record.<br />In seconds.</>}>
            Enter your registration number and the phone number on file to see every visit — and download the
            full history as a PDF.
          </SectionHeader>

          <Reveal delay={0.15} className="mt-10 relative rounded-xl overflow-hidden border border-white/10 aspect-[16/10]">
            <img src={historyPhoto} alt="Technician tightening a bolt in an engine bay" loading="lazy" decoding="async" width="1100" height="733" className="w-full h-full object-cover" />
            <div className="absolute inset-0 bg-gradient-to-t from-ink/90 via-ink/10 to-transparent" aria-hidden="true" />
            <div className="absolute left-4 right-4 bottom-4 flex flex-wrap gap-2">
              {[{ icon: IconHistory, t: 'Every job card' }, { icon: IconFileTypePdf, t: 'Downloadable PDF' }, { icon: IconShieldCheck, t: 'Verified by phone' }].map((c) => (
                <span key={c.t} className="inline-flex items-center gap-1.5 rounded-full bg-ink/70 backdrop-blur border border-white/15 px-3 py-1.5 text-[12px] font-semibold text-white/85">
                  <c.icon size={14} className="text-signal" /> {c.t}
                </span>
              ))}
            </div>
          </Reveal>
        </div>

        <Reveal delay={0.1} className="lg:sticky lg:top-28">
          <div className="rounded-xl border border-white/10 bg-ink2 p-6 sm:p-8 shadow-[0_40px_80px_-40px_rgba(0,0,0,0.9)]">
            <h3 className="display-title text-white text-[32px]">Check service history</h3>
            <AccentBar className="mt-3 mb-7" />

            <form onSubmit={handleSearch} className="space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <DarkField
                  label="Registration no." id="lh-regno" icon={IconCar} required
                  placeholder="CBH-8133 or KC-4127" autoComplete="off" autoCapitalize="characters"
                  value={regNo} onChange={(e) => setRegNo(formatRegNo(e.target.value))}
                />
                <DarkField
                  label="Phone number" id="lh-phone" icon={IconPhone} required
                  placeholder="0771234567" type="tel" inputMode="numeric" autoComplete="tel"
                  value={phone} onChange={(e) => setPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                />
              </div>
              <button type="submit" className="btn-signal w-full disabled:opacity-60 disabled:cursor-wait" id="lh-search-btn" disabled={loading}>
                {loading
                  ? <><span className="w-4 h-4 rounded-full border-2 border-white border-t-transparent animate-spin" /> Searching…</>
                  : <><IconSearch size={17} /> View service history</>}
              </button>
            </form>

            <div aria-live="polite">
              <AnimatePresence mode="wait">
                {error && (
                  <m.div key="error" role="alert"
                    initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, transition: { duration: 0.15 } }}
                    className="mt-5 rounded-md border border-red-400/30 bg-red-500/10 px-4 py-3 text-[13px] text-red-200"
                  >
                    {error}
                  </m.div>
                )}

                {result && (
                  <m.div key="result"
                    initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, transition: { duration: 0.15 } }}
                    transition={{ duration: 0.5, ease: EASE_OUT }}
                    className="mt-6 pt-6 border-t border-white/10 space-y-5"
                  >
                    <div className="flex items-center justify-between gap-3 flex-wrap">
                      <div className="flex items-center gap-3">
                        <span className="w-11 h-11 rounded-md bg-signalDeep/25 text-signal flex items-center justify-center shrink-0"><IconCar size={21} /></span>
                        <div>
                          <div className="font-display text-[20px] font-bold uppercase tracking-wide text-white leading-tight">{result.vehicle.make} {result.vehicle.model}</div>
                          <div className="font-mono text-[12px] text-white/55">{result.vehicle.regNo} · {result.vehicle.ownerName}</div>
                        </div>
                      </div>
                      <button id="lh-download-pdf-btn" type="button" className="btn-ghost-dark !h-11 !px-4 !text-[12px] disabled:opacity-60" onClick={handleDownload} disabled={downloading}>
                        <IconDownload size={15} /> {downloading ? 'Preparing…' : 'Download PDF'}
                      </button>
                    </div>

                    <div>
                      <div className="text-[11px] font-bold uppercase tracking-[0.16em] text-white/50 mb-3">
                        Service records ({result.totalServiceEntries})
                      </div>
                      {result.timeline.length === 0 ? (
                        <p className="text-[13px] text-white/55">No service records found for this vehicle yet.</p>
                      ) : (
                        <Stagger as="ol" onMount gap={0.05} className="space-y-2 max-h-[300px] overflow-y-auto pr-1">
                          {result.timeline.map((item) => (
                            <StaggerItem as="li" key={item.jobCardNumber} className="flex items-center justify-between gap-3 rounded-md bg-white/[0.04] border border-white/5 px-4 py-3">
                              <div className="min-w-0">
                                <div className="text-[13.5px] font-semibold text-white">{item.serviceType}</div>
                                <div className="text-[12px] text-white/55">
                                  {fmtDate(item.timestamps.completedAt || item.timestamps.openedAt)} · {item.jobCardNumber}
                                  {item.odometerReading != null && <> · {item.odometerReading.toLocaleString()} km</>}
                                </div>
                              </div>
                              <span className="shrink-0 font-mono text-[11px] font-semibold text-signal">{item.status}</span>
                            </StaggerItem>
                          ))}
                        </Stagger>
                      )}
                    </div>
                  </m.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  )
}

// ── Closing call to action — photo band with a gentle scroll parallax ─────────
const ClosingCta = () => {
  const ref = useRef(null)
  const reduce = useReducedMotion()
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'end start'] })
  const y = useTransform(scrollYProgress, [0, 1], ['-10%', '10%'])

  return (
    <section ref={ref} className="relative overflow-hidden bg-ink py-28 sm:py-40" aria-labelledby="cta-title">
      <m.img
        src={ctaLg}
        srcSet={`${ctaSm} 960w, ${ctaLg} 1600w`}
        sizes="100vw"
        alt=""
        loading="lazy"
        decoding="async"
        style={reduce ? undefined : { y }}
        className="absolute inset-x-0 -top-[12%] w-full h-[124%] object-cover"
      />
      <div className="absolute inset-0 bg-gradient-to-r from-ink via-ink/80 to-ink/30" aria-hidden="true" />
      <div className="absolute inset-0 bg-gradient-to-b from-ink via-transparent to-ink" aria-hidden="true" />

      <div className="relative max-w-[1240px] mx-auto px-5 sm:px-8">
        <Reveal className="max-w-[640px]">
          <h2 id="cta-title" className="display-title text-white text-[clamp(2.75rem,7vw,5.5rem)]">
            We keep your<br /><span className="text-signal">workshop moving.</span>
          </h2>
          <p className="mt-6 text-[16px] sm:text-[17px] leading-relaxed text-white/70 max-w-[480px]">
            From the first walk-around to the final invoice, every bay, part and technician in one place.
          </p>
          <div className="mt-9 flex flex-wrap gap-3">
            <Link to="/login" className="btn-signal">Launch the console <IconArrowRight size={17} /></Link>
            <a href="#modules" className="btn-ghost-dark">Explore modules <IconArrowUpRight size={17} /></a>
          </div>
        </Reveal>
      </div>
    </section>
  )
}

const Footer = () => (
  <footer className="bg-ink border-t border-white/10">
    <div className="max-w-[1240px] mx-auto px-5 sm:px-8 py-12 grid gap-10 md:grid-cols-[1.4fr_1fr_1fr]">
      <div>
        <Logo />
        <p className="mt-4 text-[14px] leading-relaxed text-white/55 max-w-[320px]">
          Station management for vehicle service centres — job cards, inventory, billing and a customer portal.
        </p>
      </div>
      <nav aria-label="Footer">
        <div className="text-[11px] font-bold uppercase tracking-[0.18em] text-white/45 mb-4">Platform</div>
        <ul className="space-y-2.5">
          {NAV_LINKS.map((l) => (
            <li key={l.href}><a href={l.href} className="text-[14px] text-white/70 hover:text-signal transition-colors">{l.label}</a></li>
          ))}
        </ul>
      </nav>
      <div>
        <div className="text-[11px] font-bold uppercase tracking-[0.18em] text-white/45 mb-4">Staff</div>
        <Link to="/login" className="inline-flex items-center gap-1.5 text-[14px] text-white/70 hover:text-signal transition-colors">
          Sign in to the console <IconArrowRight size={14} />
        </Link>
      </div>
    </div>
    <div className="border-t border-white/5">
      <div className="max-w-[1240px] mx-auto px-5 sm:px-8 py-6 flex flex-col sm:flex-row justify-between gap-2 text-[12px] text-white/40">
        <p>&copy; {new Date().getFullYear()} ServiceHub. All rights reserved.</p>
        <p>Photography via Unsplash</p>
      </div>
    </div>
  </footer>
)

export const Landing = () => (
  <div className="min-h-screen bg-ink font-sans text-white antialiased">
    <a href="#modules" className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[60] focus:bg-signalDeep focus:text-white focus:px-4 focus:py-2 focus:rounded-md">
      Skip to content
    </a>
    <Navbar />
    <main>
      <Hero />
      <MakesStrip />
      <Modules />
      <Why />
      <TheBay />
      <ServiceHistory />
      <ClosingCta />
    </main>
    <Footer />
  </div>
)

export default Landing
