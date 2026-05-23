import { useEffect, useState } from 'react'
import { useParams, useSearchParams } from 'react-router-dom'
import { motion } from 'framer-motion'
import { verifyAPI } from '../services/api'
import {
  RiShieldCheckLine, RiCheckLine, RiCloseLine, RiAlertLine,
  RiLockLine, RiDatabase2Line, RiTimeLine
} from 'react-icons/ri'
import { format } from 'date-fns'

export default function VerificationResult() {
  const { certificateId } = useParams()
  const [searchParams] = useSearchParams()
  const token = searchParams.get('token')
  const [loading, setLoading] = useState(true)
  const [data, setData] = useState(null)
  const [error, setError] = useState(null)

  useEffect(() => {
    if (!certificateId) return
    verifyAPI.verifyQR(certificateId, token)
      .then(res => setData(res.data))
      .catch(err => setError(err.response?.data?.message || 'Verification failed'))
      .finally(() => setLoading(false))
  }, [certificateId, token])

  const isGenuine = data?.overallResult === 'GENUINE'

  return (
    <div className="min-h-screen bg-dark-950 flex items-center justify-center p-4 relative overflow-hidden">
      <div className="fixed inset-0 cyber-grid-bg opacity-30" />
      <div className="fixed top-0 left-1/4 w-96 h-96 bg-cyber-500/8 rounded-full blur-3xl" />

      <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} className="relative w-full max-w-lg">
        {/* Header */}
        <div className="text-center mb-6">
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-gradient-to-br from-cyber-600 to-neon-purple mb-3 shadow-neon-blue">
            <RiShieldCheckLine className="text-white text-xl" />
          </div>
          <h1 className="font-display font-bold text-xl text-white">Zynex Certificate Verification</h1>
          <p className="text-white/30 text-xs font-mono mt-1">QR / Link Verification</p>
        </div>

        {/* Loading */}
        {loading && (
          <div className="glass-card p-12 text-center relative overflow-hidden">
            <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-cyber-500 via-neon-purple to-cyber-500 animate-pulse" />
            <div className="w-16 h-16 rounded-full border-4 border-cyber-500/30 border-t-cyber-400 animate-spin mx-auto mb-4" />
            <p className="text-white/60">Verifying certificate authenticity…</p>
            <p className="text-white/30 text-xs font-mono mt-2">{certificateId}</p>
          </div>
        )}

        {/* Error */}
        {!loading && error && (
          <div className="glass-card p-8 text-center border border-neon-pink/30 bg-neon-pink/5">
            <div className="w-16 h-16 rounded-full bg-neon-pink/15 flex items-center justify-center mx-auto mb-4">
              <RiCloseLine className="text-neon-pink text-4xl" />
            </div>
            <h2 className="text-neon-pink font-display font-bold text-xl mb-2">Verification Failed</h2>
            <p className="text-white/50 text-sm">{error}</p>
            <p className="text-white/30 text-xs font-mono mt-4">Certificate: {certificateId}</p>
          </div>
        )}

        {/* Result */}
        {!loading && data && (
          <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }}>
            <div className={`glass-card p-8 border ${isGenuine ? 'border-neon-green/30 bg-neon-green/5' : 'border-neon-pink/30 bg-neon-pink/5'}`}>
              {/* Verdict */}
              <div className="text-center mb-6">
                <div className={`w-20 h-20 rounded-full ${isGenuine ? 'bg-neon-green/15' : 'bg-neon-pink/15'} flex items-center justify-center mx-auto mb-4 ${isGenuine ? 'shadow-neon-green' : 'shadow-neon-red'}`}>
                  {isGenuine ? <RiCheckLine className="text-neon-green text-4xl" /> : <RiAlertLine className="text-neon-pink text-4xl" />}
                </div>
                <h2 className={`font-display font-bold text-2xl ${isGenuine ? 'text-neon-green' : 'text-neon-pink'}`}>
                  {isGenuine ? 'GENUINE' : data.overallResult}
                </h2>
                <p className="text-white/50 text-sm mt-1">
                  {isGenuine ? 'This certificate has been verified as authentic.' : 'This certificate could not be verified.'}
                </p>
              </div>

              {/* Certificate Info */}
              {data.certificate && (
                <div className="space-y-2 mb-6">
                  {[
                    ['Student Name', data.certificate.studentName],
                    ['Register No.', data.certificate.registerNumber],
                    ['Degree', data.certificate.degree],
                    ['Branch', data.certificate.branch],
                    ['College', data.certificate.collegeName],
                    ['Issue Date', data.certificate.issueDate ? format(new Date(data.certificate.issueDate), 'MMMM d, yyyy') : null],
                    ['Status', data.certificate.status],
                  ].filter(([, v]) => v).map(([k, v]) => (
                    <div key={k} className="flex items-center justify-between py-2 border-b border-white/5 last:border-0">
                      <span className="text-white/40 text-sm">{k}</span>
                      <span className="text-white text-sm font-medium">{v}</span>
                    </div>
                  ))}
                </div>
              )}

              {/* Security checks */}
              <div className="grid grid-cols-2 gap-2">
                {[
                  { label: 'Hash Match', ok: data.hashMatch },
                  { label: 'QR Valid', ok: data.qrValid },
                ].map(({ label, ok }) => (
                  <div key={label} className={`flex items-center gap-2 p-2 rounded-lg text-xs font-medium ${ok ? 'bg-neon-green/10 text-neon-green' : 'bg-neon-pink/10 text-neon-pink'}`}>
                    {ok ? <RiCheckLine /> : <RiCloseLine />} {label}
                  </div>
                ))}
              </div>

              {/* QR block hash */}
              {data.certificate?.blockHash && (
                <div className="mt-4 p-3 rounded-xl bg-dark-900/50 border border-white/5">
                  <p className="text-white/30 text-xs mb-1">Blockchain Hash</p>
                  <p className="font-mono text-xs text-cyber-400 break-all">{data.certificate.blockHash}</p>
                </div>
              )}
            </div>

            <p className="text-center text-white/20 text-xs mt-6 font-mono">
              Verified by Zynex CertVerify · {new Date().toISOString().split('T')[0]}
            </p>
          </motion.div>
        )}
      </motion.div>
    </div>
  )
}
