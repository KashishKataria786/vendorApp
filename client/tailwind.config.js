/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        ink: 'var(--ink)',
        shutter: 'var(--shutter)',
        'shutter-strong': 'var(--shutter-strong)',
        'shutter-soft': 'var(--shutter-soft)',
        signboard: 'var(--signboard)',
        chalk: 'var(--chalk)',
        paper: 'var(--paper)',
        line: 'var(--line)',
        muted: 'var(--muted)',
        pudina: 'var(--pudina)',
        'pudina-soft': 'var(--pudina-soft)',
        mirchi: 'var(--mirchi)',
        'mirchi-soft': 'var(--mirchi-soft)',
      },
      fontFamily: {
        display: ['"Yatra One"', 'system-ui', 'sans-serif'],
        sans: ['Mukta', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        hard: 'var(--hard)',
        'hard-pressed': 'var(--hard-pressed)',
      },
      borderRadius: {
        pill: '999px',
        btn: '10px',
        card: '14px',
        ticket: '16px',
        sheet: '22px',
      },
    },
  },
  plugins: [],
};
