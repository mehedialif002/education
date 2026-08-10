const colors = require('tailwindcss/colors')

module.exports = {
  presets: [require('frappe-ui/src/utils/tailwind.config')],
  content: [
    './index.html',
    './src/**/*.{vue,js,ts,jsx,tsx}',
    './node_modules/frappe-ui/src/components/**/*.{vue,js,ts,jsx,tsx}',
  ],
  theme: {
    extend: {
      // frappe-ui's preset replaces Tailwind's default palette with its own
      // limited set, so the accent colours used by the portal cards have to be
      // re-declared here. Re-adding a colour the preset already defines is a
      // no-op, so this is additive only.
      colors: {
        indigo: colors.indigo,
        violet: colors.violet,
        emerald: colors.emerald,
        teal: colors.teal,
        rose: colors.rose,
        amber: colors.amber,
        slate: colors.slate,
        pink: colors.pink,
      },
    },
  },
  plugins: [],
}