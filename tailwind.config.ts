import type { Config } from 'tailwindcss'

const config: Config = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        navy: {
          DEFAULT: '#0f2444',
          light: '#1a3a6b',
        },
        gold: {
          DEFAULT: '#c9a84c',
          light: '#e8c97a',
        },
      },
    },
  },
  plugins: [],
}
export default config
