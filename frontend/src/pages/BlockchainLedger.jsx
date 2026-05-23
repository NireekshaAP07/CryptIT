import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import AppLayout from '../components/AppLayout'
import { ledgerAPI } from '../services/api'
import toast from 'react-hot-toast'
import {
  RiDatabase2Line, RiCheckLine, RiCloseLine, RiLinksLine,
  RiTimeLine, RiArrowLeftLine, RiArrowRightLine, RiShieldCheckLine
} from 'react-icons/ri'
import { format } from 'date-fns'

export default function BlockchainLedger() {
  const [blocks, setBlocks] = useState([])
  const [page, setPage] = useState(1)
  const [pages, setPages] = useState(1)
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(true)
  const [validating, setValidating] = useState(false)
  const [chainValid, setChainValid] = useState(null)
  const [expanded, setExpanded] = useState(null)

  const fetchBlocks = (p = 1) => {
    setLoading(true)
    ledgerAPI.getChain({ page: p, limit: 10 })
      .then(res => {
        setBlocks(res.data.blocks || [])
        setPages(res.data.pages || 1)
        setTotal(res.data.total || 0)
        setPage(p)
      })
      .catch(err => toast.error(err.message || 'Failed to load ledger'))
      .finally(() => setLoading(false))
  }

  useEffect(() => { fetchBlocks() }, [])

  const handleValidate = () => {
    setValidating(true)
    ledgerAPI.validate()
      .then(res => {
        setChainValid(res.data)
        toast.success(res.data.valid ? 'Chain integrity verified!' : 'Chain integrity compromised!')
      })
      .catch(err => toast.error(err.message))
      .finally(() => setValidating(false))
  }

  return (
    <AppLayout>
      <div className="page-container">
        <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="mb-8 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="section-title mb-1">Blockchain Ledger</h1>
            <p className="text-white/40 text-sm">Immutable proof-of-work chain · {total} blocks mined</p>
          </div>
          <button onClick={handleValidate} disabled={validating} className="btn-primary flex items-center gap-2 text-sm py-2.5 px-5 self-start">
            {validating ? <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : <RiShieldCheckLine />}
            {validating ? 'Validating…' : 'Validate Chain'}
          </button>
        </motion.div>

        {/* Chain validation result */}
        {chainValid && (
          <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}
            className={`glass-card p-4 mb-6 border ${chainValid.valid ? 'border-neon-green/30 bg-neon-green/5' : 'border-neon-pink/30 bg-neon-pink/5'}`}>
            <div className="flex items-center gap-3">
              {chainValid.valid ? <RiCheckLine className="text-neon-green text-xl" /> : <RiCloseLine className="text-neon-pink text-xl" />}
              <div>
                <p className={`font-semibold text-sm ${chainValid.valid ? 'text-neon-green' : 'text-neon-pink'}`}>
                  {chainValid.valid ? 'Chain Integrity Verified' : 'Chain Integrity Compromised'}
                </p>
                <p className="text-white/40 text-xs">{chainValid.details}</p>
              </div>
            </div>
          </motion.div>
        )}

        {/* Blocks list */}
        <div className="space-y-3">
          {loading ? (
            [...Array(5)].map((_, i) => <div key={i} className="skeleton h-24 rounded-2xl" />)
          ) : blocks.length === 0 ? (
            <div className="glass-card p-16 text-center">
              <RiDatabase2Line className="text-white/10 text-5xl mx-auto mb-4" />
              <p className="text-white/30">No blocks in the ledger yet. Issue a certificate to create the genesis block.</p>
            </div>
          ) : (
            blocks.map((block, i) => (
              <motion.div key={block.blockIndex} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.05 }}
                className="glass-card overflow-hidden hover:border-cyber-500/20 transition-all duration-300">
                {/* Block header */}
                <button onClick={() => setExpanded(expanded === block.blockIndex ? null : block.blockIndex)}
                  className="w-full flex items-center gap-4 p-5 text-left">
                  {/* Block number */}
                  <div className={`w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0 font-display font-bold text-sm
                    ${block.isGenesis ? 'bg-neon-purple/15 text-neon-purple border border-neon-purple/20' : 'bg-cyber-500/10 text-cyber-400 border border-cyber-500/15'}`}>
                    #{block.blockIndex}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="text-white text-sm font-medium truncate">
                        {block.isGenesis ? '🏁 Genesis Block' : `📜 ${block.transactionData?.studentName || 'Certificate Transaction'}`}
                      </p>
                      {block.transactionData?.action && (
                        <span className={`text-xs px-2 py-0.5 rounded-full ${block.transactionData.action === 'ISSUE' ? 'bg-neon-green/10 text-neon-green' :
                            block.transactionData.action === 'REVOKE' ? 'bg-neon-pink/10 text-neon-pink' : 'bg-cyber-500/10 text-cyber-400'}`}>
                          {block.transactionData.action}
                        </span>
                      )}
                    </div>
                    <p className="text-white/30 text-xs font-mono mt-1 truncate">{block.currentHash}</p>
                  </div>
                  <div className="text-right flex-shrink-0 hidden sm:block">
                    <p className="text-white/40 text-xs flex items-center gap-1"><RiTimeLine /> {format(new Date(block.timestamp), 'MMM d, HH:mm')}</p>
                    <p className="text-white/20 text-xs font-mono mt-1">Nonce: {block.nonce}</p>
                  </div>
                </button>

                {/* Expanded details */}
                {expanded === block.blockIndex && (
                  <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }}
                    className="border-t border-white/5 p-5 space-y-3 bg-dark-900/30">
                    <div>
                      <p className="text-white/30 text-xs mb-1">Current Hash</p>
                      <p className="hash-display">{block.currentHash}</p>
                    </div>
                    <div>
                      <p className="text-white/30 text-xs mb-1">Previous Hash</p>
                      <p className="hash-display">{block.previousHash}</p>
                    </div>
                    {block.merkleRoot && (
                      <div>
                        <p className="text-white/30 text-xs mb-1">Merkle Root</p>
                        <p className="hash-display">{block.merkleRoot}</p>
                      </div>
                    )}
                    <div className="grid grid-cols-2 gap-3">
                      <div className="p-2 rounded-lg bg-white/3"><p className="text-white/30 text-xs">Nonce</p><p className="text-white text-sm font-mono">{block.nonce}</p></div>
                      <div className="p-2 rounded-lg bg-white/3"><p className="text-white/30 text-xs">Difficulty</p><p className="text-white text-sm font-mono">{block.difficulty || 2}</p></div>
                    </div>
                    {block.transactionData?.certificateId && block.transactionData.certificateId !== 'GENESIS' && (
                      <div className="p-3 rounded-xl bg-cyber-500/5 border border-cyber-500/15">
                        <p className="text-cyber-400 text-xs font-mono mb-2">Transaction Data</p>
                        <div className="grid grid-cols-2 gap-2 text-xs">
                          {[
                            ['Cert ID', block.transactionData.certificateId],
                            ['Student', block.transactionData.studentName],
                            ['Reg No.', block.transactionData.registerNumber],
                            ['College', block.transactionData.collegeName],
                            ['Degree', block.transactionData.degree],
                            ['Action', block.transactionData.action],
                          ].filter(([, v]) => v).map(([k, v]) => (
                            <div key={k}><span className="text-white/30">{k}: </span><span className="text-white/70">{v}</span></div>
                          ))}
                        </div>
                      </div>
                    )}
                  </motion.div>
                )}

                {/* Chain link indicator */}
                {i < blocks.length - 1 && (
                  <div className="flex justify-center -mb-3 relative z-10">
                    <div className="w-6 h-6 rounded-full bg-dark-800 border border-white/10 flex items-center justify-center">
                      <RiLinksLine className="text-cyber-400 text-xs" />
                    </div>
                  </div>
                )}
              </motion.div>
            ))
          )}
        </div>

        {/* Pagination */}
        {pages > 1 && (
          <div className="flex items-center justify-center gap-4 mt-8">
            <button onClick={() => fetchBlocks(page - 1)} disabled={page <= 1}
              className="btn-secondary py-2 px-4 text-sm flex items-center gap-1 disabled:opacity-30">
              <RiArrowLeftLine /> Prev
            </button>
            <span className="text-white/40 text-sm font-mono">Page {page} / {pages}</span>
            <button onClick={() => fetchBlocks(page + 1)} disabled={page >= pages}
              className="btn-secondary py-2 px-4 text-sm flex items-center gap-1 disabled:opacity-30">
              Next <RiArrowRightLine />
            </button>
          </div>
        )}
      </div>
    </AppLayout>
  )
}
