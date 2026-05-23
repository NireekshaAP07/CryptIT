import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { Link } from 'react-router-dom'
import AppLayout from '../components/AppLayout'
import { certAPI } from '../services/api'
import toast from 'react-hot-toast'
import {
  RiFileShieldLine, RiSearchLine, RiShieldCheckLine,
  RiArrowLeftLine, RiArrowRightLine, RiCloseLine
} from 'react-icons/ri'
import { format } from 'date-fns'

export default function CertificatesListPage() {
  const [certs, setCerts] = useState([])
  const [loading, setLoading] = useState(true)
  const [page, setPage] = useState(1)
  const [pages, setPages] = useState(1)
  const [total, setTotal] = useState(0)
  const [search, setSearch] = useState('')

  const fetch = (p = 1, s = search) => {
    setLoading(true)
    certAPI.list({ page: p, limit: 15, search: s })
      .then(res => {
        setCerts(res.data.certificates || [])
        setPages(res.data.pagination?.pages || 1)
        setTotal(res.data.pagination?.total || 0)
        setPage(p)
      })
      .catch(err => toast.error(err.message))
      .finally(() => setLoading(false))
  }

  useEffect(() => { fetch() }, [])

  const handleSearch = e => {
    e.preventDefault()
    fetch(1, search)
  }

  const handleRevoke = async (id) => {
    if (!window.confirm('Revoke this certificate? This action is irreversible.')) return
    try {
      await certAPI.revoke(id)
      toast.success('Certificate revoked')
      fetch(page)
    } catch (err) {
      toast.error(err.message)
    }
  }

  const statusBadge = s => ({
    active: 'bg-neon-green/10 text-neon-green border-neon-green/20',
    revoked: 'bg-neon-pink/10 text-neon-pink border-neon-pink/20',
    expired: 'bg-yellow-500/10 text-yellow-400 border-yellow-500/20',
    pending: 'bg-blue-500/10 text-blue-400 border-blue-500/20',
  }[s] || 'bg-white/10 text-white/50')

  return (
    <AppLayout>
      <div className="page-container">
        <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}
          className="mb-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="section-title mb-1">Certificates</h1>
            <p className="text-white/40 text-sm">{total} certificates in the system</p>
          </div>
          <form onSubmit={handleSearch} className="flex gap-2">
            <div className="relative">
              <RiSearchLine className="absolute left-3 top-1/2 -translate-y-1/2 text-white/30" />
              <input value={search} onChange={e => setSearch(e.target.value)}
                placeholder="Search name, ID, reg. no…" className="input-field pl-9 py-2 text-sm w-64" />
            </div>
            <button type="submit" className="btn-primary py-2 px-4 text-sm">Search</button>
          </form>
        </motion.div>

        {/* Table */}
        <div className="glass-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-white/30 text-xs uppercase tracking-wider border-b border-white/5">
                  <th className="text-left py-3 px-5">Certificate ID</th>
                  <th className="text-left py-3 px-4">Student</th>
                  <th className="text-left py-3 px-4 hidden md:table-cell">Degree</th>
                  <th className="text-left py-3 px-4 hidden lg:table-cell">College</th>
                  <th className="text-left py-3 px-4">Status</th>
                  <th className="text-left py-3 px-4 hidden lg:table-cell">Issued</th>
                  <th className="text-left py-3 px-4">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {loading ? (
                  [...Array(8)].map((_, i) => (
                    <tr key={i}><td colSpan={7} className="py-3 px-5"><div className="skeleton h-8 rounded-lg" /></td></tr>
                  ))
                ) : certs.length === 0 ? (
                  <tr><td colSpan={7} className="py-16 text-center">
                    <RiFileShieldLine className="text-white/10 text-4xl mx-auto mb-3" />
                    <p className="text-white/30">No certificates found</p>
                  </td></tr>
                ) : (
                  certs.map((c, i) => (
                    <motion.tr key={c._id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: i * 0.03 }}
                      className="hover:bg-white/2 transition-colors">
                      <td className="py-3 px-5 font-mono text-xs text-cyber-400">{c.certificateId?.slice(0, 20)}</td>
                      <td className="py-3 px-4">
                        <p className="text-white text-sm font-medium">{c.studentName}</p>
                        <p className="text-white/30 text-xs">{c.registerNumber}</p>
                      </td>
                      <td className="py-3 px-4 text-white/50 hidden md:table-cell">{c.degree}</td>
                      <td className="py-3 px-4 text-white/50 text-xs hidden lg:table-cell">{c.collegeName}</td>
                      <td className="py-3 px-4">
                        <span className={`text-xs px-2 py-0.5 rounded-full border ${statusBadge(c.status)}`}>{c.status}</span>
                      </td>
                      <td className="py-3 px-4 text-white/30 text-xs hidden lg:table-cell">
                        {c.createdAt ? format(new Date(c.createdAt), 'MMM d, yyyy') : '—'}
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-2">
                          {c.qrCodeData && (
                            <button onClick={() => { const w = window.open(); w.document.write(`<img src="${c.qrCodeData}" />`); }}
                              className="text-white/30 hover:text-cyber-400 transition-colors" title="View QR">
                              <RiShieldCheckLine />
                            </button>
                          )}
                          {c.status === 'active' && (
                            <button onClick={() => handleRevoke(c.certificateId)}
                              className="text-white/30 hover:text-neon-pink transition-colors" title="Revoke">
                              <RiCloseLine />
                            </button>
                          )}
                        </div>
                      </td>
                    </motion.tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Pagination */}
        {pages > 1 && (
          <div className="flex items-center justify-center gap-4 mt-6">
            <button onClick={() => fetch(page - 1)} disabled={page <= 1}
              className="btn-secondary py-2 px-4 text-sm flex items-center gap-1 disabled:opacity-30">
              <RiArrowLeftLine /> Prev
            </button>
            <span className="text-white/40 text-sm font-mono">{page} / {pages}</span>
            <button onClick={() => fetch(page + 1)} disabled={page >= pages}
              className="btn-secondary py-2 px-4 text-sm flex items-center gap-1 disabled:opacity-30">
              Next <RiArrowRightLine />
            </button>
          </div>
        )}
      </div>
    </AppLayout>
  )
}
