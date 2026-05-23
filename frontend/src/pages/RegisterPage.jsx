import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { useAuth } from '../context/AuthContext'
import toast from 'react-hot-toast'
import {
  RiShieldCheckLine, RiMailLine, RiLockLine, RiUserLine,
  RiBuildingLine, RiEyeLine, RiEyeOffLine, RiArrowRightLine
} from 'react-icons/ri'

const roles = [
  { value: 'institution', label: '🏫 Institution / College', desc: 'Issue & manage certificates' },
  { value: 'employer', label: '🏢 Employer / Verifier', desc: 'Verify candidate certificates' },
  { value: 'admin', label: '🔐 System Admin', desc: 'Full system access' },
]

export default function RegisterPage() {
  const { register } = useAuth()
  const navigate = useNavigate()
  const [form, setForm] = useState({ name: '', email: '', password: '', role: 'employer', organization: '' })
  const [showPwd, setShowPwd] = useState(false)
  const [loading, setLoading] = useState(false)

  const update = (k, v) => setForm(p => ({ ...p, [k]: v }))

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (form.password.length < 8) return toast.error('Password must be at least 8 characters')
    setLoading(true)
    try {
      const user = await register(form)
      toast.success(`Account created! Welcome, ${user.name}`)
      navigate('/dashboard')
    } catch (err) {
      toast.error(err.message || 'Registration failed')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-dark-950 flex items-center justify-center p-4 relative overflow-hidden">
      <div className="fixed inset-0 cyber-grid-bg opacity-40" />
      <div className="fixed top-1/4 right-1/4 w-96 h-96 bg-neon-purple/8 rounded-full blur-3xl" />

      <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }} className="relative w-full max-w-lg">
        <div className="glass-card p-8 relative overflow-hidden">
          <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-neon-purple/50 to-transparent" />

          <div className="text-center mb-8">
            <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-gradient-to-br from-neon-purple to-cyber-600 mb-4 shadow-neon-purple">
              <RiShieldCheckLine className="text-white text-2xl" />
            </div>
            <h1 className="font-display font-bold text-2xl text-white">Create Account</h1>
            <p className="text-white/40 text-sm mt-1">Join the Zynex verification network</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Role Selection */}
            <div>
              <label className="label">Account Type</label>
              <div className="grid grid-cols-1 gap-2">
                {roles.map(r => (
                  <button key={r.value} type="button" onClick={() => update('role', r.value)}
                    className={`flex items-start gap-3 p-3 rounded-xl border text-left transition-all ${form.role === r.value
                        ? 'bg-cyber-500/10 border-cyber-500/40 text-white'
                        : 'bg-white/3 border-white/8 text-white/50 hover:border-white/20'}`}>
                    <div className="flex-1">
                      <p className="font-medium text-sm">{r.label}</p>
                      <p className="text-xs text-white/30 mt-0.5">{r.desc}</p>
                    </div>
                    {form.role === r.value && <div className="w-2 h-2 rounded-full bg-cyber-400 mt-1.5 flex-shrink-0" />}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="label">Full Name</label>
                <div className="relative">
                  <RiUserLine className="absolute left-3 top-1/2 -translate-y-1/2 text-white/30" />
                  <input value={form.name} onChange={e => update('name', e.target.value)}
                    placeholder="Your name" required className="input-field pl-10" />
                </div>
              </div>
              <div>
                <label className="label">Organization</label>
                <div className="relative">
                  <RiBuildingLine className="absolute left-3 top-1/2 -translate-y-1/2 text-white/30" />
                  <input value={form.organization} onChange={e => update('organization', e.target.value)}
                    placeholder="Company / College" className="input-field pl-10" />
                </div>
              </div>
            </div>

            <div>
              <label className="label">Email Address</label>
              <div className="relative">
                <RiMailLine className="absolute left-3 top-1/2 -translate-y-1/2 text-white/30" />
                <input type="email" value={form.email} onChange={e => update('email', e.target.value)}
                  placeholder="you@example.com" required className="input-field pl-10" />
              </div>
            </div>

            <div>
              <label className="label">Password</label>
              <div className="relative">
                <RiLockLine className="absolute left-3 top-1/2 -translate-y-1/2 text-white/30" />
                <input type={showPwd ? 'text' : 'password'} value={form.password}
                  onChange={e => update('password', e.target.value)}
                  placeholder="Min. 8 characters" required className="input-field pl-10 pr-10" />
                <button type="button" onClick={() => setShowPwd(v => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-white/30 hover:text-white/60 transition-colors">
                  {showPwd ? <RiEyeOffLine /> : <RiEyeLine />}
                </button>
              </div>
            </div>

            <button type="submit" disabled={loading}
              className="btn-primary w-full flex items-center justify-center gap-2 py-3.5 mt-2">
              {loading ? (
                <> <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> Creating account... </>
              ) : (
                <> Create Account <RiArrowRightLine /> </>
              )}
            </button>
          </form>

          <p className="text-center text-white/40 text-sm mt-6">
            Already have an account?{' '}
            <Link to="/login" className="text-cyber-400 hover:text-cyber-300 font-medium transition-colors">Sign in</Link>
          </p>
        </div>
      </motion.div>
    </div>
  )
}
