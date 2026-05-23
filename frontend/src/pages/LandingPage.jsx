import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { RiShieldCheckLine, RiQrCodeLine, RiRobot2Line, RiDatabase2Line,
         RiLockLine, RiEyeLine, RiArrowRightLine, RiGithubLine } from 'react-icons/ri'

const features = [
  { icon: RiShieldCheckLine, title: 'Multi-Layer Crypto', desc: 'SHA-256, double SHA-256, AES encryption, and RSA digital signatures protect every certificate.', color: 'cyber' },
  { icon: RiEyeLine, title: 'LSB Steganography', desc: 'Invisible cryptographic payload hidden inside certificate image pixels using Least Significant Bit algorithm.', color: 'purple' },
  { icon: RiRobot2Line, title: 'Gemini AI Analysis', desc: 'Google Gemini Vision compares template vs uploaded certificate detecting tampering, font changes, and pixel manipulation.', color: 'pink' },
  { icon: RiDatabase2Line, title: 'Blockchain Ledger', desc: 'Immutable proof-of-work blockchain records every certificate issuance with chained hashes.', color: 'green' },
  { icon: RiQrCodeLine, title: 'QR Verification', desc: 'Signed JWT verification tokens embedded in QR codes for instant employer verification.', color: 'yellow' },
  { icon: RiLockLine, title: 'Tamper Detection', desc: 'Any modification to the certificate invalidates the hash, signature, hidden payload, and AI analysis simultaneously.', color: 'red' },
]

const stats = [
  { value: '6', label: 'Security Layers' },
  { value: 'SHA-256²', label: 'Double Hashing' },
  { value: 'RSA 2048', label: 'Digital Signatures' },
  { value: '100%', label: 'Tamper Detection' },
]

