import { Anchor, Stack } from '@mantine/core';
import type { TeamMemberSummary } from '../types';

export function ContactLinks({ phone, email }: Pick<TeamMemberSummary, 'phone' | 'email'>) {
  return (
    <Stack gap={2}>
      <Anchor href={`tel:${phone}`} fz="sm" c="dark.6">
        {phone}
      </Anchor>
      <Anchor href={`mailto:${email}`} fz="sm" c="dimmed">
        {email}
      </Anchor>
    </Stack>
  );
}
