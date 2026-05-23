import { useState, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useDropzone } from 'react-dropzone'
import AppLayout from '../components/AppLayout'
import { certAPI } from '../services/api'
import toast from 'react-hot-toast'
import {
  RiAwardLine, RiUploadLine, RiShieldCheckLine, RiQrCodeLine,
  RiLockLine, RiDatabase2Line, RiDownloadLine, RiImageLine, RiCheckLine
} from 'react-icons/ri'

const STEPS = ['Student Info', 'Upload Images', 'Generate & Secure', 'Complete']

export default function CertificateGenerator() {
  const [step, setStep] = useState(0)
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState(null)
  const [certFile, setCertFile] = useState(null)
  const [tmplFile, setTmplFile] = useState(null)
  const [form, setForm] = useState({
    studentName: '', registerNumber: '', degree: '', branch: '',
    collegeName: '', issueDate: '', graduationYear: '', cgpa: ''
  })

  const update = (k, v) => setForm(p => ({ ...p, [k]: v }))

  const onDropCert = useCallback(files => setCertFile(files[0]), [])
  const onDropTmpl = useCallback(files => setTmplFile(files[0]), [])
  const { getRootProps: getCertProps, getInputProps: getCertInput, isDragActive: certDrag } = useDropzone({ onDrop: onDropCert, accept: { 'image/*': ['.png', '.jpg', '.jpeg', '.bmp'] }, maxFiles: 1 })
  const { getRootProps: getTmplProps, getInputProps: getTmplInput, isDragActive: tmplDrag } = useDropzone({ onDrop: onDropTmpl, accept: { 'image/*': ['.png', '.jpg', '.jpeg', '.bmp'] }, maxFiles: 1 })

  const requiredFields = ['studentName', 'registerNumber', 'degree', 'branch', 'collegeName', 'issueDate']
  const step1Valid = requiredFields.every(f => form[f].trim())

  const handleSubmit = async () => {
    setLoading(true)
    try {
      const fd = new FormData()
      Object.entries(form).forEach(([k, v]) => v && fd.append(k, v))
      if (certFile) fd.append('certificate', certFile)
      if (tmplFile) fd.append('template', tmplFile)
      const res = await certAPI.issue(fd)
      setResult(res.data.certificate)
      setStep(3)
      toast.success('Certificate issued and secured!')
    } catch (err) {
      toast.error(err.message || 'Failed to issue certificate')
    } finally {
      setLoading(false)
    }
  }

  return (
    <AppLayout>
      <div className="page-container max-w-4xl">
        <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="mb-8">
          <h1 className="section-title mb-1">Issue Certificate</h1>
          <p className="text-white/40 text-sm">Create a cryptographically secured certificate with hidden payload</p>
        </motion.div>

        {/* Step indicator */}
        <div className="flex items-center gap-0 mb-10">
          {STEPS.map((s, i) => (
            <div key={i} className="flex items-center flex-1 last:flex-none">
              <div className={`flex items-center justify-center w-8 h-8 rounded-full text-xs font-bold transition-all duration-300 flex-shrink-0
                ${i < step ? 'bg-neon-green text-dark-950' : i === step ? 'bg-cyber-500 text-white shadow-neon-blue' : 'bg-white/10 text-white/30'}`}>
                {i < step ? <RiCheckLine /> : i + 1}
              </div>
              <div className="flex-1 mx-2 last:hidden">
                <div className={`h-0.5 transition-all duration-500 ${i < step ? 'bg-neon-green' : 'bg-white/10'}`} />
              </div>
            </div>
          ))}
        </div>

        <AnimatePresence mode="wait">
          {/* ── Step 0: Student Info ── */}
          {step === 0 && (
            <motion.div key="s0" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}>
              <div className="glass-card p-8">
                <h2 className="text-white font-semibold text-lg mb-6 flex items-center gap-2"><RiAwardLine className="text-cyber-400" /> Student Information</h2>
                <div className="grid md:grid-cols-2 gap-5">
                  {[
                    { k: 'studentName', label: 'Student Name *', placeholder: 'Full legal name' },
                    { k: 'registerNumber', label: 'Register Number *', placeholder: 'e.g. 21CS001' },
                    { k: 'degree', label: 'Degree *', placeholder: 'e.g. B.Tech, M.Sc' },
                    { k: 'branch', label: 'Branch / Major *', placeholder: 'e.g. Computer Science' },
                    { k: 'collegeName', label: 'Institution Name *', placeholder: 'Full institution name' },
                    { k: 'issueDate', label: 'Issue Date *', placeholder: '', type: 'date' },
                    { k: 'graduationYear', label: 'Graduation Year', placeholder: 'e.g. 2024', type: 'number' },
                    { k: 'cgpa', label: 'CGPA / Grade', placeholder: 'e.g. 8.5' },
                  ].map(({ k, label, placeholder, type }) => (
                    <div key={k}>
                      <label className="label">{label}</label>
                      <input type={type || 'text'} value={form[k]} onChange={e => update(k, e.target.value)}
                        placeholder={placeholder} className="input-field" />
                    </div>
                  ))}
                </div>
                <div className="mt-6 flex justify-end">
                  <button onClick={() => setStep(1)} disabled={!step1Valid} className="btn-primary disabled:opacity-40">
                    Next: Upload Images →
                  </button>
                </div>
              </div>
            </motion.div>
          )}

          {/* ── Step 1: Images ── */}
          {step === 1 && (
            <motion.div key="s1" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}>
              <div className="glass-card p-8">
                <h2 className="text-white font-semibold text-lg mb-2 flex items-center gap-2"><RiImageLine className="text-cyber-400" /> Certificate Images</h2>
                <p className="text-white/40 text-sm mb-6">Upload the certificate image (payload will be hidden inside it) and the template for AI comparison.</p>
                <div className="grid md:grid-cols-2 gap-6">
                  {/* Certificate drop */}
                  <div>
                    <label className="label">Certificate Image (for steganography)</label>
                    <div {...getCertProps()} className={`border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-all ${certDrag ? 'border-cyber-400 bg-cyber-500/10' : certFile ? 'border-neon-green/40 bg-neon-green/5' : 'border-white/10 hover:border-cyber-500/40 hover:bg-white/3'}`}>
                      <input {...getCertInput()} />
                      {certFile ? (<><RiCheckLine className="text-neon-green text-3xl mx-auto mb-2" /><p className="text-neon-green text-sm font-medium">{certFile.name}</p><p className="text-white/30 text-xs mt-1">{(certFile.size / 1024).toFixed(1)} KB</p></>) : (<><RiUploadLine className="text-white/30 text-3xl mx-auto mb-2" /><p className="text-white/50 text-sm">Drop certificate image here</p><p className="text-white/30 text-xs mt-1">PNG, JPG, BMP (max 10MB)</p></>)}
                    </div>
                  </div>
                  {/* Template drop */}
                  <div>
                    <label className="label">Template Image (for AI comparison) <span className="text-white/30">optional</span></label>
                    <div {...getTmplProps()} className={`border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-all ${tmplDrag ? 'border-neon-purple/60 bg-neon-purple/10' : tmplFile ? 'border-neon-green/40 bg-neon-green/5' : 'border-white/10 hover:border-neon-purple/40 hover:bg-white/3'}`}>
                      <input {...getTmplInput()} />
                      {tmplFile ? (<><RiCheckLine className="text-neon-green text-3xl mx-auto mb-2" /><p className="text-neon-green text-sm font-medium">{tmplFile.name}</p></>) : (<><RiImageLine className="text-white/30 text-3xl mx-auto mb-2" /><p className="text-white/50 text-sm">Drop template image here</p><p className="text-white/30 text-xs mt-1">Used for Gemini AI comparison</p></>)}
                    </div>
                  </div>
                </div>
                <div className="mt-6 flex justify-between">
                  <button onClick={() => setStep(0)} className="btn-secondary">← Back</button>
                  <button onClick={() => setStep(2)} className="btn-primary">Next: Review & Issue →</button>
                </div>
              </div>
            </motion.div>
          )}

          {/* ── Step 2: Review ── */}
          {step === 2 && (
            <motion.div key="s2" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}>
              <div className="glass-card p-8">
                <h2 className="text-white font-semibold text-lg mb-6 flex items-center gap-2"><RiShieldCheckLine className="text-cyber-400" /> Review & Secure</h2>
                <div className="grid md:grid-cols-2 gap-4 mb-6">
                  {Object.entries(form).filter(([, v]) => v).map(([k, v]) => (
                    <div key={k} className="p-3 rounded-xl bg-white/3 border border-white/5">
                      <p className="text-white/40 text-xs uppercase tracking-wider mb-1">{k.replace(/([A-Z])/g, ' $1')}</p>
                      <p className="text-white text-sm font-medium">{v}</p>
                    </div>
                  ))}
                </div>
                {/* Security ops that will run */}
                <div className="p-4 rounded-xl bg-dark-900/50 border border-cyber-500/20 mb-6">
                  <p className="text-cyber-400 text-xs font-mono uppercase tracking-widest mb-3">Security operations to execute:</p>
                  <div className="grid grid-cols-2 gap-2">
                    {['SHA-256 Hash', 'Double SHA-256', 'AES Encryption', 'RSA Digital Signature', 'LSB Steganography', 'QR Code Generation', 'Blockchain Block', 'DB Storage'].map(op => (
                      <div key={op} className="flex items-center gap-2 text-xs text-white/60"><span className="w-1.5 h-1.5 rounded-full bg-cyber-400" />{op}</div>
                    ))}
                  </div>
                </div>
                <div className="flex justify-between">
                  <button onClick={() => setStep(1)} className="btn-secondary">← Back</button>
                  <button onClick={handleSubmit} disabled={loading} className="btn-primary flex items-center gap-2">
                    {loading ? (<><div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />Processing...</>) : (<><RiLockLine /> Issue & Secure Certificate</>)}
                  </button>
                </div>
              </div>
            </motion.div>
          )}

          {/* ── Step 3: Result ── */}
          {step === 3 && result && (
            <motion.div key="s3" initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }}>
              <div className="glass-card p-8 border-neon-green/20 bg-gradient-to-br from-neon-green/5 to-transparent">
                <div className="text-center mb-8">
                  <div className="w-20 h-20 rounded-full bg-neon-green/15 flex items-center justify-center mx-auto mb-4 shadow-neon-green">
                    <RiCheckLine className="text-neon-green text-4xl" />
                  </div>
                  <h2 className="text-white font-display font-bold text-2xl mb-2">Certificate Issued Successfully!</h2>
                  <p className="text-white/50">All 8 security operations completed successfully</p>
                </div>
                <div className="grid md:grid-cols-2 gap-4 mb-6">
                  {[
                    { label: 'Certificate ID', value: result.certificateId, mono: true },
                    { label: 'Student', value: result.studentName },
                    { label: 'Degree', value: `${result.degree} — ${result.branch}` },
                    { label: 'Block #', value: result.blockIndex, mono: true },
                  ].map(({ label, value, mono }) => (
                    <div key={label} className="p-3 rounded-xl bg-white/3 border border-neon-green/10">
                      <p className="text-white/40 text-xs uppercase tracking-wider mb-1">{label}</p>
                      <p className={`text-white text-sm font-medium ${mono ? 'font-mono text-cyber-400' : ''}`}>{value}</p>
                    </div>
                  ))}
                </div>
                <div className="p-3 rounded-xl bg-dark-900 border border-white/5 mb-4">
                  <p className="text-white/40 text-xs mb-1">SHA-256 Hash</p>
                  <p className="hash-display">{result.originalHash}</p>
                </div>
                {result.qrCodeData && (
                  <div className="text-center mb-6">
                    <p className="text-white/40 text-xs mb-3">QR Verification Code</p>
                    <img src={result.qrCodeData} alt="QR Code" className="w-36 h-36 mx-auto rounded-xl border border-white/10 p-2 bg-white" />
                  </div>
                )}
                <div className="flex gap-3 justify-center">
                  <button onClick={() => { setStep(0); setResult(null); setForm({ studentName: '', registerNumber: '', degree: '', branch: '', collegeName: '', issueDate: '', graduationYear: '', cgpa: '' }); setCertFile(null); setTmplFile(null) }} className="btn-secondary">Issue Another</button>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </AppLayout>
  )
}
