/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        brand: {
          50:  '#f0edff',
          100: '#ddd6fe',
          200: '#c4b5fd',
          300: '#a78bfa',
          400: '#8b6cf8',
          500: '#7c5cfc',
          600: '#6344e0',
          700: '#4c33b8',
          800: '#382590',
          900: '#251a68',
        },
        surface: {
          0: '#050507',
          1: '#0c0c10',
          2: '#111116',
          3: '#17171e',
          4: '#1e1e28',
        },
        mint: {
          400: '#00d4aa',
          500: '#00b894',
        }
      },
      fontFamily: {
        sans: ['Inter', '-apple-system', 'BlinkMacSystemFont', 'sans-serif'],
        mono: ['JetBrains Mono', 'SF Mono', 'Fira Code', 'monospace'],
      },
      borderRadius: {
        '2xl': '1rem',
        '3xl': '1.25rem',
      },
      animation: {
        'fade-in-up': 'fade-in-up 0.5s ease-out forwards',
        'fade-in': 'fade-in 0.4s ease-out forwards',
        'slide-in-right': 'slide-in-right 0.4s ease-out forwards',
        'float': 'float 3s ease-in-out infinite',
      }
    },
  },
  plugins: [],
}
