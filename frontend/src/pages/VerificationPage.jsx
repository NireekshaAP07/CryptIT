import { useState, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useDropzone } from 'react-dropzone'
import AppLayout from '../components/AppLayout'
import { verifyAPI } from '../services/api'
import toast from 'react-hot-toast'
import {
  RiShieldCheckLine, RiUploadLine, RiCheckLine, RiCloseLine,
  RiAlertLine, RiSearchLine, RiLockLine, RiDatabase2Line,
  RiRobot2Line, RiQrCodeLine, RiImageLine
} from 'react-icons/ri'

const verdictConfig = {
  GENUINE: { color: 'neon-green', bg: 'bg-neon-green/10', border: 'border-neon-green/30', icon: RiCheckLine, label: '✅ GENUINE CERTIFICATE' },
  FAKE: { color: 'neon-pink', bg: 'bg-neon-pink/10', border: 'border-neon-pink/30', icon: RiCloseLine, label: '❌ FAKE CERTIFICATE' },
  MODIFIED: { color: 'yellow-400', bg: 'bg-yellow-500/10', border: 'border-yellow-500/30', icon: RiAlertLine, label: '⚠️ MODIFIED CERTIFICATE' },
  CORRUPTED: { color: 'red-400', bg: 'bg-red-500/10', border: 'border-red-500/30', icon: RiAlertLine, label: '🔴 CORRUPTED DATA' },
  REVOKED: { color: 'red-400', bg: 'bg-red-500/10', border: 'border-red-500/30', icon: RiCloseLine, label: '🚫 REVOKED CERTIFICATE' },
}

