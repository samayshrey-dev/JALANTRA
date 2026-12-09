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
        sans: ['"Times New Roman"', 'Times', '"Liberation Serif"', 'Georgia', 'serif'],
        display: ['"Times New Roman"', 'Times', '"Liberation Serif"', 'Georgia', 'serif'],
        serif: ['"Times New Roman"', 'Times', '"Liberation Serif"', 'Georgia', 'serif'],
        mono: ['"Times New Roman"', 'Times', '"Liberation Serif"', 'Georgia', 'serif'],
      },
    },
  },
  plugins: [],
};
