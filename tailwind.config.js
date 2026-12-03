export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: { extend: { colors: {
    bg: 'rgb(var(--bg) / <alpha-value>)',
    accent: 'rgb(var(--accent) / <alpha-value>)'
  } } },
  plugins: []
};
