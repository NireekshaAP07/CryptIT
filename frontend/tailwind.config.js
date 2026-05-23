/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  theme: {
    extend: {
      colors: {
        cyber: {
          50:  '#edfcff',
          100: '#d6f6ff',
          200: '#b5f0ff',
          300: '#83e8ff',
          400: '#48d6f8',
          500: '#1cb9e4',
          600: '#0994c1',
          700: '#0b769c',
          800: '#0f6080',
          900: '#124f6a',
          950: '#0a3347',
        },
        neon: {
          green:  '#00ff88',
          blue:   '#00d4ff',
          purple: '#bf5fff',
          pink:   '#ff2d78',
          yellow: '#ffd700',
        },
        dark: {
          950: '#020509',
          900: '#060d15',
          800: '#0a1628',
          700: '#0f2040',
          600: '#162a52',
          500: '#1e3a6e',
        }
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        mono: ['JetBrains Mono', 'Fira Code', 'monospace'],
        display: ['Syne', 'Inter', 'sans-serif']
      },
      backgroundImage: {
        'cyber-grid': "linear-gradient(rgba(0,212,255,0.05) 1px, transparent 1px), linear-gradient(90deg, rgba(0,212,255,0.05) 1px, transparent 1px)",
        'hero-gradient': 'radial-gradient(ellipse at 20% 50%, rgba(0,212,255,0.15) 0%, transparent 50%), radial-gradient(ellipse at 80% 20%, rgba(191,95,255,0.15) 0%, transparent 50%), linear-gradient(180deg, #020509 0%, #060d15 100%)',
        'card-gradient': 'linear-gradient(135deg, rgba(255,255,255,0.05) 0%, rgba(255,255,255,0.02) 100%)',
        'genuine-gradient': 'linear-gradient(135deg, rgba(0,255,136,0.15), rgba(0,212,255,0.1))',
        'fake-gradient': 'linear-gradient(135deg, rgba(255,45,120,0.15), rgba(255,100,50,0.1))',
        'modified-gradient': 'linear-gradient(135deg, rgba(255,215,0,0.15), rgba(255,100,0,0.1))',
      },
      boxShadow: {
        'neon-blue':   '0 0 20px rgba(0,212,255,0.4), 0 0 40px rgba(0,212,255,0.1)',
        'neon-green':  '0 0 20px rgba(0,255,136,0.4), 0 0 40px rgba(0,255,136,0.1)',
        'neon-red':    '0 0 20px rgba(255,45,120,0.4), 0 0 40px rgba(255,45,120,0.1)',
        'neon-purple': '0 0 20px rgba(191,95,255,0.4), 0 0 40px rgba(191,95,255,0.1)',
        'glass':       '0 8px 32px rgba(0,0,0,0.4), inset 0 1px 0 rgba(255,255,255,0.1)',
        'card':        '0 4px 24px rgba(0,0,0,0.3)',
      },
      animation: {
        'pulse-slow':    'pulse 3s cubic-bezier(0.4,0,0.6,1) infinite',
        'glow':          'glow 2s ease-in-out infinite alternate',
        'scan':          'scan 2s linear infinite',
        'float':         'float 6s ease-in-out infinite',
        'matrix':        'matrix 20s linear infinite',
        'spin-slow':     'spin 8s linear infinite',
        'bounce-subtle': 'bounceSubtle 2s ease-in-out infinite',
      },
      keyframes: {
        glow: {
          '0%': { boxShadow: '0 0 5px rgba(0,212,255,0.2)' },
          '100%': { boxShadow: '0 0 30px rgba(0,212,255,0.8), 0 0 60px rgba(0,212,255,0.3)' }
        },
        scan: {
          '0%': { transform: 'translateY(-100%)' },
          '100%': { transform: 'translateY(100vh)' }
        },
        float: {
          '0%, 100%': { transform: 'translateY(0px)' },
          '50%': { transform: 'translateY(-20px)' }
        },
        bounceSubtle: {
          '0%, 100%': { transform: 'translateY(0)' },
          '50%': { transform: 'translateY(-5px)' }
        }
      },
      backdropBlur: { xs: '2px' },
      borderRadius: { '4xl': '2rem', '5xl': '3rem' }
    }
  },
  plugins: []
}
