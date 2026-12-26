const defaultTheme = require('tailwindcss/defaultTheme')
const plugin       = require('tailwindcss/plugin')

module.exports = {
  content: [
    './source/**/*.md', './source/**/*.php', './source/*.php', './source/_assets/js/*.js'
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter var', ...defaultTheme.fontFamily.sans],
        mono: ['Fira Code', ...defaultTheme.fontFamily.mono]
      },
    },
  },
  plugins: [

    plugin(function({ addUtilities }) {
      const flexBasis = {
        '.flex-basis-full': {
          'flex-basis': '100%',
        },
        '.flex-basis-auto': {
          'flex-basis': 'auto',
        },
      }

      addUtilities(flexBasis, {
        variants: ['responsive'],
      })
    }),
  ]
}
