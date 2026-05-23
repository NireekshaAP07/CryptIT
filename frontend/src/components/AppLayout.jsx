import Navbar from './Navbar'

export default function AppLayout({ children }) {
  return (
    <div className="min-h-screen bg-dark-950">
      <Navbar />
      <main className="lg:ml-64 min-h-screen pt-16 lg:pt-0">
        <div className="cyber-grid-bg min-h-screen">
          {children}
        </div>
      </main>
    </div>
  )
}
