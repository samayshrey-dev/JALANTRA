/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        void: '#050B16',
        surface: '#091426',
        deepblue: '#0B1F3A',
        electric: '#1677FF',
        cyanbrand: '#28D7FF',
        softwhite: '#F5F8FF',
        muted: '#91A4BC',
        techborder: '#1B3355',
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'Segoe UI', 'sans-serif'],
        display: ['Space Grotesk', 'Inter', 'system-ui', 'sans-serif'],
        mono: ['JetBrains Mono', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
    },
  },
  plugins: [],
};
