/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./src/**/*.{js,ts,jsx,tsx,mdx}'],
  theme: {
    extend: {
      colors: {
        // "brand" pasa de azul a tinta (casi negro). Todo lo que usaba brand-* cambia solo.
        brand: {
          50: '#F7F5EF',
          100: '#EEEBE2',
          200: '#DDD9CC',
          300: '#BDB9AB',
          400: '#9A978F',
          500: '#75737D',
          600: '#16161A',
          700: '#2B2B31',
          800: '#1E1E23',
          900: '#121215',
        },
        // Los colores de una diana oficial
        diana: {
          gold: '#F6C32B',
          red: '#DE3A2C',
          blue: '#2E78C7',
          ink: '#16161A',
        },
        // Neutros cálidos (sustituyen al gris azulado de slate)
        slate: {
          50: '#FBFAF7',
          100: '#F3F1EA',
          200: '#E7E3D9',
          300: '#D3CFC3',
          400: '#9C998F',
          500: '#6B6B70',
          600: '#55555B',
          700: '#3B3B41',
          800: '#26262B',
          900: '#1A1A1E',
          950: '#121214',
        },
        accent: {
          50: '#fff7ed',
          100: '#ffedd5',
          400: '#fb923c',
          500: '#f97316',
          600: '#ea6c0f',
        },
      },
      fontFamily: {
        sans: ['var(--font-bricolage)', 'system-ui', 'sans-serif'],
        mono: ['var(--font-geist-mono)', 'monospace'],
      },
    },
  },
  plugins: [],
}
