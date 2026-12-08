import React, { useState, useEffect } from 'react'
import { useParams, Link } from 'react-router-dom'
import { m } from 'motion/react'
import {
  IconTool, IconCalendarPlus, IconCar, IconCalendarEvent, IconClock, IconHistory, IconLinkOff,
  IconArrowLeft, IconCheck, IconBell, IconX,
} from '@tabler/icons-react'
import { EASE_OUT, MaskLine, Reveal, Stagger, StaggerItem } from '../components/motion'
import { Logo } from '../components/public'
import heroPhotoSm from '../assets/photos/cta-garage-960.webp'
import heroPhotoLg from '../assets/photos/cta-garage-1600.webp'
import Modal from '../components/Modal'
import TextInput from '../components/TextInput'
import SelectBox from '../components/SelectBox'
import Badge from '../components/Badge'
import { useToast } from '../context/ToastContext'
import {
  getVehicleTimeline, getMyAppointments, getPortalAvailability,
  bookMyAppointment, rescheduleMyAppointment, cancelMyAppointment,
} from '../services/portalService'

const SERVICE_TYPES = ['Full Service', 'Oil Change', 'Brake Service', 'AC Service', 'Engine Diagnostics', 'Other']

const badgeVariant = (status) => {
  if (status === 'Completed') return 'success'
  if (status === 'Cancelled') return 'danger'
  if (status === 'No-show') return 'warning'
  return 'info' // Booked
}

const dateISO = (d) => new Date(d).toISOString().slice(0, 10)
const fmtDate = (d) => new Date(d).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })
const fmtDateTime = (d) => new Date(d).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })

// ── Booking Modal ──────────────────────────────────────────────────────────────
const BookingModal = ({ isOpen, onClose, token, vehicleReg, onBooked }) => {
  const { toastError } = useToast()
  const [form, setForm] = useState({ name: '', phone: '', service: 'Full Service', date: '', time: '' })
  const [availability, setAvailability] = useState(null)
  const [submitting, setSubmitting] = useState(false)
  const [done, setDone] = useState(false)

  const set = (k) => (e) => {
    let val = e.target.value
    if (k === 'phone') val = val.replace(/\D/g, '').slice(0, 10)
    setForm((f) => ({ ...f, [k]: val }))
  }

  useEffect(() => {
    if (!form.date) { setAvailability(null); return }
    let cancelled = false
    getPortalAvailability(token, { date: form.date })
      .then((res) => { if (!cancelled) setAvailability(res?.data?.data || null) })
      .catch(() => { if (!cancelled) setAvailability(null) })
    return () => { cancelled = true }
  }, [form.date, token])

  const dayFull = availability && availability.remaining <= 0

  const handleBook = async () => {
    if (!form.name || !form.phone || !form.date || !form.time) return
    setSubmitting(true)
    try {
      await bookMyAppointment(token, {
        customerName: form.name,
        customerPhone: form.phone,
        serviceType: form.service,
        scheduledDateTime: new Date(`${form.date}T${form.time}:00`).toISOString()
      })
      setDone(true)
      onBooked()
    } catch (err) {
      toastError(err.message || 'Failed to confirm booking. Please try a different date/time.')
    } finally {
      setSubmitting(false)
    }
  }

  const handleClose = () => {
    setDone(false)
    setForm({ name: '', phone: '', service: 'Full Service', date: '', time: '' })
    onClose()
  }

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      title={done ? 'Booking Confirmed!' : 'Book a Service'}
      footer={
        done ? (
          <button className="btn-primary w-full" onClick={handleClose} id="bk-done-btn">Close</button>
        ) : (
          <>
            <button className="btn-secondary" onClick={handleClose} id="bk-cancel-btn">Cancel</button>
            <button className="btn-primary" onClick={handleBook} id="bk-submit-btn" disabled={submitting || dayFull}>
              <IconCalendarPlus size={14} /> {submitting ? 'Booking…' : 'Confirm Booking'}
            </button>
          </>
        )
      }
    >
      {done ? (
        <div className="text-center py-4 space-y-3">
          <div className="w-12 h-12 rounded-full bg-emerald-50 border-2 border-emerald-500 flex items-center justify-center mx-auto">
            <IconCheck size={22} className="text-emerald-600" />
          </div>
          <div className="text-[14px] font-semibold text-slate-800">Booking received!</div>
          <div className="text-[12px] text-slate-500">
            We've logged your request for <strong>{form.service}</strong> on <strong>{form.date}</strong>.
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="bg-brandPale rounded-lg px-3 py-2 text-[12px] text-brandBlue font-medium">
            Vehicle: <span className="font-bold">{vehicleReg}</span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <TextInput label="Your Name" id="bk-name" placeholder="Full name" value={form.name} onChange={set('name')} required />
            <TextInput label="Phone" id="bk-phone" placeholder="0771234567" value={form.phone} onChange={set('phone')} required />
          </div>
          <SelectBox label="Service Type" id="bk-service" value={form.service} onChange={set('service')} options={SERVICE_TYPES} />
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <TextInput label="Preferred Date" id="bk-date" type="date" value={form.date} onChange={set('date')} required />
            <TextInput label="Preferred Time" id="bk-time" type="time" value={form.time} onChange={set('time')} required />
          </div>
          {availability && (
            <div id="bk-availability" className={`text-[12px] rounded-lg px-3 py-2 ${dayFull ? 'bg-red-50 text-red-600' : 'bg-slate-50 text-slate-600'}`}>
              {dayFull
                ? `This day is fully booked (${availability.maxBookingsPerDay}/${availability.maxBookingsPerDay}). Please choose a different date.`
                : `${availability.remaining} of ${availability.maxBookingsPerDay} slots remaining on this day.`}
            </div>
          )}
        </div>
      )}
    </Modal>
  )
}

