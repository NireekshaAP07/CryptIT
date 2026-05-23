import { Link, useLocation, useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { useAuth } from '../context/AuthContext'
import { useState } from 'react'
import {
  RiShieldCheckLine, RiDashboardLine,
  RiQrCodeLine, RiDatabase2Line, RiRobot2Line, RiLogoutBoxLine,
  RiMenuLine, RiCloseLine, RiUserLine, RiLockLine, RiMagicLine
} from 'react-icons/ri'

const navLinks = [
  { path: '/dashboard', label: 'Dashboard', icon: RiDashboardLine, roles: ['admin', 'institution', 'employer'] },
  { path: '/issue', label: 'Issue Cert', icon: RiLockLine, roles: ['admin', 'institution'] },
  { path: '/certificates', label: 'Certificates', icon: RiDatabase2Line, roles: ['admin', 'institution', 'employer'] },
  { path: '/verify', label: 'Verify', icon: RiShieldCheckLine, roles: ['admin', 'institution', 'employer'] },
  { path: '/ai', label: 'AI Analysis', icon: RiRobot2Line, roles: ['admin', 'institution', 'employer'] },
  { path: '/lsb', label: 'LSB Stego', icon: RiMagicLine, roles: ['admin', 'institution', 'employer'] },
  { path: '/ledger', label: 'Blockchain', icon: RiQrCodeLine, roles: ['admin', 'institution', 'employer'] },
]

export default function Navbar() {
  const { user, logout } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()
  const [mobileOpen, setMobileOpen] = useState(false)

  const handleLogout = () => { logout(); navigate('/') }
  const filtered = navLinks.filter(l => !l.roles || l.roles.includes(user?.role))

  return (
    <>
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex flex-col fixed left-0 top-0 h-full w-64 bg-dark-900/80 backdrop-blur-xl border-r border-white/5 z-40">
        {/* Logo */}
        <Link to="/dashboard" className="flex items-center gap-3 px-6 py-6 border-b border-white/5">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-cyber-500 to-neon-purple flex items-center justify-center shadow-neon-blue">
            <RiShieldCheckLine className="text-white text-lg" />
          </div>
          <div>
            <span className="font-display font-bold text-white text-lg">Zynex</span>
            <p className="text-white/30 text-[10px] font-mono uppercase tracking-widest">Cert Verify</p>
          </div>
        </Link>

        {/* Nav Links */}
        <nav className="flex-1 py-6 px-3 flex flex-col gap-1 overflow-y-auto">
          {filtered.map(({ path, label, icon: Icon }) => {
            const active = location.pathname === path
            return (
              <Link key={path} to={path}
                className={`flex items-center gap-3 px-4 py-3 rounded-xl font-medium text-sm transition-all duration-200 group
                  ${active
                    ? 'bg-cyber-500/15 text-cyber-400 border border-cyber-500/20'
                    : 'text-white/50 hover:text-white hover:bg-white/5'}`}>
                <Icon className={`text-lg flex-shrink-0 ${active ? 'text-cyber-400' : 'text-white/30 group-hover:text-white/70'}`} />
                {label}
                {active && <motion.div layoutId="activeTab" className="ml-auto w-1.5 h-1.5 rounded-full bg-cyber-400" />}
              </Link>
            )
          })}
        </nav>

        {/* User / Logout */}
        <div className="p-4 border-t border-white/5">
          <div className="flex items-center gap-3 px-3 py-3 mb-2 rounded-xl bg-white/3">
            <div className="w-8 h-8 rounded-full bg-gradient-to-br from-cyber-600 to-neon-purple flex items-center justify-center flex-shrink-0">
              <RiUserLine className="text-white text-sm" />
            </div>
            <div className="min-w-0">
              <p className="text-white text-sm font-medium truncate">{user?.name}</p>
              <p className="text-white/30 text-xs capitalize">{user?.role}</p>
            </div>
          </div>
          <button onClick={handleLogout}
            className="w-full flex items-center gap-3 px-4 py-2.5 rounded-xl text-white/50 hover:text-red-400 hover:bg-red-500/10 transition-all duration-200 text-sm font-medium">
            <RiLogoutBoxLine className="text-lg" /> Sign out
          </button>
        </div>
      </aside>

      {/* Mobile Top Bar */}
      <header className="lg:hidden fixed top-0 left-0 right-0 z-50 flex items-center justify-between px-4 py-4 bg-dark-900/90 backdrop-blur-xl border-b border-white/5">
        <Link to="/dashboard" className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-cyber-500 to-neon-purple flex items-center justify-center">
            <RiShieldCheckLine className="text-white" />
          </div>
          <span className="font-display font-bold text-white">Zynex</span>
        </Link>
        <button onClick={() => setMobileOpen(v => !v)} className="p-2 rounded-lg bg-white/5 text-white">
          {mobileOpen ? <RiCloseLine className="text-xl" /> : <RiMenuLine className="text-xl" />}
        </button>
      </header>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ x: '-100%' }} animate={{ x: 0 }} exit={{ x: '-100%' }}
            transition={{ type: 'spring', damping: 25, stiffness: 300 }}
            className="lg:hidden fixed inset-0 z-40 flex">
            <div className="w-72 h-full bg-dark-900 border-r border-white/5 flex flex-col pt-16 pb-4 px-3">
              <nav className="flex-1 flex flex-col gap-1 py-4">
                {filtered.map(({ path, label, icon: Icon }) => (
                  <Link key={path} to={path} onClick={() => setMobileOpen(false)}
                    className={`flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all
                      ${location.pathname === path ? 'bg-cyber-500/15 text-cyber-400' : 'text-white/50 hover:text-white hover:bg-white/5'}`}>
                    <Icon className="text-lg" /> {label}
                  </Link>
                ))}
              </nav>
              <button onClick={() => { handleLogout(); setMobileOpen(false) }}
                className="flex items-center gap-3 px-4 py-3 text-white/50 hover:text-red-400 text-sm font-medium rounded-xl hover:bg-red-500/10 transition-all">
                <RiLogoutBoxLine className="text-lg" /> Sign out
              </button>
            </div>
            <div className="flex-1 bg-black/50" onClick={() => setMobileOpen(false)} />
          </motion.div>
        )}
      </AnimatePresence>
    </>
  )
}
