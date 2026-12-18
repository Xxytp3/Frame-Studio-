/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        oled: '#0B0B0D',
        drawer: '#141417',
        card: '#18181C',
        raised: '#1D1D22',
        line: '#242429',
        ink: '#F5F5F7',
        muted: '#9A9AA3',
        faint: '#63636C',
        amber: {
          DEFAULT: '#F5A524',
          soft: '#FFC65C',
          deep: '#B8741A',
        },
      },
      fontFamily: {
        sans: ['"Inter"', 'system-ui', '-apple-system', '"Roboto"', '"Helvetica Neue"', 'Arial', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', '"Roboto Mono"', 'Menlo', 'monospace'],
        serif: ['"Playfair Display"', 'Georgia', 'serif'],
      },
      boxShadow: {
        sheet: '0 -18px 40px rgba(0, 0, 0, 0.45)',
        canvas: '0 18px 50px rgba(0, 0, 0, 0.55)',
      },
    },
  },
  plugins: [],
};
