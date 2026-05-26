/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        darkBg: '#0f0f0f',
        panelBg: '#1c1c1e',
        headerBg: '#161616',
      }
    },
  },
  plugins: [],
}
