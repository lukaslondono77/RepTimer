/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  theme: {
    extend: {
      colors: {
        ink: {
          950: '#050507',
          900: '#0a0a0c',
          850: '#101015',
          800: '#15161d',
          700: '#1f2029',
          600: '#2a2b36',
          500: '#3b3d4a'
        },
        accent: {
          green: '#22d36b',
          yellow: '#facc15',
          red: '#ef4444',
          blue: '#38bdf8',
          purple: '#a78bfa'
        }
      },
      fontFamily: {
        display: ['"Inter Tight"', 'Inter', 'system-ui', 'sans-serif'],
        body: ['Inter', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'monospace']
      },
      fontSize: {
        mega: ['clamp(7rem, 38vw, 18rem)', { lineHeight: '0.9', letterSpacing: '-0.04em' }],
        ultra: ['clamp(5rem, 28vw, 14rem)', { lineHeight: '0.9', letterSpacing: '-0.03em' }]
      },
      boxShadow: {
        glow: '0 0 60px rgba(34, 211, 107, 0.35)',
        'glow-red': '0 0 80px rgba(239, 68, 68, 0.45)',
        'glow-yellow': '0 0 60px rgba(250, 204, 21, 0.35)',
        soft: '0 8px 30px rgba(0, 0, 0, 0.45)'
      },
      animation: {
        'pulse-slow': 'pulse 2.4s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'pulse-fast': 'pulse 0.9s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'spin-slow': 'spin 8s linear infinite',
        'ping-once': 'ping 0.6s cubic-bezier(0, 0, 0.2, 1) 1'
      }
    }
  },
  plugins: []
};
