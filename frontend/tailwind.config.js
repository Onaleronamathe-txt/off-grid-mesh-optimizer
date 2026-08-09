/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,jsx,ts,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        background: '#000000',
        foreground: '#E0E0E0',
        card: '#0A0A0A',
        'card-foreground': '#E0E0E0',
        primary: '#D4AF37',
        'primary-foreground': '#000000',
        secondary: '#242424',
        'secondary-foreground': '#E0E0E0',
        muted: '#141414',
        'muted-foreground': '#808080',
        border: '#262626',
        ring: '#D4AF37',
      },
      fontFamily: {
        sans: ['Space Grotesk', 'sans-serif'],
        mono: ['JetBrains Mono', 'monospace'],
      },
    },
  },
  plugins: [],
}