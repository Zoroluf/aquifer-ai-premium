/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        midnight: '#02060d',
        abyss: '#040b16',
        ocean: '#061526',
        trench: '#091d33',
        slateDeep: '#0d2640',
        emeraldGlow: '#10b981',
        turquoise: '#14b8a6',
        cyanElectric: '#22d3ee',
        ice: '#e8f4f8',
        mist: '#94b0c4',
        dim: '#5c778c',
        amberRisk: '#f59e0b',
        coralRisk: '#f43f5e',
      },
      fontFamily: {
        display: ['"Space Grotesk"', 'system-ui', 'sans-serif'],
        serif: ['"Instrument Serif"', 'Georgia', 'serif'],
        sans: ['"Inter"', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'monospace'],
      },
      backgroundImage: {
        'radial-abyss': 'radial-gradient(ellipse at 50% 0%, rgba(20, 184, 166, 0.14), transparent 60%)',
        'grid-subtle':
          'linear-gradient(to right, rgba(34, 211, 238, 0.04) 1px, transparent 1px), linear-gradient(to bottom, rgba(34, 211, 238, 0.04) 1px, transparent 1px)',
      },
      animation: {
        'pulse-slow': 'pulse 4s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'float-slow': 'float 8s ease-in-out infinite',
      },
      keyframes: {
        float: {
          '0%, 100%': { transform: 'translateY(0px)' },
          '50%': { transform: 'translateY(-10px)' },
        },
      },
    },
  },
  plugins: [],
};
