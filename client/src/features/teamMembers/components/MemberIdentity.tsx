import { Avatar, Group, Stack, Text, type MantineColor } from '@mantine/core';

const SIZES = {
  md: { avatar: 'md', name: 'sm' },
  lg: { avatar: 'lg', name: 'md' },
} as const;

interface MemberIdentityProps {
  name: string;
  details: string;
  color?: MantineColor;
  size?: keyof typeof SIZES;
}

/** Initials avatar, name and one line of details. */
export function MemberIdentity({
  name,
  details,
  color = 'brand',
  size = 'md',
}: MemberIdentityProps) {
  return (
    <Group gap="sm" wrap="nowrap">
      <Avatar name={name} color={color} variant="light" size={SIZES[size].avatar} />
      <Stack gap={2} miw={0}>
        <Text fw={600} fz={SIZES[size].name} truncate>
          {name}
        </Text>
        <Text fz="sm" c="dimmed" truncate>
          {details}
        </Text>
      </Stack>
    </Group>
  );
}
