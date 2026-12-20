/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./src/app/**/*.{ts,tsx}', './src/components/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        ink: '#172b35',
        muted: '#597079',
        canvas: '#f4f7f5',
        accent: '#0b7666',
        line: '#dce6e2',
      },
      boxShadow: {
        card: '0 8px 35px rgba(23,43,53,.055)',
      },
    },
  },
  plugins: [],
};
