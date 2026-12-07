import { fireEvent, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { ShiftsTable } from '../../../../src/features/shifts/components/ShiftsTable';
import type { Shift } from '../../../../src/features/shifts/types';
import { renderWithMantine } from '../../../helpers/renderWithMantine';

const HOUR_MS = 60 * 60 * 1000;

const member = {
  id: 'member-1',
  name: 'Dana Levi',
  jobTitle: 'Backend Engineer',
  email: 'dana@example.com',
  phone: '050-1000001',
};

/** A shift from `startInHours` to `endInHours` relative to now. */
function shift(id: string, startInHours: number, endInHours: number): Shift {
  const now = Date.now();
  return {
    id,
    member,
    start: new Date(now + startInHours * HOUR_MS),
    end: new Date(now + endInHours * HOUR_MS),
  };
}

const upcoming = shift('upcoming', 2, 10);
const active = shift('active', -2, 6);
const ended = shift('ended', -10, -2);

const buttons = (name: string) => screen.queryAllByRole('button', { name });

describe('ShiftsTable', () => {
  it('shows each shift with its member, contact and status', () => {
    renderWithMantine(<ShiftsTable shifts={[upcoming, active, ended]} />);

    expect(screen.getAllByText('Dana Levi')).toHaveLength(3);
    expect(screen.getAllByRole('link', { name: '050-1000001' })[0]).toHaveAttribute(
      'href',
      'tel:050-1000001',
    );
    expect(screen.getByText('Upcoming')).toBeInTheDocument();
    expect(screen.getByText('On call now')).toBeInTheDocument();
    expect(screen.getByText('Ended')).toBeInTheDocument();
  });

  it('shows no actions to viewers', () => {
    renderWithMantine(<ShiftsTable shifts={[upcoming, active]} />);

    expect(buttons('Edit')).toHaveLength(0);
    expect(buttons('Delete')).toHaveLength(0);
  });

  it('offers Edit and Delete only for shifts that have not ended', () => {
    renderWithMantine(
      <ShiftsTable
        shifts={[upcoming, active, ended]}
        actions={{ onEdit: vi.fn(), onDelete: vi.fn() }}
      />,
    );

    expect(buttons('Edit')).toHaveLength(2);
    expect(buttons('Delete')).toHaveLength(2);
  });

  it('passes the chosen shift to the action', () => {
    const onEdit = vi.fn();
    const onDelete = vi.fn();
    renderWithMantine(<ShiftsTable shifts={[upcoming]} actions={{ onEdit, onDelete }} />);

    fireEvent.click(screen.getByRole('button', { name: 'Delete' }));
    fireEvent.click(screen.getByRole('button', { name: 'Edit' }));

    expect(onDelete).toHaveBeenCalledWith(upcoming);
    expect(onEdit).toHaveBeenCalledWith(upcoming);
  });
});
