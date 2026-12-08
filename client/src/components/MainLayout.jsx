import React, { Suspense, useState } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import { m } from 'motion/react'
import Sidebar from './Sidebar'
import Topbar from './Topbar'
import { EASE_OUT } from './motion'

// Shown while a page's code chunk loads; the sidebar and topbar stay put.
const PageFallback = () => (
  <div className="h-[60vh] flex items-center justify-center" role="status" aria-label="Loading page">
    <div className="w-7 h-7 rounded-full border-[2.5px] border-brandBlue border-t-transparent animate-spin" />
  </div>
)

export const MainLayout = () => {
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const { pathname } = useLocation()

  return (
    <div className="flex h-screen w-full overflow-hidden bg-slate-50 font-sans">
      {/* Sidebar - off-canvas drawer on mobile, static on md+ */}
      <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />

      {/* Main content wrapper - right */}
      <div className="flex flex-col flex-1 h-full min-w-0 overflow-hidden">
        {/* Topbar */}
        <Topbar onMenuClick={() => setSidebarOpen(true)} />

        {/* Scrollable page body */}
        <main className="flex-1 overflow-y-auto overflow-x-hidden p-4 sm:p-6">
          <Suspense fallback={<PageFallback />}>
            {/* Each page fades up on arrival. Opacity + a few px of travel only,
                so it never blocks input or shifts layout. */}
            <m.div
              key={pathname}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, ease: EASE_OUT }}
            >
              <Outlet />
            </m.div>
          </Suspense>
        </main>
      </div>
    </div>
  )
}

export default MainLayout
