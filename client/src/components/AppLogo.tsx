import { Group, Text, ThemeIcon } from '@mantine/core';

export function AppLogo({ inverted = false }: { inverted?: boolean }) {
  return (
    <Group gap="sm">
      <ThemeIcon
        size={38}
        radius="md"
        variant={inverted ? 'light' : 'filled'}
        color={inverted ? 'gray' : 'brand'}
      >
        <svg
          aria-hidden="true"
          width="20"
          height="20"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
          <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" />
        </svg>
      </ThemeIcon>
      <Text fw={700} fz="lg" c={inverted ? 'white' : undefined}>
        On-Call Roster
      </Text>
    </Group>
  );
}
