/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        navy: {
          950: '#04070f',
          900: '#060b18',
          850: '#081020',
          800: '#0a1428',
          700: '#0f1d38',
          600: '#16294e',
          500: '#1f3a6b',
        },
        cyan: {
          glow: '#22d3ee',
          soft: '#67e8f9',
        },
        electric: {
          DEFAULT: '#2f7bff',
          dim: '#1a4fbf',
        },
        violet: {
          signal: '#8b5cf6',
          soft: '#c4b5fd',
          glow: '#a78bfa',
        },
      },
      fontFamily: {
        display: ['"Space Grotesk"', 'sans-serif'],
        body: ['"Inter"', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'monospace'],
      },
      boxShadow: {
        'glow-cyan': '0 0 24px rgba(34,211,238,0.22), 0 0 60px rgba(34,211,238,0.08)',
        'glow-violet': '0 0 24px rgba(139,92,246,0.22), 0 0 60px rgba(139,92,246,0.08)',
        'glow-soft': '0 0 18px rgba(34,211,238,0.14)',
        card: '0 8px 32px rgba(2,6,18,0.55), inset 0 1px 0 rgba(148,163,184,0.06)',
      },
      animation: {
        'pulse-slow': 'pulse 3s cubic-bezier(0.4,0,0.6,1) infinite',
        'ping-slow': 'ping 2.4s cubic-bezier(0,0,0.2,1) infinite',
        'float': 'float 7s ease-in-out infinite',
      },
      keyframes: {
        float: {
          '0%, 100%': { transform: 'translateY(0px)' },
          '50%': { transform: 'translateY(-6px)' },
        },
      },
    },
  },
  plugins: [],
};
