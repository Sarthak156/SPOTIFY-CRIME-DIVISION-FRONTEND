import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./src/**/*.{js,ts,jsx,tsx,mdx}'],
  theme: {
    extend: {
      boxShadow: {
        glow: '0 0 0 1px rgba(115, 255, 138, 0.22), 0 0 40px rgba(115, 255, 138, 0.12)',
      },
      backgroundImage: {
        'grid-pattern':
          'linear-gradient(rgba(115, 255, 138, 0.05) 1px, transparent 1px), linear-gradient(90deg, rgba(115, 255, 138, 0.05) 1px, transparent 1px)',
      },
    },
  },
  plugins: [],
};

export default config;
