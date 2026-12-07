import { createTheme, type MantineColorsTuple } from '@mantine/core';

const brand: MantineColorsTuple = [
  '#F4F1FE',
  '#E6E0FD',
  '#CDBFFB',
  '#B19CF7',
  '#9879F2',
  '#8160EC',
  '#6C4BE0',
  '#5B3FD0',
  '#4A32AE',
  '#2E1A73',
];

export const theme = createTheme({
  primaryColor: 'brand',
  primaryShade: 7,
  colors: { brand },
  fontFamily: 'Inter, system-ui, sans-serif',
  headings: { fontFamily: 'Inter, system-ui, sans-serif', fontWeight: '700' },
  defaultRadius: 'md',
});
