import { useState, useCallback, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useDropzone } from 'react-dropzone'
import AppLayout from '../components/AppLayout'
import { lsbAPI } from '../services/api'
import toast from 'react-hot-toast'
import {
  RiImageLine, RiUploadLine, RiCheckLine, RiCloseLine,
  RiLockLine, RiLockUnlockLine, RiAlertLine, RiFileCopyLine,
  RiEyeLine, RiShieldCheckLine, RiMagicLine
} from 'react-icons/ri'

const TABS = [
  { id: 'embed', label: 'Embed Hash', icon: RiLockLine },
  { id: 'extract', label: 'Extract Hash', icon: RiLockUnlockLine },
]

export default function LSBSteganographyPage() {
  const [tab, setTab] = useState('embed')
  const [imageFile, setImageFile] = useState(null)
  const [hashcode, setHashcode] = useState('')
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState(null)
  const [previewUrl, setPreviewUrl] = useState(null)
  const [pythonHealth, setPythonHealth] = useState(null) // null=checking, true=online, false=offline

  useEffect(() => {
    lsbAPI.health()
      .then(res => setPythonHealth(res.data?.pythonLSB?.online ?? true))
      .catch(() => setPythonHealth(false))
  }, [])

  const onDrop = useCallback((files) => {
    const f = files[0]
    if (!f) return
    setImageFile(f)
    setResult(null)
    setPreviewUrl(URL.createObjectURL(f))
  }, [])

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: { 'image/*': ['.png', '.jpg', '.jpeg', '.bmp'] },
    maxFiles: 1,
  })

  const reset = () => {
    setImageFile(null)
    setHashcode('')
    setResult(null)
    setPreviewUrl(null)
  }

  // ── EMBED ──────────────────────────────────────────────────────────────────
  const handleEmbed = async () => {
    if (!imageFile) return toast.error('Please upload an image first.')
    if (!hashcode.trim()) return toast.error('Please enter a hashcode to embed.')
    setLoading(true)
    setResult(null)
    try {
      const fd = new FormData()
      fd.append('image', imageFile)
      fd.append('hashcode', hashcode.trim())
      const res = await lsbAPI.embed(fd)
      setResult({ type: 'embed', ...res.data })
      toast.success('Hashcode embedded into image successfully!')
    } catch (err) {
      const msg = err.response?.data?.error || err.message || 'Embedding failed'
      toast.error(msg)
      setResult({ type: 'error', message: msg })
    } finally {
      setLoading(false)
    }
  }

  // ── EXTRACT ────────────────────────────────────────────────────────────────
  const handleExtract = async () => {
    if (!imageFile) return toast.error('Please upload a steganographic image first.')
    setLoading(true)
    setResult(null)
    try {
      const fd = new FormData()
      fd.append('image', imageFile)
      const res = await lsbAPI.extract(fd)
      setResult({ type: 'extract', ...res.data })
      toast.success('Hashcode extracted from image!')
    } catch (err) {
      const msg = err.response?.data?.error || err.message || 'Extraction failed'
      toast.error(msg)
      setResult({ type: 'error', message: msg })
    } finally {
      setLoading(false)
    }
  }

  const copyToClipboard = (text) => {
    navigator.clipboard.writeText(text)
    toast.success('Copied to clipboard!')
  }

  return (
    <AppLayout>
      <div className="page-container max-w-5xl">
        {/* Header */}
        <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="mb-8">
          <div className="flex items-center justify-between gap-3 mb-2">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-neon-purple/20 flex items-center justify-center">
                <RiMagicLine className="text-neon-purple text-xl" />
              </div>
              <div>
                <h1 className="section-title mb-0">LSB Steganography</h1>
                <p className="text-white/40 text-sm">Hide or extract cryptographic hashes within certificate images</p>
              </div>
            </div>
            {/* Python Server Health Badge */}
            <div className={`flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-mono border ${
              pythonHealth === null
                ? 'bg-white/5 border-white/10 text-white/40'
                : pythonHealth
                  ? 'bg-neon-green/10 border-neon-green/30 text-neon-green'
                  : 'bg-neon-pink/10 border-neon-pink/30 text-neon-pink'
            }`}>
              <span className={`w-2 h-2 rounded-full ${
                pythonHealth === null ? 'bg-white/30 animate-pulse' : pythonHealth ? 'bg-neon-green animate-pulse' : 'bg-neon-pink'
              }`} />
              {pythonHealth === null ? 'Checking...' : pythonHealth ? 'Python :5002 Online' : 'Python Server Offline'}
            </div>
          </div>
        </motion.div>

        {/* Tab Bar */}
        <div className="flex gap-2 mb-6">
          {TABS.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              onClick={() => { setTab(id); reset() }}
              className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-medium transition-all duration-200
                ${tab === id
                  ? 'bg-cyber-500/20 border border-cyber-500/40 text-cyber-300'
                  : 'bg-white/5 border border-white/10 text-white/50 hover:text-white/80 hover:border-white/20'
                }`}
            >
              <Icon className="text-base" />
              {label}
            </button>
          ))}
        </div>

        <div className="grid lg:grid-cols-2 gap-6">
          {/* ── Left: Input Panel ── */}
          <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} className="space-y-5">

            {/* Image Dropzone */}
            <div className="glass-card p-6">
              <h3 className="text-white font-semibold mb-4 flex items-center gap-2">
                <RiImageLine className="text-cyber-400" />
                {tab === 'embed' ? 'Source Image' : 'Steganographic Image'}
              </h3>
              <div
                {...getRootProps()}
                className={`border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-all
                  ${isDragActive
                    ? 'border-cyber-400 bg-cyber-500/10'
                    : imageFile
                      ? 'border-neon-green/40 bg-neon-green/5'
                      : 'border-white/10 hover:border-cyber-500/40 hover:bg-white/3'
                  }`}
              >
                <input {...getInputProps()} />
                {imageFile ? (
                  <>
                    {previewUrl && (
                      <img
                        src={previewUrl}
                        alt="Preview"
                        className="w-32 h-32 object-cover rounded-xl mx-auto mb-3 border border-neon-green/20"
                      />
                    )}
                    <p className="text-neon-green text-sm font-medium">{imageFile.name}</p>
                    <p className="text-white/30 text-xs mt-1">{(imageFile.size / 1024).toFixed(1)} KB</p>
                    <button
                      onClick={(e) => { e.stopPropagation(); reset() }}
                      className="mt-3 text-white/30 hover:text-neon-pink text-xs flex items-center gap-1 mx-auto"
                    >
                      <RiCloseLine /> Remove
                    </button>
                  </>
                ) : (
                  <>
                    <RiUploadLine className="text-white/30 text-4xl mx-auto mb-3" />
                    <p className="text-white/50 text-sm">Drop image here or click to browse</p>
                    <p className="text-white/25 text-xs mt-1">PNG, JPG, BMP supported</p>
                  </>
                )}
              </div>
            </div>

            {/* Hashcode input (embed only) */}
            {tab === 'embed' && (
              <div className="glass-card p-6">
                <h3 className="text-white font-semibold mb-4 flex items-center gap-2">
                  <RiLockLine className="text-cyber-400" /> Hashcode to Embed
                </h3>
                <textarea
                  value={hashcode}
                  onChange={(e) => setHashcode(e.target.value)}
                  placeholder="Paste SHA-256 hash or any string to hide inside the image..."
                  rows={4}
                  className="input-field resize-none font-mono text-xs leading-relaxed"
                />
                <p className="text-white/25 text-xs mt-2">
                  {hashcode.length} characters · ~{Math.ceil(hashcode.length * 8)} bits required
                </p>
              </div>
            )}

            {/* Action Button */}
            <button
              onClick={tab === 'embed' ? handleEmbed : handleExtract}
              disabled={loading || !imageFile || (tab === 'embed' && !hashcode.trim())}
              className="btn-primary w-full flex items-center justify-center gap-2 py-4 disabled:opacity-40"
            >
              {loading ? (
                <>
                  <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  {tab === 'embed' ? 'Embedding hashcode...' : 'Extracting hashcode...'}
                </>
              ) : (
                <>
                  {tab === 'embed' ? <RiLockLine /> : <RiEyeLine />}
                  {tab === 'embed' ? 'Embed Hash into Image' : 'Extract Hash from Image'}
                </>
              )}
            </button>
          </motion.div>

          {/* ── Right: Result Panel ── */}
          <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} className="space-y-5">
            <AnimatePresence mode="wait">
              {/* Empty state */}
              {!result && !loading && (
                <motion.div
                  key="empty"
                  initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                  className="glass-card p-16 text-center"
                >
                  <RiShieldCheckLine className="text-white/10 text-6xl mx-auto mb-4" />
                  <p className="text-white/30">
                    {tab === 'embed'
                      ? 'Upload an image and paste a hashcode, then click Embed'
                      : 'Upload a steganographic image and click Extract'}
                  </p>
                </motion.div>
              )}

              {/* Loading */}
              {loading && (
                <motion.div
                  key="loading"
                  initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                  className="glass-card p-12 text-center relative overflow-hidden"
                >
                  <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-cyber-500 via-neon-purple to-neon-pink animate-pulse" />
                  <div className="w-16 h-16 rounded-full border-4 border-cyber-500/30 border-t-cyber-400 animate-spin mx-auto mb-5" />
                  <p className="text-white font-semibold">
                    {tab === 'embed' ? 'Hiding hashcode in image pixels...' : 'Reading LSB pixel data...'}
                  </p>
                  <p className="text-white/40 text-sm mt-2">Python LSB server processing</p>
                </motion.div>
              )}

              {/* Error */}
              {result?.type === 'error' && (
                <motion.div
                  key="error"
                  initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }}
                  className="glass-card p-6 border border-neon-pink/30 bg-neon-pink/5"
                >
                  <div className="flex items-center gap-3 mb-3">
                    <RiAlertLine className="text-neon-pink text-2xl" />
                    <p className="text-neon-pink font-semibold">Operation Failed</p>
                  </div>
                  <p className="text-white/60 text-sm">{result.message}</p>
                </motion.div>
              )}

              {/* Embed Success */}
              {result?.type === 'embed' && result?.success && (
                <motion.div
                  key="embed-success"
                  initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }}
                  className="space-y-4"
                >
                  <div className="glass-card p-6 border border-neon-green/20 bg-neon-green/5">
                    <div className="flex items-center gap-3 mb-4">
                      <div className="w-10 h-10 rounded-xl bg-neon-green/20 flex items-center justify-center">
                        <RiCheckLine className="text-neon-green text-xl" />
                      </div>
                      <div>
                        <p className="text-neon-green font-semibold">Hashcode Embedded!</p>
                        <p className="text-white/40 text-xs">LSB steganography complete via Python server</p>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3 text-sm">
                      {[
                        { label: 'Payload Bits', value: result.data?.payloadSize ?? '—' },
                        { label: 'Image Capacity', value: result.data?.capacity ?? '—' },
                        { label: 'Utilization', value: result.data?.utilizationPercent ? `${result.data.utilizationPercent}%` : '—' },
                        { label: 'Format', value: 'PNG (lossless)' },
                      ].map(({ label, value }) => (
                        <div key={label} className="p-3 rounded-xl bg-white/3 border border-white/5">
                          <p className="text-white/40 text-xs">{label}</p>
                          <p className="text-white font-mono text-sm font-medium">{value}</p>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Stego image download */}
                  {result.data?.stegoImageUrl && (
                    <div className="glass-card p-5">
                      <p className="text-white/40 text-xs mb-3">Steganographic Image</p>
                      <div className="flex items-center justify-between">
                        <p className="text-cyber-400 text-sm font-mono truncate">{result.data.stegoImageUrl}</p>
                        <a
                          href={result.data.stegoImageUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="btn-secondary text-xs px-3 py-1.5 ml-3 whitespace-nowrap"
                        >
                          View Image
                        </a>
                      </div>
                    </div>
                  )}

                  {/* Embedded hash display */}
                  <div className="glass-card p-5">
                    <div className="flex items-center justify-between mb-2">
                      <p className="text-white/40 text-xs">Embedded Hashcode</p>
                      <button
                        onClick={() => copyToClipboard(result.data?.hashcodeEmbedded || hashcode)}
                        className="flex items-center gap-1 text-white/30 hover:text-cyber-400 text-xs transition-colors"
                      >
                        <RiFileCopyLine /> Copy
                      </button>
                    </div>
                    <p className="hash-display break-all">{result.data?.hashcodeEmbedded || hashcode}</p>
                  </div>
                </motion.div>
              )}

              {/* Extract Success */}
              {result?.type === 'extract' && result?.success && (
                <motion.div
                  key="extract-success"
                  initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }}
                  className="space-y-4"
                >
                  <div className="glass-card p-6 border border-cyber-500/20 bg-cyber-500/5">
                    <div className="flex items-center gap-3 mb-4">
                      <div className="w-10 h-10 rounded-xl bg-cyber-500/20 flex items-center justify-center">
                        <RiEyeLine className="text-cyber-400 text-xl" />
                      </div>
                      <div>
                        <p className="text-cyber-300 font-semibold">Hashcode Extracted!</p>
                        <p className="text-white/40 text-xs">Hidden payload found in image pixels</p>
                      </div>
                    </div>

                    <div className="p-4 rounded-xl bg-dark-900 border border-cyber-500/20">
                      <div className="flex items-center justify-between mb-2">
                        <p className="text-white/40 text-xs uppercase tracking-wider">Extracted Hash</p>
                        <button
                          onClick={() => copyToClipboard(result.data?.hashcode)}
                          className="flex items-center gap-1 text-white/30 hover:text-cyber-400 text-xs transition-colors"
                        >
                          <RiFileCopyLine /> Copy
                        </button>
                      </div>
                      <p className="hash-display break-all text-neon-green">{result.data?.hashcode}</p>
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        </div>

        {/* Info Banner */}
        <motion.div
          initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}
          className="mt-8 p-4 rounded-xl bg-white/3 border border-white/8 flex flex-wrap gap-6 text-xs text-white/40"
        >
          <span>🐍 <strong className="text-white/60">Python Flask</strong> microservice on port 5002</span>
          <span>🖼️ <strong className="text-white/60">LSB technique</strong> — Red channel, 1 bit per pixel</span>
          <span>🔒 <strong className="text-white/60">PNG lossless</strong> output preserves hidden bits</span>
          <span>📦 <strong className="text-white/60">NumPy + Pillow</strong> for pixel-level operations</span>
        </motion.div>
      </div>
    </AppLayout>
  )
}