export default function VerificationPage() {
  const [certId, setCertId] = useState('')
  const [qrToken, setQrToken] = useState('')
  const [certFile, setCertFile] = useState(null)
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState(null)

  const onDrop = useCallback(files => setCertFile(files[0]), [])
  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop, accept: { 'image/*': ['.png', '.jpg', '.jpeg', '.bmp'] }, maxFiles: 1
  })

  const handleVerify = async () => {
    if (!certId.trim()) return toast.error('Certificate ID is required')
    setLoading(true)
    setResult(null)
    try {
      const fd = new FormData()
      fd.append('certificateId', certId.trim())
      if (qrToken.trim()) fd.append('qrToken', qrToken.trim())
      if (certFile) fd.append('certificate', certFile)
      const res = await verifyAPI.verify(fd)
      setResult(res.data)
      if (res.data.overallResult === 'GENUINE') toast.success('Certificate verified as GENUINE!')
      else toast.error(`Verdict: ${res.data.overallResult}`)
    } catch (err) {
      toast.error(err.response?.data?.message || err.message || 'Verification failed')
      if (err.response?.data) setResult(err.response.data)
    } finally {
      setLoading(false)
    }
  }

  const vc = result ? verdictConfig[result.overallResult] || verdictConfig.CORRUPTED : null

  return (
    <AppLayout>
      <div className="page-container max-w-5xl">
        <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="mb-8">
          <h1 className="section-title mb-1">Verify Certificate</h1>
          <p className="text-white/40 text-sm">Upload a certificate for full 6-layer security verification</p>
        </motion.div>

        <div className="grid lg:grid-cols-5 gap-6">
          {/* ── Input Panel ── */}
          <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} className="lg:col-span-2 space-y-5">
            <div className="glass-card p-6">
              <h3 className="text-white font-semibold mb-4 flex items-center gap-2">
                <RiSearchLine className="text-cyber-400" /> Certificate Lookup
              </h3>
              <div className="space-y-4">
                <div>
                  <label className="label">Certificate ID *</label>
                  <input value={certId} onChange={e => setCertId(e.target.value)}
                    placeholder="e.g. CERT-AB1234CD5678EF90" className="input-field font-mono text-sm" />
                </div>
                <div>
                  <label className="label">QR Token <span className="text-white/30">(optional)</span></label>
                  <input value={qrToken} onChange={e => setQrToken(e.target.value)}
                    placeholder="Paste QR verification token" className="input-field font-mono text-xs" />
                </div>
              </div>
            </div>

            <div className="glass-card p-6">
              <h3 className="text-white font-semibold mb-4 flex items-center gap-2">
                <RiImageLine className="text-cyber-400" /> Certificate Image <span className="text-white/30 text-xs font-normal">(optional)</span>
              </h3>
              <div {...getRootProps()} className={`border-2 border-dashed rounded-xl p-6 text-center cursor-pointer transition-all
                ${isDragActive ? 'border-cyber-400 bg-cyber-500/10' : certFile ? 'border-neon-green/40 bg-neon-green/5' : 'border-white/10 hover:border-cyber-500/30 hover:bg-white/3'}`}>
                <input {...getInputProps()} />
                {certFile ? (
                  <><RiCheckLine className="text-neon-green text-2xl mx-auto mb-2" />
                    <p className="text-neon-green text-sm font-medium">{certFile.name}</p>
                    <p className="text-white/30 text-xs mt-1">{(certFile.size / 1024).toFixed(1)} KB</p></>
                ) : (
                  <><RiUploadLine className="text-white/30 text-2xl mx-auto mb-2" />
                    <p className="text-white/40 text-sm">Drop certificate image</p>
                    <p className="text-white/20 text-xs mt-1">For steganography & AI analysis</p></>
                )}
              </div>
            </div>

            <button onClick={handleVerify} disabled={loading || !certId.trim()} className="btn-primary w-full flex items-center justify-center gap-2 py-4">
              {loading ? (
                <><div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" /> Running 6-layer verification…</>
              ) : (
                <><RiShieldCheckLine /> Verify Certificate</>
              )}
            </button>
          </motion.div>

          {/* ── Result Panel ── */}
          <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} className="lg:col-span-3">
            <AnimatePresence mode="wait">
              {loading && (
                <motion.div key="loading" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                  className="glass-card p-10 text-center relative overflow-hidden">
                  <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-cyber-500 via-neon-purple to-neon-pink animate-pulse" />
                  <div className="w-20 h-20 rounded-full border-4 border-cyber-500/30 border-t-cyber-400 animate-spin mx-auto mb-6" />
                  <p className="text-white font-semibold mb-1">Running Security Checks</p>
                  <div className="space-y-2 mt-4 max-w-xs mx-auto text-left">
                    {['SHA-256 Hash Verification', 'RSA Signature Check', 'Steganography Extraction', 'QR Token Validation', 'Blockchain Lookup', 'Gemini AI Analysis'].map((s, i) => (
                      <div key={i} className="flex items-center gap-2 text-xs text-white/50">
                        <div className="w-1.5 h-1.5 rounded-full bg-cyber-400 animate-pulse" style={{ animationDelay: `${i * 200}ms` }} />
                        {s}
                      </div>
                    ))}
                  </div>
                </motion.div>
              )}

              {!loading && !result && (
                <motion.div key="empty" initial={{ opacity: 0 }} animate={{ opacity: 1 }}
                  className="glass-card p-16 text-center">
                  <RiShieldCheckLine className="text-white/10 text-6xl mx-auto mb-4" />
                  <p className="text-white/30 text-lg">Enter a Certificate ID and click Verify</p>
                  <p className="text-white/15 text-sm mt-2">Results will appear here with full security analysis</p>
                </motion.div>
              )}

              {!loading && result && (
                <motion.div key="result" initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="space-y-4">
                  {/* Verdict Banner */}
                  <div className={`glass-card p-6 ${vc.bg} ${vc.border} border`}>
                    <div className="flex items-center gap-4">
                      <div className={`w-14 h-14 rounded-2xl ${vc.bg} flex items-center justify-center`}>
                        <vc.icon className={`text-3xl text-${vc.color}`} />
                      </div>
                      <div>
                        <p className={`text-${vc.color} font-display font-bold text-xl`}>{vc.label}</p>
                        <p className="text-white/50 text-sm mt-0.5">{result.message}</p>
                      </div>
                    </div>
                    {result.processingTime && <p className="text-white/20 text-xs mt-3 font-mono">Processed in {result.processingTime}</p>}
                  </div>

                  {/* Security Checks Grid */}
                  {result.checks && (
                    <div className="glass-card p-6">
                      <h3 className="text-white font-semibold mb-4 flex items-center gap-2">
                        <RiLockLine className="text-cyber-400" /> Security Checks
                      </h3>
                      <div className="grid grid-cols-2 gap-3">
                        {[
                          { key: 'hashMatch', label: 'SHA-256 Hash', icon: RiLockLine },
                          { key: 'signatureValid', label: 'Digital Signature', icon: RiShieldCheckLine },
                          { key: 'steganographyValid', label: 'Steganography', icon: RiImageLine },
                          { key: 'qrValid', label: 'QR Verification', icon: RiQrCodeLine },
                          { key: 'blockchainValid', label: 'Blockchain Ledger', icon: RiDatabase2Line },
                        ].map(({ key, label, icon: Icon }) => (
                          <div key={key} className={`flex items-center gap-3 p-3 rounded-xl border ${result.checks[key] ? 'bg-neon-green/5 border-neon-green/20' : 'bg-neon-pink/5 border-neon-pink/20'}`}>
                            <Icon className={`text-lg ${result.checks[key] ? 'text-neon-green' : 'text-neon-pink'}`} />
                            <div className="flex-1">
                              <p className="text-white text-xs font-medium">{label}</p>
                            </div>
                            {result.checks[key] ? <RiCheckLine className="text-neon-green" /> : <RiCloseLine className="text-neon-pink" />}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* AI Analysis */}
                  {result.aiAnalysis && (
                    <div className="glass-card p-6">
                      <h3 className="text-white font-semibold mb-4 flex items-center gap-2">
                        <RiRobot2Line className="text-neon-purple" /> Gemini AI Analysis
                      </h3>
                      <div className="grid grid-cols-2 gap-3 mb-4">
                        <div className="p-3 rounded-xl bg-white/3 border border-white/5 text-center">
                          <p className="text-white/40 text-xs mb-1">Authenticity</p>
                          <p className={`text-2xl font-display font-bold ${(result.aiAnalysis.authenticityScore || 0) >= 70 ? 'text-neon-green' : 'text-neon-pink'}`}>
                            {result.aiAnalysis.authenticityScore ?? '—'}%
                          </p>
                        </div>
                        <div className="p-3 rounded-xl bg-white/3 border border-white/5 text-center">
                          <p className="text-white/40 text-xs mb-1">Tamper Confidence</p>
                          <p className={`text-2xl font-display font-bold ${(result.aiAnalysis.tamperingConfidence || 0) <= 30 ? 'text-neon-green' : 'text-neon-pink'}`}>
                            {result.aiAnalysis.tamperingConfidence ?? '—'}%
                          </p>
                        </div>
                      </div>
                      {result.aiAnalysis.explanation && (
                        <div className="p-3 rounded-xl bg-dark-900/50 border border-white/5">
                          <p className="text-white/40 text-xs mb-1">AI Explanation</p>
                          <p className="text-white/70 text-sm leading-relaxed">{result.aiAnalysis.explanation}</p>
                        </div>
                      )}
                      {result.aiAnalysis.suspiciousRegions && result.aiAnalysis.suspiciousRegions !== 'None detected' && (
                        <div className="p-3 rounded-xl bg-yellow-500/5 border border-yellow-500/15 mt-3">
                          <p className="text-yellow-400 text-xs mb-1">⚠️ Suspicious Regions</p>
                          <p className="text-white/60 text-sm">{result.aiAnalysis.suspiciousRegions}</p>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Certificate Info */}
                  {result.certificate && (
                    <div className="glass-card p-6">
                      <h3 className="text-white font-semibold mb-4">Certificate Details</h3>
                      <div className="grid grid-cols-2 gap-3">
                        {[
                          ['Student', result.certificate.studentName],
                          ['Reg. No.', result.certificate.registerNumber],
                          ['Degree', result.certificate.degree],
                          ['Branch', result.certificate.branch],
                          ['College', result.certificate.collegeName],
                          ['Status', result.certificate.status],
                        ].filter(([, v]) => v).map(([k, v]) => (
                          <div key={k} className="p-2 rounded-lg bg-white/3">
                            <p className="text-white/30 text-xs">{k}</p>
                            <p className="text-white text-sm font-medium">{v}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Blockchain block */}
                  {result.blockchainBlock && (
                    <div className="glass-card p-6">
                      <h3 className="text-white font-semibold mb-3 flex items-center gap-2">
                        <RiDatabase2Line className="text-cyber-400" /> Blockchain Record
                      </h3>
                      <div className="space-y-2">
                        <div className="flex items-center justify-between text-sm">
                          <span className="text-white/40">Block #</span>
                          <span className="text-cyber-400 font-mono">{result.blockchainBlock.blockIndex}</span>
                        </div>
                        <div>
                          <span className="text-white/40 text-xs">Block Hash</span>
                          <p className="hash-display mt-1">{result.blockchainBlock.currentHash}</p>
                        </div>
                      </div>
                    </div>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        </div>
      </div>
    </AppLayout>
  )
}
