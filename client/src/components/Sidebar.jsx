import React from 'react'
import { NavLink } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import {
  IconTool,
  IconLayoutDashboard,
  IconFileDescription,
  IconCalendar,
  IconUsers,
  IconReceipt,
  IconChartBar,
  IconPackage,
  IconUserCircle,
  IconSettings,
  IconX,
  IconUserCog,
} from '@tabler/icons-react'

export const Sidebar = ({ isOpen = false, onClose = () => {} }) => {
  const { user, logout } = useAuth()
  const sections = [
    {
      label: 'Overview',
      items: [
        { label: 'Dashboard', path: '/dashboard', icon: IconLayoutDashboard, allowedRoles: ['Super Admin'] },
      ],
    },
    {
      label: 'Operations',
      items: [
        { label: 'Job Cards', path: '/jobcards', icon: IconFileDescription, allowedRoles: ['Super Admin', 'Service Advisor', 'Technician'] },
        { label: 'Technicians', path: '/technicians', icon: IconUserCog, allowedRoles: ['Super Admin', 'Service Advisor'] },
        { label: 'Appointments', path: '/appointments', icon: IconCalendar, allowedRoles: ['Super Admin', 'Service Advisor'] },
        { label: 'Customers & Vehicles', path: '/customers', icon: IconUsers, allowedRoles: ['Super Admin', 'Service Advisor', 'Technician'] },
      ],
    },
    {
      label: 'Finance',
      items: [
        { label: 'Billing & Payments', path: '/billing', icon: IconReceipt, allowedRoles: ['Super Admin', 'Service Advisor'] },
        { label: 'Reports', path: '/reports', icon: IconChartBar, allowedRoles: ['Super Admin', 'Service Advisor'] },
      ],
    },
    {
      label: 'Stock',
      items: [
        { label: 'Inventory', path: '/inventory', icon: IconPackage, allowedRoles: ['Super Admin', 'Service Advisor'] },
      ],
    },
    {
      label: 'Customer Portal',
      items: [
        { label: 'Vehicle History', path: '/vehicle-history', icon: IconUserCircle, allowedRoles: ['Super Admin', 'Service Advisor'] },
      ],
    },
  ]

  const filteredSections = sections
    .map(section => ({
      ...section,
      items: section.items.filter(item => item.allowedRoles.includes(user?.role || 'Technician'))
    }))
    .filter(section => section.items.length > 0)

  return (
    <>
      {/* Backdrop — mobile only, closes the drawer on tap */}
      <div
        className={`fixed inset-0 bg-navy/60 backdrop-blur-[2px] z-30 md:hidden transition-opacity duration-300 ${isOpen ? 'opacity-100' : 'opacity-0 pointer-events-none'}`}
        onClick={onClose}
        aria-hidden="true"
      />

      <div
        className={`fixed inset-y-0 left-0 z-40 w-[240px] bg-navy bg-gradient-to-b from-[#0B1A2F] to-ink flex flex-col shrink-0 h-screen select-none
          transform transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)]
          ${isOpen ? 'translate-x-0' : '-translate-x-full'}
          md:static md:z-auto md:w-[204px] md:translate-x-0`}
      >
      {/* Logo Section */}
      <div className="py-4 px-4 border-b border-white/10 shrink-0 flex items-center justify-between">
        <div>
          <div className="flex items-center gap-2">
            <span className="w-7 h-7 rounded-md bg-signalDeep flex items-center justify-center shadow-[0_6px_18px_-6px_rgba(30,111,191,0.9)]">
              <IconTool size={15} className="text-white" />
            </span>
            <span className="font-display text-[19px] font-bold uppercase italic tracking-wide text-white leading-none">
              Service<span className="text-signal">Hub</span>
            </span>
          </div>
          <div className="text-[11px] text-white/45 mt-1.5 font-medium">
            Station Management System
          </div>
        </div>
        <button
          onClick={onClose}
          className="md:hidden text-white/50 hover:text-white p-1 -mr-1"
          aria-label="Close menu"
          type="button"
        >
          <IconX size={18} />
        </button>
      </div>

      {/* Navigation Sections */}
      <div className="flex-1 overflow-y-auto py-2">
        {filteredSections.map((section, idx) => (
          <div key={idx} className="py-2 border-b border-white/7 last:border-b-0">
            <div className="text-[10px] font-bold text-white/35 tracking-[0.18em] uppercase px-5 pb-1.5 pt-1">
              {section.label}
            </div>
            <nav className="flex flex-col">
              {section.items.map((item, itemIdx) => (
                <NavLink
                  key={itemIdx}
                  to={item.path}
                  onClick={onClose}
                  className={({ isActive }) =>
                    `relative flex items-center gap-2.5 mx-2 my-0.5 py-2.5 px-3 rounded-md cursor-pointer text-[13px] font-medium transition-all duration-200 before:absolute before:left-0 before:top-2 before:bottom-2 before:w-[3px] before:rounded-full before:bg-signal before:transition-transform before:duration-300 ${
                      isActive
                        ? 'bg-gradient-to-r from-brandBlue/70 to-brandBlue/20 text-white shadow-[inset_0_0_0_1px_rgba(79,163,236,0.15)] before:scale-y-100'
                        : 'text-white/55 hover:text-white hover:bg-white/[0.06] before:scale-y-0'
                    }`
                  }
                >
                  <item.icon size={15} className="shrink-0" />
                  <span>{item.label}</span>
                </NavLink>
              ))}
            </nav>
          </div>
        ))}
      </div>

      {/* Sidebar Footer */}
      <div className="shrink-0 border-t border-white/10 py-2">
        {user?.role === 'Super Admin' && (
          <NavLink
            to="/settings"
            onClick={onClose}
            className={({ isActive }) =>
              `relative flex items-center gap-2.5 mx-2 my-0.5 py-2.5 px-3 rounded-md cursor-pointer text-[13px] font-medium transition-all duration-200 before:absolute before:left-0 before:top-2 before:bottom-2 before:w-[3px] before:rounded-full before:bg-signal before:transition-transform before:duration-300 ${
                isActive
                  ? 'bg-gradient-to-r from-brandBlue/70 to-brandBlue/20 text-white shadow-[inset_0_0_0_1px_rgba(79,163,236,0.15)] before:scale-y-100'
                  : 'text-white/55 hover:text-white hover:bg-white/[0.06] before:scale-y-0'
              }`
            }
          >
            <IconSettings size={15} className="shrink-0" />
            <span>Settings</span>
          </NavLink>
        )}

        <button
          onClick={logout}
          className="w-full flex items-center gap-2.5 px-4 py-2 mt-1 cursor-pointer hover:bg-white/5 transition-colors border-r-2 border-transparent text-left bg-transparent border-none outline-none"
          title="Click to log out"
          id="sidebar-logout-btn"
        >
          <div className="w-7 h-7 rounded-full bg-[#1A4A7A] flex items-center justify-center text-[10px] font-bold text-white shrink-0 font-sans">
            {user?.name ? user.name.split(' ').map(n => n[0]).join('') : 'RA'}
          </div>
          <div className="min-w-0">
            <div className="text-[12px] text-white/80 font-medium truncate font-sans">
              {user?.name || 'Ravi Amarasinghe'}
            </div>
            <div className="text-[9px] text-white/30 truncate mt-0.5 font-sans">
              {user?.role || 'Super Admin'} (Log Out)
            </div>
          </div>
        </button>
      </div>
      </div>
    </>
  )
}

export default Sidebar
