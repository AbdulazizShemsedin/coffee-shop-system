import type { Config } from 'tailwindcss';

const config: Config = {
  content: [
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/features/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      boxShadow: {
        '2xs': '0 1px 1px 0 rgb(28 21 18 / 0.03)',
        xs: '0 1px 2px 0 rgb(28 21 18 / 0.05)',
      },
    },
  },
  plugins: [],
};

export default config;
