import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { Link } from 'react-router-dom'
import AppLayout from '../components/AppLayout'
import { certAPI, verifyAPI } from '../services/api'
import { useAuth } from '../context/AuthContext'
import { RiAwardLine, RiShieldCheckLine, RiDatabase2Line, RiAlertLine, RiArrowRightLine, RiTimeLine, RiCheckLine, RiCloseLine } from 'react-icons/ri'
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer } from 'recharts'
import { format } from 'date-fns'

const COLORS = { GENUINE: '#00ff88', FAKE: '#ff2d78', MODIFIED: '#ffd700', UNKNOWN: '#94a3b8' }
const colorClass = { cyber: 'text-cyber-400 bg-cyber-500/10', green: 'text-neon-green bg-neon-green/10', red: 'text-neon-pink bg-neon-pink/10', purple: 'text-neon-purple bg-neon-purple/10' }

export default function Dashboard() {
  const { user } = useAuth()
  const [stats, setStats] = useState(null)
  const [logs, setLogs] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    Promise.all([certAPI.dashboard(), verifyAPI.logs({ limit: 8 })])
      .then(([s, l]) => { setStats(s.data); setLogs(l.data.logs || []) })
      .catch(console.error).finally(() => setLoading(false))
  }, [])

  const statCards = [
    { label: 'Total Certificates', value: stats?.stats?.total ?? '—', icon: RiAwardLine, color: 'cyber' },
    { label: 'Active', value: stats?.stats?.active ?? '—', icon: RiShieldCheckLine, color: 'green' },
    { label: 'Revoked', value: stats?.stats?.revoked ?? '—', icon: RiAlertLine, color: 'red' },
    { label: 'Verifications', value: stats?.stats?.verifications ?? '—', icon: RiDatabase2Line, color: 'purple' },
  ]

  const pieData = (stats?.verificationBreakdown || []).map(v => ({ name: v._id, value: v.count, color: COLORS[v._id] || '#94a3b8' }))

  return (
    <AppLayout>
      <div className="page-container">
        <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="mb-8">
          <h1 className="section-title mb-1">Dashboard</h1>
          <p className="text-white/40 text-sm">Welcome back, <span className="text-cyber-400">{user?.name}</span> · {user?.organization || user?.role}</p>
        </motion.div>

        {/* Stat cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          {statCards.map((s, i) => (
            <motion.div key={i} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.08 }} className="stat-card">
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${colorClass[s.color]}`}><s.icon className="text-xl" /></div>
              <p className="text-3xl font-display font-bold mt-2">{loading ? '…' : s.value}</p>
              <p className="text-white/50 text-sm">{s.label}</p>
            </motion.div>
          ))}
        </div>

        <div className="grid lg:grid-cols-3 gap-6 mb-8">
          {/* Pie chart */}
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.3 }} className="glass-card p-6">
            <h3 className="text-white font-semibold mb-4 flex items-center gap-2"><RiShieldCheckLine className="text-cyber-400" /> Verification Results</h3>
            {pieData.length > 0 ? (
              <>
                <ResponsiveContainer width="100%" height={150}><PieChart><Pie data={pieData} cx="50%" cy="50%" innerRadius={40} outerRadius={65} paddingAngle={3} dataKey="value">{pieData.map((e, i) => <Cell key={i} fill={e.color} />)}</Pie><Tooltip contentStyle={{ background: 'rgba(6,13,21,0.95)', border: '1px solid rgba(0,212,255,0.2)', borderRadius: '8px' }} /></PieChart></ResponsiveContainer>
                <div className="space-y-1.5 mt-3">{pieData.map((d, i) => (<div key={i} className="flex items-center justify-between text-xs"><div className="flex items-center gap-2"><span className="w-2 h-2 rounded-full" style={{ background: d.color }} /><span className="text-white/60">{d.name}</span></div><span className="text-white font-mono">{d.value}</span></div>))}</div>
              </>
            ) : <div className="h-40 flex items-center justify-center text-white/30 text-sm">No data yet</div>}
          </motion.div>

          {/* Recent certs */}
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.35 }} className="glass-card p-6 lg:col-span-2">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-white font-semibold flex items-center gap-2"><RiAwardLine className="text-cyber-400" /> Recent Certificates</h3>
              <Link to="/certificates" className="text-cyber-400 text-xs hover:text-cyber-300 flex items-center gap-1">View all <RiArrowRightLine /></Link>
            </div>
            <div className="space-y-2">
              {loading ? [...Array(4)].map((_, i) => <div key={i} className="skeleton h-14 rounded-xl" />) :
                stats?.recentCertificates?.length > 0 ? stats.recentCertificates.map((c, i) => (
                  <div key={i} className="flex items-center gap-3 p-3 rounded-xl bg-white/3 border border-white/5 hover:border-cyber-500/20 transition-all">
                    <div className="w-8 h-8 rounded-lg bg-cyber-500/15 flex items-center justify-center flex-shrink-0"><RiAwardLine className="text-cyber-400 text-sm" /></div>
                    <div className="flex-1 min-w-0"><p className="text-white text-sm font-medium truncate">{c.studentName}</p><p className="text-white/40 text-xs">{c.degree} · {c.collegeName}</p></div>
                    <span className={`text-xs px-2 py-0.5 rounded-full flex-shrink-0 ${c.status === 'active' ? 'bg-neon-green/10 text-neon-green' : 'bg-red-500/10 text-red-400'}`}>{c.status}</span>
                  </div>
                )) : <div className="text-center py-8 text-white/30 text-sm">No certificates issued yet</div>}
            </div>
          </motion.div>
        </div>

        {/* Verification logs */}
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.4 }} className="glass-card p-6 mb-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-white font-semibold flex items-center gap-2"><RiTimeLine className="text-cyber-400" /> Recent Verifications</h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead><tr className="text-white/30 text-xs uppercase tracking-wider border-b border-white/5"><th className="text-left py-2 pr-4">Certificate ID</th><th className="text-left py-2 pr-4">Result</th><th className="text-left py-2 pr-4">AI Score</th><th className="text-left py-2">Time</th></tr></thead>
              <tbody className="divide-y divide-white/5">
                {logs.length > 0 ? logs.map((l, i) => (
                  <tr key={i} className="hover:bg-white/2 transition-colors">
                    <td className="py-3 pr-4 font-mono text-xs text-white/60">{l.certificateId?.slice(0, 22)}…</td>
                    <td className="py-3 pr-4"><span className={l.overallResult === 'GENUINE' ? 'badge-genuine' : l.overallResult === 'FAKE' ? 'badge-fake' : 'badge-modified'}>{l.overallResult === 'GENUINE' ? <RiCheckLine /> : <RiCloseLine />}{l.overallResult}</span></td>
                    <td className="py-3 pr-4 text-white/50">{l.aiAnalysis?.authenticityScore != null ? `${l.aiAnalysis.authenticityScore}%` : '—'}</td>
                    <td className="py-3 text-white/30 text-xs">{format(new Date(l.createdAt), 'MMM d, HH:mm')}</td>
                  </tr>
                )) : <tr><td colSpan={4} className="py-8 text-center text-white/30">No verifications yet</td></tr>}
              </tbody>
            </table>
          </div>
        </motion.div>

        {/* Quick actions */}
        <div className="grid sm:grid-cols-3 gap-4">
          {[
            { to: '/issue', icon: RiAwardLine, label: 'Issue Certificate', desc: 'Create a secured certificate', c: 'cyber' },
            { to: '/verify', icon: RiShieldCheckLine, label: 'Verify Certificate', desc: 'Upload and verify', c: 'green' },
            { to: '/ledger', icon: RiDatabase2Line, label: 'Blockchain Ledger', desc: 'View chain records', c: 'purple' },
          ].map((a, i) => (
            <Link key={i} to={a.to}>
              <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5 + i * 0.1 }}
                className="glass-card p-5 flex items-center gap-3 hover:border-cyber-500/30 hover:-translate-y-1 transition-all duration-300 group cursor-pointer">
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${colorClass[a.c]}`}><a.icon className="text-xl" /></div>
                <div className="flex-1"><p className="text-white font-medium text-sm">{a.label}</p><p className="text-white/40 text-xs">{a.desc}</p></div>
                <RiArrowRightLine className="text-white/20 group-hover:text-cyber-400 transition-colors" />
              </motion.div>
            </Link>
          ))}
        </div>
      </div>
    </AppLayout>
  )
}
