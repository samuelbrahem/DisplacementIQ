import type { Config } from 'tailwindcss';

export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        brand: { 50: '#eff6ff', 100: '#dbeafe', 500: '#3b82f6', 600: '#2563eb', 700: '#1d4ed8' },
        surface: { 0: '#0a0a0f', 1: '#111118', 2: '#1a1a24', 3: '#24242f', 4: '#2e2e3a' },
      },
    },
  },
  plugins: [],
} satisfies Config;
