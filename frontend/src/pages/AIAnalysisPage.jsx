import { useState, useCallback } from 'react'
import { motion } from 'framer-motion'
import { useDropzone } from 'react-dropzone'
import AppLayout from '../components/AppLayout'
import { aiAPI } from '../services/api'
import toast from 'react-hot-toast'
import {
  RiRobot2Line, RiUploadLine, RiCheckLine, RiCloseLine,
  RiAlertLine, RiImageLine, RiSearchLine
} from 'react-icons/ri'

export default function AIAnalysisPage() {
  const [template, setTemplate] = useState(null)
  const [certificate, setCertificate] = useState(null)
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState(null)

  const onDropTemplate = useCallback(files => setTemplate(files[0]), [])
  const onDropCert = useCallback(files => setCertificate(files[0]), [])
  const dropTemplate = useDropzone({ onDrop: onDropTemplate, accept: { 'image/*': ['.png', '.jpg', '.jpeg'] }, maxFiles: 1 })
  const dropCert = useDropzone({ onDrop: onDropCert, accept: { 'image/*': ['.png', '.jpg', '.jpeg'] }, maxFiles: 1 })

  const handleAnalyze = async () => {
    if (!certificate) return toast.error('Certificate image is required')
    setLoading(true)
    setResult(null)
    try {
      const fd = new FormData()
      fd.append('certificate', certificate)
      if (template) fd.append('template', template)
      const res = template ? await aiAPI.analyze(fd) : await aiAPI.quickScan(fd)
      setResult(res.data.analysis)
      toast.success('AI analysis complete!')
    } catch (err) {
      toast.error(err.response?.data?.message || err.message || 'Analysis failed')
    } finally {
      setLoading(false)
    }
  }

  return (
    <AppLayout>
      <div className="page-container max-w-5xl">
        <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="mb-8">
          <h1 className="section-title mb-1">Gemini AI Analysis</h1>
          <p className="text-white/40 text-sm">Forensic certificate analysis powered by Google Gemini Vision</p>
        </motion.div>

        <div className="grid lg:grid-cols-2 gap-6">
          {/* Input side */}
          <div className="space-y-5">
            <div className="glass-card p-6">
              <h3 className="text-white font-semibold mb-4 flex items-center gap-2">
                <RiImageLine className="text-neon-purple" /> Upload Images
              </h3>
              <p className="text-white/40 text-xs mb-4">Upload the template (ground truth) and the certificate to verify. Gemini AI will compare them forensically.</p>

              <div className="space-y-4">
                {/* Template drop */}
                <div>
                  <label className="label">Template Image <span className="text-white/30">(optional — improves accuracy)</span></label>
                  <div {...dropTemplate.getRootProps()} className={`border-2 border-dashed rounded-xl p-5 text-center cursor-pointer transition-all
                    ${dropTemplate.isDragActive ? 'border-neon-purple/60 bg-neon-purple/10' : template ? 'border-neon-green/40 bg-neon-green/5' : 'border-white/10 hover:border-neon-purple/30 hover:bg-white/3'}`}>
                    <input {...dropTemplate.getInputProps()} />
                    {template ? (
                      <div className="flex items-center gap-3">
                        <RiCheckLine className="text-neon-green text-xl flex-shrink-0" />
                        <div className="text-left min-w-0"><p className="text-neon-green text-sm font-medium truncate">{template.name}</p><p className="text-white/30 text-xs">{(template.size / 1024).toFixed(1)} KB</p></div>
                      </div>
                    ) : (
                      <><RiUploadLine className="text-white/20 text-2xl mx-auto mb-1" /><p className="text-white/40 text-xs">Drop template image here</p></>
                    )}
                  </div>
                </div>
                {/* Certificate drop */}
                <div>
                  <label className="label">Certificate Image *</label>
                  <div {...dropCert.getRootProps()} className={`border-2 border-dashed rounded-xl p-5 text-center cursor-pointer transition-all
                    ${dropCert.isDragActive ? 'border-cyber-400 bg-cyber-500/10' : certificate ? 'border-neon-green/40 bg-neon-green/5' : 'border-white/10 hover:border-cyber-500/30 hover:bg-white/3'}`}>
                    <input {...dropCert.getInputProps()} />
                    {certificate ? (
                      <div className="flex items-center gap-3">
                        <RiCheckLine className="text-neon-green text-xl flex-shrink-0" />
                        <div className="text-left min-w-0"><p className="text-neon-green text-sm font-medium truncate">{certificate.name}</p><p className="text-white/30 text-xs">{(certificate.size / 1024).toFixed(1)} KB</p></div>
                      </div>
                    ) : (
                      <><RiUploadLine className="text-white/20 text-2xl mx-auto mb-1" /><p className="text-white/40 text-xs">Drop certificate image here</p></>
                    )}
                  </div>
                </div>
              </div>
            </div>

            <button onClick={handleAnalyze} disabled={loading || !certificate} className="btn-primary w-full flex items-center justify-center gap-2 py-4">
              {loading ? (
                <><div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" /> Analyzing with Gemini AI…</>
              ) : (
                <><RiRobot2Line /> Run AI Analysis</>
              )}
            </button>
          </div>

          {/* Result side */}
          <div>
            {loading && (
              <div className="glass-card p-12 text-center relative overflow-hidden">
                <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-neon-purple via-cyber-500 to-neon-purple animate-pulse" />
                <div className="w-16 h-16 rounded-full border-4 border-neon-purple/30 border-t-neon-purple animate-spin mx-auto mb-4" />
                <p className="text-white/60">Gemini AI is analyzing…</p>
                <p className="text-white/30 text-xs mt-2">This may take 15-30 seconds</p>
              </div>
            )}

            {!loading && !result && (
              <div className="glass-card p-16 text-center">
                <RiRobot2Line className="text-white/10 text-5xl mx-auto mb-4" />
                <p className="text-white/30">Upload images and run analysis</p>
                <p className="text-white/15 text-sm mt-2">AI forensic results will appear here</p>
              </div>
            )}

            {!loading && result && (
              <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="space-y-4">
                {/* Verdict */}
                {result.verdict && (
                  <div className={`glass-card p-5 border ${result.verdict === 'AUTHENTIC' || result.verdict === 'LIKELY_AUTHENTIC' ? 'border-neon-green/30 bg-neon-green/5' :
                      result.verdict === 'SUSPICIOUS' ? 'border-yellow-500/30 bg-yellow-500/5' : 'border-neon-pink/30 bg-neon-pink/5'}`}>
                    <div className="flex items-center gap-3">
                      {result.verdict === 'AUTHENTIC' || result.verdict === 'LIKELY_AUTHENTIC'
                        ? <RiCheckLine className="text-neon-green text-2xl" />
                        : result.verdict === 'SUSPICIOUS' ? <RiAlertLine className="text-yellow-400 text-2xl" />
                          : <RiCloseLine className="text-neon-pink text-2xl" />}
                      <div>
                        <p className="text-white font-display font-bold text-lg">{result.verdict?.replace(/_/g, ' ')}</p>
                        {result.explanation && <p className="text-white/50 text-sm mt-1">{result.explanation}</p>}
                      </div>
                    </div>
                  </div>
                )}

                {/* Scores */}
                {(result.authenticityScore != null || result.tamperingConfidence != null) && (
                  <div className="glass-card p-5">
                    <div className="grid grid-cols-2 gap-4">
                      {result.authenticityScore != null && (
                        <div className="text-center">
                          <p className="text-white/40 text-xs mb-2">Authenticity Score</p>
                          <div className="relative w-20 h-20 mx-auto">
                            <svg className="w-full h-full -rotate-90" viewBox="0 0 80 80">
                              <circle cx="40" cy="40" r="35" fill="none" stroke="rgba(255,255,255,0.05)" strokeWidth="6" />
                              <circle cx="40" cy="40" r="35" fill="none"
                                stroke={result.authenticityScore >= 70 ? '#00ff88' : result.authenticityScore >= 40 ? '#ffd700' : '#ff2d78'}
                                strokeWidth="6" strokeLinecap="round"
                                strokeDasharray={`${(result.authenticityScore / 100) * 220} 220`} />
                            </svg>
                            <span className={`absolute inset-0 flex items-center justify-center font-display font-bold text-lg
                              ${result.authenticityScore >= 70 ? 'text-neon-green' : result.authenticityScore >= 40 ? 'text-yellow-400' : 'text-neon-pink'}`}>
                              {result.authenticityScore}
                            </span>
                          </div>
                        </div>
                      )}
                      {result.tamperingConfidence != null && (
                        <div className="text-center">
                          <p className="text-white/40 text-xs mb-2">Tamper Confidence</p>
                          <div className="relative w-20 h-20 mx-auto">
                            <svg className="w-full h-full -rotate-90" viewBox="0 0 80 80">
                              <circle cx="40" cy="40" r="35" fill="none" stroke="rgba(255,255,255,0.05)" strokeWidth="6" />
                              <circle cx="40" cy="40" r="35" fill="none"
                                stroke={result.tamperingConfidence <= 30 ? '#00ff88' : result.tamperingConfidence <= 60 ? '#ffd700' : '#ff2d78'}
                                strokeWidth="6" strokeLinecap="round"
                                strokeDasharray={`${(result.tamperingConfidence / 100) * 220} 220`} />
                            </svg>
                            <span className={`absolute inset-0 flex items-center justify-center font-display font-bold text-lg
                              ${result.tamperingConfidence <= 30 ? 'text-neon-green' : result.tamperingConfidence <= 60 ? 'text-yellow-400' : 'text-neon-pink'}`}>
                              {result.tamperingConfidence}
                            </span>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* Detail checks */}
                {(result.fontsMatch != null || result.layoutMatch != null) && (
                  <div className="glass-card p-5">
                    <h4 className="text-white font-semibold text-sm mb-3">Forensic Checks</h4>
                    <div className="grid grid-cols-2 gap-2">
                      {[
                        ['Fonts Match', result.fontsMatch],
                        ['Layout Match', result.layoutMatch],
                        ['Seal Match', result.sealMatch],
                        ['Signature Loc.', result.signatureLocationMatch],
                        ['Color Consistency', result.colorConsistency],
                      ].filter(([, v]) => v != null).map(([k, v]) => (
                        <div key={k} className={`flex items-center gap-2 p-2 rounded-lg text-xs ${v ? 'bg-neon-green/8 text-neon-green' : 'bg-neon-pink/8 text-neon-pink'}`}>
                          {v ? <RiCheckLine /> : <RiCloseLine />} {k}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Difference summary */}
                {result.differenceSummary && (
                  <div className="glass-card p-5">
                    <h4 className="text-white font-semibold text-sm mb-2">Difference Summary</h4>
                    <p className="text-white/60 text-sm leading-relaxed">{result.differenceSummary}</p>
                  </div>
                )}

                {/* Tampering traces */}
                {result.tamperingTraces && result.tamperingTraces !== 'No tampering traces detected' && (
                  <div className="glass-card p-5 border border-yellow-500/20 bg-yellow-500/3">
                    <h4 className="text-yellow-400 font-semibold text-sm mb-2">⚠️ Tampering Traces</h4>
                    <p className="text-white/60 text-sm leading-relaxed">{result.tamperingTraces}</p>
                  </div>
                )}

                {result.recommendations && (
                  <div className="glass-card p-5">
                    <h4 className="text-white font-semibold text-sm mb-2">Recommendations</h4>
                    <p className="text-white/50 text-sm">{result.recommendations}</p>
                  </div>
                )}
              </motion.div>
            )}
          </div>
        </div>
      </div>
    </AppLayout>
  )
}