// ── Reschedule Modal ──────────────────────────────────────────────────────────
const RescheduleModal = ({ appointment, token, onClose, onDone }) => {
  const { toastError } = useToast()
  const [date, setDate] = useState('')
  const [time, setTime] = useState('')
  const [availability, setAvailability] = useState(null)
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (appointment) {
      const d = new Date(appointment.scheduledDateTime)
      setDate(dateISO(d))
      setTime(d.toTimeString().slice(0, 5))
    }
  }, [appointment])

  useEffect(() => {
    if (!date) { setAvailability(null); return }
    let cancelled = false
    getPortalAvailability(token, { date }).then((res) => { if (!cancelled) setAvailability(res?.data?.data || null) }).catch(() => {})
    return () => { cancelled = true }
  }, [date, token])

  if (!appointment) return null

  const dayFull = availability && availability.remaining <= 0 && date !== dateISO(appointment.scheduledDateTime)

  const handleSubmit = async () => {
    if (!date || !time) return
    setSubmitting(true)
    try {
      await rescheduleMyAppointment(token, appointment._id, new Date(`${date}T${time}:00`).toISOString())
      onDone()
      onClose()
    } catch (err) {
      toastError(err.message || 'Failed to reschedule.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Modal
      isOpen={!!appointment}
      onClose={onClose}
      title="Reschedule Appointment"
      footer={
        <>
          <button className="btn-secondary" onClick={onClose} id="portal-resch-cancel-btn">Cancel</button>
          <button className="btn-primary" onClick={handleSubmit} id="portal-resch-save-btn" disabled={submitting || dayFull}>
            {submitting ? 'Saving…' : 'Confirm New Date'}
          </button>
        </>
      }
    >
      <div className="space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <TextInput label="New Date" id="portal-resch-date" type="date" value={date} onChange={(e) => setDate(e.target.value)} required />
          <TextInput label="New Time" id="portal-resch-time" type="time" value={time} onChange={(e) => setTime(e.target.value)} required />
        </div>
        {availability && (
          <div className={`text-[12px] rounded-lg px-3 py-2 ${dayFull ? 'bg-red-50 text-red-600' : 'bg-slate-50 text-slate-600'}`}>
            {dayFull
              ? `This day is fully booked. Please choose a different date.`
              : `${availability.remaining} of ${availability.maxBookingsPerDay} slots remaining on this day.`}
          </div>
        )}
      </div>
    </Modal>
  )
}

// ── KPI Card ──────────────────────────────────────────────────────────────────
const KPI = ({ icon: Icon, label, value, accent = false }) => (
  <StaggerItem className="bg-white border border-slate-200/70 rounded-xl px-5 py-4 shadow-[0_18px_40px_-20px_rgba(15,39,68,0.35)] flex items-center gap-4">
    <span className={`w-11 h-11 rounded-full flex items-center justify-center shrink-0 ${accent ? 'bg-amber-50 text-amber-600' : 'bg-brandPale text-brandBlue'}`}>
      <Icon size={20} />
    </span>
    <div className="min-w-0">
      <div className="text-[11px] font-bold text-slate-500 uppercase tracking-[0.12em]">{label}</div>
      <div className="font-display text-[24px] font-bold text-navy leading-tight truncate">{value}</div>
    </div>
  </StaggerItem>
)

// ── Main Component ────────────────────────────────────────────────────────────
export const Portal = () => {
  const { token } = useParams()
  const { toastSuccess, toastError } = useToast()
  const [vehicle, setVehicle] = useState(null)
  const [timeline, setTimeline] = useState([])
  const [appointments, setAppointments] = useState([])
  const [loadError, setLoadError] = useState(null)
  const [loading, setLoading] = useState(true)
  const [showBooking, setShowBooking] = useState(false)
  const [rescheduleTarget, setRescheduleTarget] = useState(null)
  const [cancelTarget, setCancelTarget] = useState(null)

  const fetchAppointments = async () => {
    try {
      const res = await getMyAppointments(token)
      const list = Array.isArray(res?.data) ? res.data : (Array.isArray(res?.data?.data) ? res.data.data : [])
      setAppointments(list)
    } catch {
      // History is supplementary — a failure here shouldn't block the rest of the portal.
    }
  }

  useEffect(() => {
    const load = async () => {
      setLoading(true)
      try {
        const res = await getVehicleTimeline(token)
        const data = res?.data?.data
        setVehicle(data.vehicle)
        setTimeline(data.timeline || [])
        await fetchAppointments()
      } catch (err) {
        setLoadError(err.message || 'This portal link is invalid or has expired.')
      } finally {
        setLoading(false)
      }
    }
    load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token])

  const handleCancelAppointment = async (id) => {
    try {
      await cancelMyAppointment(token, id)
      toastSuccess('Your appointment has been cancelled.', 'Cancelled')
      await fetchAppointments()
    } catch (err) {
      toastError(err.message || 'Failed to cancel your appointment.')
    }
    setCancelTarget(null)
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-ink flex items-center justify-center" role="status" aria-label="Loading your vehicle">
        <div className="w-9 h-9 rounded-full border-[3px] border-signal border-t-transparent animate-spin" />
      </div>
    )
  }

  if (loadError || !vehicle) {
    return (
      <div className="min-h-screen bg-ink flex items-center justify-center px-5 text-white">
        <m.div
          className="max-w-sm w-full rounded-xl border border-white/10 bg-ink2 p-8 text-center"
          initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}
        >
          <span className="mx-auto w-14 h-14 rounded-full bg-red-500/10 text-red-300 flex items-center justify-center">
            <IconLinkOff size={26} />
          </span>
          <h1 className="mt-5 display-title text-[30px]">Link unavailable</h1>
          <p className="mt-2 text-[14px] text-white/60">{loadError || 'Vehicle not found.'}</p>
          <Link to="/" className="btn-ghost-dark mt-7 w-full">Go to home</Link>
        </m.div>
      </div>
    )
  }

  const lastServiceEntry = timeline[0]
  const lastServiceDate = lastServiceEntry?.timestamps?.completedAt || lastServiceEntry?.createdAt

  const apptActions = (appt) => appt.status === 'Booked' && (
    <div className="flex gap-2">
      <button id={`portal-appt-resch-${appt._id}`} className="h-9 px-3 inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white text-[12px] font-semibold text-brandBlue hover:border-brandBlue hover:bg-brandPale transition-colors" onClick={() => setRescheduleTarget(appt)}>
        <IconCalendarEvent size={14} /> Reschedule
      </button>
      <button id={`portal-appt-cxl-${appt._id}`} className="h-9 px-3 inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white text-[12px] font-semibold text-red-600 hover:border-red-300 hover:bg-red-50 transition-colors" onClick={() => setCancelTarget(appt)}>
        <IconX size={14} /> Cancel
      </button>
    </div>
  )

  return (
    <div className="min-h-screen bg-[#F4F6FA] flex flex-col font-sans antialiased">
      {/* ── Hero: vehicle identity on a dark photo band ── */}
      <section className="relative overflow-hidden bg-ink text-white">
        <m.img
          src={heroPhotoLg}
          srcSet={`${heroPhotoSm} 960w, ${heroPhotoLg} 1600w`}
          sizes="100vw"
          alt=""
          decoding="async"
          className="absolute inset-0 w-full h-full object-cover"
          initial={{ scale: 1.1, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ duration: 1.8, ease: EASE_OUT }}
        />
        <div className="absolute inset-0 bg-gradient-to-r from-ink via-ink/85 to-ink/30" aria-hidden="true" />
        <div className="absolute inset-0 bg-gradient-to-t from-ink via-transparent to-ink/70" aria-hidden="true" />

        <header className="relative max-w-5xl mx-auto px-5 sm:px-8 h-[72px] flex items-center justify-between">
          <Logo />
          <span className="text-[11px] font-bold uppercase tracking-[0.18em] text-white/60">Customer portal</span>
        </header>

        <div className="relative max-w-5xl mx-auto px-5 sm:px-8 pt-8 pb-24 sm:pt-12 sm:pb-28 flex flex-col md:flex-row md:items-end md:justify-between gap-8">
          <div>
            <m.div
              className="inline-flex items-center gap-2 rounded-md bg-white text-ink px-3 py-1.5 font-mono text-[14px] font-bold tracking-[0.12em] shadow-lg"
              initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }}
            >
              <IconCar size={16} /> {vehicle.regNo}
            </m.div>
            <h1 className="mt-5 display-title text-white text-[clamp(2.75rem,8vw,5rem)]">
              <MaskLine delay={0.25}>{vehicle.make}</MaskLine>
              <MaskLine delay={0.37} className="text-signal">{vehicle.model}</MaskLine>
            </h1>
            <m.p className="mt-3 text-[15px] text-white/65" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.6 }}>
              Welcome back, <span className="font-semibold text-white">{vehicle.ownerName}</span>
            </m.p>
          </div>
          <m.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.55 }}>
            <button id="portal-book-service" className="btn-signal w-full md:w-auto" onClick={() => setShowBooking(true)}>
              <IconCalendarPlus size={18} /> Book a service
            </button>
          </m.div>
        </div>
      </section>

      <main className="relative flex-1 max-w-5xl w-full mx-auto px-5 sm:px-8 -mt-14 pb-16 space-y-6">
        {/* KPI cards overlap the hero edge */}
        <Stagger onMount delay={0.5} gap={0.08} className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
          <KPI icon={IconTool} label="Total services" value={timeline.length} />
          <KPI icon={IconHistory} label="Last service" value={lastServiceDate ? fmtDate(lastServiceDate) : '—'} />
          <KPI icon={IconBell} label="Next service due" value={vehicle.nextServiceReminderDate ? fmtDate(vehicle.nextServiceReminderDate) : 'Not set'} accent={!!vehicle.nextServiceReminderDate} />
        </Stagger>

        <div className="grid gap-6 lg:grid-cols-[1.15fr_1fr] items-start">
          {/* Service history timeline */}
          <Reveal as="section" className="bg-white border border-slate-200/70 rounded-xl shadow-[0_12px_32px_-16px_rgba(15,39,68,0.18)] p-5 sm:p-6" aria-labelledby="portal-history-title">
            <h2 id="portal-history-title" className="font-display text-[22px] font-bold uppercase tracking-wide text-navy">Service history</h2>
            <span className="block h-[3px] w-10 bg-brandBlue rounded-full mt-2 mb-6" aria-hidden="true" />
            {timeline.length === 0 ? (
              <p className="text-[14px] text-slate-500">No service history yet.</p>
            ) : (
              <Stagger as="ol" gap={0.07}>
                {timeline.map((item, i) => (
                  <StaggerItem as="li" key={item.jobCardNumber} className="flex gap-4">
                    <div className="flex flex-col items-center shrink-0">
                      <span className={`w-3.5 h-3.5 rounded-full mt-1 ring-4 ${i === 0 ? 'bg-brandBlue ring-brandBlue/15' : 'bg-slate-300 ring-slate-100'}`} />
                      {i !== timeline.length - 1 && <span className="w-px flex-1 bg-slate-200 my-1.5" />}
                    </div>
                    <div className="pb-6 min-w-0">
                      <div className="text-[12px] font-semibold uppercase tracking-wider text-slate-500">
                        {fmtDate(item.timestamps.completedAt || item.timestamps.openedAt || item.createdAt)}
                      </div>
                      <div className="mt-1 text-[15px] font-semibold text-slate-800">{item.serviceType}</div>
                      <div className="mt-1 flex flex-wrap gap-x-3 gap-y-1 text-[13px] text-slate-500">
                        <span className="font-mono">{item.jobCardNumber}</span>
                        <span>{item.status}</span>
                        {item.odometerReading != null && <span>{item.odometerReading.toLocaleString()} km</span>}
                        {item.invoice && <span>Invoice {item.invoice.invoiceNumber} ({item.invoice.paymentStatus})</span>}
                      </div>
                    </div>
                  </StaggerItem>
                ))}
              </Stagger>
            )}
          </Reveal>

          {/* Appointments */}
          <Reveal as="section" delay={0.08} className="bg-white border border-slate-200/70 rounded-xl shadow-[0_12px_32px_-16px_rgba(15,39,68,0.18)] p-5 sm:p-6" aria-labelledby="portal-appts-title">
            <h2 id="portal-appts-title" className="font-display text-[22px] font-bold uppercase tracking-wide text-navy">My appointments</h2>
            <span className="block h-[3px] w-10 bg-brandBlue rounded-full mt-2 mb-6" aria-hidden="true" />
            {appointments.length === 0 ? (
              <div className="text-center py-6">
                <span className="mx-auto w-12 h-12 rounded-full bg-brandPale text-brandBlue flex items-center justify-center"><IconCalendarPlus size={22} /></span>
                <p className="mt-3 text-[14px] text-slate-500">No appointments booked yet.</p>
                <button className="mt-4 btn-secondary mx-auto" onClick={() => setShowBooking(true)}>Book your first service</button>
              </div>
            ) : (
              <ul className="divide-y divide-slate-100">
                {appointments.map((appt) => (
                  <li key={appt._id} className="py-4 first:pt-0 last:pb-0">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="text-[15px] font-semibold text-slate-800">{appt.serviceType}</div>
                        <div className="mt-0.5 text-[13px] text-slate-500 flex items-center gap-1.5">
                          <IconClock size={14} /> {fmtDateTime(appt.scheduledDateTime)}
                        </div>
                        {appt.rescheduleHistory?.length > 0 && (
                          <div className="text-[12px] text-amber-700 mt-1">
                            Rescheduled from {fmtDateTime(appt.rescheduleHistory[appt.rescheduleHistory.length - 1].previousDateTime)}
                          </div>
                        )}
                      </div>
                      <Badge variant={badgeVariant(appt.status)} className="shrink-0">{appt.status}</Badge>
                    </div>
                    {appt.status === 'Booked' && <div className="mt-3">{apptActions(appt)}</div>}
                  </li>
                ))}
              </ul>
            )}

            {vehicle.nextServiceReminderDate && (
              <div className="mt-6 flex items-start gap-2.5 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-[13px] text-amber-800">
                <IconBell size={16} className="mt-0.5 shrink-0" />
                <span>Next service reminder set for <strong className="text-slate-900">{fmtDate(vehicle.nextServiceReminderDate)}</strong>.</span>
              </div>
            )}
          </Reveal>
        </div>
      </main>

      <footer className="border-t border-slate-200 bg-white">
        <div className="max-w-5xl mx-auto px-5 sm:px-8 py-6 flex flex-col sm:flex-row items-center justify-between gap-2 text-[12px] text-slate-500">
          <span>&copy; {new Date().getFullYear()} ServiceHub. All rights reserved.</span>
          <Link to="/" id="portal-back-btn" className="inline-flex items-center gap-1 font-semibold hover:text-brandBlue transition-colors">
            <IconArrowLeft size={13} /> ServiceHub home
          </Link>
        </div>
      </footer>

      <BookingModal isOpen={showBooking} onClose={() => setShowBooking(false)} token={token} vehicleReg={vehicle.regNo} onBooked={fetchAppointments} />
      <RescheduleModal appointment={rescheduleTarget} token={token} onClose={() => setRescheduleTarget(null)} onDone={fetchAppointments} />

      {/* Cancel confirmation */}
      <Modal
        isOpen={!!cancelTarget}
        onClose={() => setCancelTarget(null)}
        title="Cancel Appointment"
        footer={
          <>
            <button className="btn-secondary" onClick={() => setCancelTarget(null)} id="portal-cancel-back-btn">Keep Appointment</button>
            <button
              className="h-[42px] px-5 flex items-center gap-1.5 bg-red-600 text-white text-[13px] font-semibold rounded-lg hover:bg-red-700 transition-all"
              onClick={() => handleCancelAppointment(cancelTarget._id)}
              id="portal-cancel-confirm-btn"
            >
              <IconX size={14} /> Cancel Appointment
            </button>
          </>
        }
      >
        {cancelTarget && (
          <p className="text-[13px] text-slate-600">
            Cancel your <strong>{cancelTarget.serviceType}</strong> appointment on{' '}
            <strong>{fmtDateTime(cancelTarget.scheduledDateTime)}</strong>?
          </p>
        )}
      </Modal>
    </div>
  )
}

export default Portal
