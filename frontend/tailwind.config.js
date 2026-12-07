/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        void: '#060F1E',
        surface: '#0A172B',
        deepblue: '#0B1F3A',
        electric: '#1677FF',
        cyanbrand: '#28D7FF',
        softwhite: '#F5F8FF',
        paper: '#F7F9FC',
        ink: '#0B1F3A',
        muted: '#91A4BC',
        techborder: '#172B47',
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'Segoe UI', 'sans-serif'],
        display: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
        mono: ['JetBrains Mono', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
    },
  },
  plugins: [],
};
