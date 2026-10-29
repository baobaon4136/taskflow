import type { Config } from 'tailwindcss';

const config: Config = {
  darkMode: 'class',
  content: ['./src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: { surface: '#1E293B', ink: '#E2E8F0', panel: '#273449' },
    },
  },
  plugins: [],
};
export default config;