const colorMap = {
  cyber: 'from-cyber-500/20 border-cyber-500/30 text-cyber-400',
  purple: 'from-neon-purple/20 border-neon-purple/30 text-neon-purple',
  pink: 'from-neon-pink/20 border-neon-pink/30 text-neon-pink',
  green: 'from-neon-green/20 border-neon-green/30 text-neon-green',
  yellow: 'from-neon-yellow/20 border-yellow-500/30 text-yellow-400',
  red: 'from-red-500/20 border-red-500/30 text-red-400',
}

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-dark-950 text-white overflow-x-hidden">
      {/* Cyber grid */}
      <div className="fixed inset-0 cyber-grid-bg opacity-50 pointer-events-none" />

      {/* Ambient glows */}
      <div className="fixed top-0 left-1/4 w-96 h-96 bg-cyber-500/10 rounded-full blur-3xl pointer-events-none" />
      <div className="fixed top-1/3 right-1/4 w-80 h-80 bg-neon-purple/10 rounded-full blur-3xl pointer-events-none" />

      {/* ─── Navbar ────────────────────────────────────────────────────────── */}
      <nav className="relative z-10 flex items-center justify-between px-6 md:px-16 py-5 border-b border-white/5 bg-dark-950/50 backdrop-blur-xl">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-cyber-500 to-neon-purple flex items-center justify-center shadow-neon-blue">
            <RiShieldCheckLine className="text-white text-lg" />
          </div>
          <span className="font-display font-bold text-xl text-white">Zynex</span>
          <span className="hidden sm:block text-xs font-mono text-white/30 ml-1 uppercase tracking-widest">CertVerify</span>
        </div>
        <div className="flex items-center gap-3">
          <Link to="/login" className="px-4 py-2 text-sm text-white/70 hover:text-white transition-colors font-medium">Sign in</Link>
          <Link to="/register" className="btn-primary text-sm py-2 px-5">Get Started</Link>
        </div>
      </nav>

      {/* ─── Hero ──────────────────────────────────────────────────────────── */}
      <section className="relative pt-24 pb-32 px-6 md:px-16 text-center">
        <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7 }}>
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-cyber-500/10 border border-cyber-500/20 text-cyber-400 text-xs font-mono uppercase tracking-widest mb-8">
            <span className="w-1.5 h-1.5 rounded-full bg-cyber-400 animate-pulse" />
            Powered by Gemini AI + Blockchain
          </div>

          <h1 className="text-4xl md:text-6xl lg:text-7xl font-display font-bold mb-6 leading-tight">
            <span className="text-white">AI-Powered</span><br />
            <span className="gradient-text">Cryptographic</span><br />
            <span className="text-white">Certificate Verification</span>
          </h1>

          <p className="text-white/50 text-lg md:text-xl max-w-3xl mx-auto mb-12 leading-relaxed">
            The world's most advanced certificate security system — combining steganography, 
            SHA-256 cryptography, RSA signatures, blockchain ledger, and Gemini AI forensic analysis 
            to eliminate certificate fraud permanently.
          </p>

          <div className="flex flex-col sm:flex-row gap-4 justify-center items-center">
            <Link to="/register" className="btn-primary flex items-center gap-2 text-base px-8 py-4">
              Start Verifying <RiArrowRightLine />
            </Link>
            <Link to="/verify" className="btn-secondary flex items-center gap-2 text-base px-8 py-4">
              <RiShieldCheckLine /> Quick Verify
            </Link>
          </div>
        </motion.div>

        {/* Terminal-style demo block */}
        <motion.div
          initial={{ opacity: 0, y: 50 }} animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.3 }}
          className="mt-20 max-w-2xl mx-auto glass-card p-6 text-left font-mono text-sm relative overflow-hidden">
          <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-cyber-500 to-transparent" />
          <div className="flex gap-2 mb-4">
            <span className="w-3 h-3 rounded-full bg-red-500/70" />
            <span className="w-3 h-3 rounded-full bg-yellow-500/70" />
            <span className="w-3 h-3 rounded-full bg-green-500/70" />
            <span className="ml-2 text-white/30 text-xs">zynex-verify v1.0.0</span>
          </div>
          <div className="space-y-2">
            <p><span className="text-neon-green">$</span> <span className="text-white/80">zynex verify --cert CERT-ABC123</span></p>
            <p className="text-white/40">› Extracting LSB steganographic payload...</p>
            <p className="text-white/40">› Verifying SHA-256 hash integrity...</p>
            <p className="text-white/40">› Validating RSA-2048 digital signature...</p>
            <p className="text-white/40">› Running Gemini Vision AI analysis...</p>
            <p className="text-white/40">› Querying blockchain ledger (block #1247)...</p>
            <p className="text-neon-green font-bold">✓ CERTIFICATE GENUINE — All 6 security layers passed</p>
            <p className="text-white/30">  Authenticity Score: 97/100 | Tamper Confidence: 2%</p>
          </div>
        </motion.div>
      </section>

      {/* ─── Stats ─────────────────────────────────────────────────────────── */}
      <section className="px-6 md:px-16 pb-20">
        <div className="max-w-5xl mx-auto grid grid-cols-2 md:grid-cols-4 gap-4">
          {stats.map((s, i) => (
            <motion.div key={i} initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.1 }} viewport={{ once: true }}
              className="glass-card p-6 text-center hover:border-cyber-500/30 transition-all">
              <p className="text-2xl md:text-3xl font-display font-bold cyber-text">{s.value}</p>
              <p className="text-white/40 text-sm mt-1">{s.label}</p>
            </motion.div>
          ))}
        </div>
      </section>

      {/* ─── Features ──────────────────────────────────────────────────────── */}
      <section className="px-6 md:px-16 py-20 bg-dark-900/30">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="section-title mb-4">Six Layers of Security</h2>
            <p className="text-white/40 text-lg max-w-2xl mx-auto">Each certificate is protected by six independent security mechanisms that must ALL pass for genuine verification.</p>
          </div>
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {features.map((f, i) => (
              <motion.div key={i} initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.1 }} viewport={{ once: true }}
                className={`glass-card p-6 border bg-gradient-to-br ${colorMap[f.color]} hover:-translate-y-1 transition-all duration-300`}>
                <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${colorMap[f.color]} flex items-center justify-center mb-4`}>
                  <f.icon className={`text-2xl ${colorMap[f.color].split(' ')[2]}`} />
                </div>
                <h3 className="text-white font-semibold text-lg mb-2">{f.title}</h3>
                <p className="text-white/50 text-sm leading-relaxed">{f.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* ─── CTA ───────────────────────────────────────────────────────────── */}
      <section className="px-6 md:px-16 py-24 text-center">
        <div className="max-w-3xl mx-auto">
          <h2 className="text-3xl md:text-5xl font-display font-bold text-white mb-6">
            Ready to eliminate<br /><span className="gradient-text">certificate fraud?</span>
          </h2>
          <p className="text-white/40 mb-10 text-lg">Join institutions and employers who trust Zynex for unbreakable certificate security.</p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link to="/register" className="btn-primary text-base px-10 py-4 flex items-center justify-center gap-2">
              Create Account <RiArrowRightLine />
            </Link>
            <Link to="/login" className="btn-secondary text-base px-10 py-4">Sign In</Link>
          </div>
        </div>
      </section>

      {/* ─── Footer ────────────────────────────────────────────────────────── */}
      <footer className="border-t border-white/5 px-6 md:px-16 py-8 flex flex-col md:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          <div className="w-6 h-6 rounded-lg bg-gradient-to-br from-cyber-500 to-neon-purple flex items-center justify-center">
            <RiShieldCheckLine className="text-white text-xs" />
          </div>
          <span className="text-white/50 text-sm">© 2025 Zynex CertVerify. All rights reserved.</span>
        </div>
        <p className="text-white/30 text-xs font-mono">Secured with SHA-256 · AES-256 · RSA-2048 · Gemini AI</p>
      </footer>
    </div>
  )
}
