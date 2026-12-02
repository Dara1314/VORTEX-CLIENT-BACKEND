/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        vortex: {
          dark: '#0B0B10',
          surface: '#151014',
          card: 'rgba(24, 16, 20, 0.85)',
          border: 'rgba(239, 68, 68, 0.3)',
          purple: '#EF4444', // Replaced with Crimson Red
          pink: '#F43F5E',   // Rose Crimson Accent
          green: '#22C55E',
          accent: '#DC2626', // Scarlet Red
          glow: 'rgba(239, 68, 68, 0.45)',
        }
      },
      fontFamily: {
        sans: ['Inter', 'sans-serif'],
      },
      boxShadow: {
        'glow-purple': '0 0 25px -4px rgba(239, 68, 68, 0.45)',
        'glow-pink': '0 0 25px -4px rgba(244, 63, 94, 0.45)',
        'glow-green': '0 0 25px -4px rgba(34, 197, 94, 0.45)',
        'glow-red': '0 0 25px -4px rgba(239, 68, 68, 0.55)',
      }
    },
  },
  plugins: [],
};
