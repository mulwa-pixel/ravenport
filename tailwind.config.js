/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        obsidian: '#0B0F17',
        slatecard: '#111827',
        emeraldbrand: '#059669',
        amberbrand: '#D97706',
      }
    },
  },
  plugins: [],
};
