import { Avatar, Box, Paper, Stack, Text } from '@mantine/core';
import type { TeamMember } from '../types';
import { ContactLinks } from './ContactLinks';

const BANNER_HEIGHT = 64;
const AVATAR_SIZE = 68;

export function TeamMemberCard({ member }: { member: TeamMember }) {
  return (
    <Paper withBorder radius="lg" style={{ overflow: 'hidden' }}>
      <Box h={BANNER_HEIGHT} bg="brand.9" />
      <Stack align="center" gap={4} px="md" mt={-AVATAR_SIZE / 2}>
        <Avatar
          name={member.name}
          color="brand"
          variant="light"
          size={AVATAR_SIZE}
          bg="brand.0"
          style={{ border: '4px solid var(--mantine-color-white)' }}
        />
        <Text fw={700} fz="lg" mt="xs" ta="center">
          {member.name}
        </Text>
        <Text fz="sm" c="dimmed" ta="center">
          {member.jobTitle}
        </Text>
      </Stack>
      <Box px="md" py="md">
        <ContactLinks phone={member.phone} email={member.email} />
      </Box>
    </Paper>
  );
}
