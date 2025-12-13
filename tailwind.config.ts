import type { Config } from 'tailwindcss';

export default {
  content: [
    './index.html',
    './index.tsx',
    './App.tsx',
    './components/**/*.{ts,tsx}',
    './docs/**/*.{ts,tsx,html,md}',
  ],
  theme: {
    extend: {},
  },
  plugins: [],
} satisfies Config;
