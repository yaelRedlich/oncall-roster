import { ApiEndpoint } from '../../api/endpoints';
import { httpClient } from '../../api/httpClient';
import {
  parseIsoTimes,
  type DataResponse,
  type Paginated,
  type WithIsoTimes,
} from '../../api/types';
import type { DateRange } from '../../lib/dates';
import type { Shift, ShiftInput, ShiftListParams } from './types';

type ShiftResponse = WithIsoTimes<Shift>;

const toShift = (shift: ShiftResponse): Shift => parseIsoTimes<Shift>(shift);

const toRequestBody = ({ memberId, start, end }: ShiftInput) => ({
  memberId,
  start: start.toISOString(),
  end: end.toISOString(),
});

export async function fetchShifts(
  params: ShiftListParams,
  signal?: AbortSignal,
): Promise<Paginated<Shift>> {
  const response = await httpClient<Paginated<ShiftResponse>>(ApiEndpoint.shifts.collection, {
    query: { ...params },
    signal,
  });
  return { ...response, data: response.data.map(toShift) };
}

export async function fetchCurrentShifts(signal?: AbortSignal): Promise<Shift[]> {
  const { data } = await httpClient<DataResponse<ShiftResponse[]>>(ApiEndpoint.shifts.current, {
    signal,
  });
  return data.map(toShift);
}

export async function fetchShiftsInRange(
  { from, to }: DateRange,
  signal?: AbortSignal,
): Promise<Shift[]> {
  const { data } = await httpClient<DataResponse<ShiftResponse[]>>(ApiEndpoint.shifts.range, {
    query: { from: from.toISOString(), to: to.toISOString() },
    signal,
  });
  return data.map(toShift);
}

export async function createShift(input: ShiftInput): Promise<Shift> {
  const { data } = await httpClient<DataResponse<ShiftResponse>>(ApiEndpoint.shifts.collection, {
    method: 'POST',
    body: toRequestBody(input),
  });
  return toShift(data);
}

export async function updateShift(shiftId: string, input: ShiftInput): Promise<Shift> {
  const { data } = await httpClient<DataResponse<ShiftResponse>>(ApiEndpoint.shifts.byId(shiftId), {
    method: 'PATCH',
    body: toRequestBody(input),
  });
  return toShift(data);
}

export async function deleteShift(shiftId: string): Promise<void> {
  await httpClient<void>(ApiEndpoint.shifts.byId(shiftId), { method: 'DELETE' });
}
