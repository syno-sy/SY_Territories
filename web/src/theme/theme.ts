import { createTheme } from '@mantine/core';

export const theme = createTheme({
  colors: {
    // SY brand colour, same as --primary in SY_Hud: #fd366e
    brand: [
      '#ffeaf0',
      '#ffd1dd',
      '#ffa8c0',
      '#ff80a3',
      '#fe5f8b',
      '#fe4a7d',
      '#fd366e',
      '#dc2259',
      '#b01746',
      '#800f32',
    ],
    dark: [
      '#f5f3ec',
      '#dde3e5',
      '#c3ced2',
      '#8fa0a7',
      '#41565f',
      '#2b4049',
      '#1d323b',
      '#0e1d24',
      '#0a161b',
      '#060e12',
    ],
  },
  primaryColor: 'brand',
  primaryShade: 6,
  defaultRadius: 7,
  fontFamily: "'Barlow Condensed', 'Arial Narrow', sans-serif",
  components: {
    Button: {
      // A variable, so disabled buttons keep their own readable text colour
      vars: () => ({ root: { '--button-color': '#1a0610' } }),
      styles: { root: { fontWeight: 700, textTransform: 'uppercase' } },
    },
  },
});
