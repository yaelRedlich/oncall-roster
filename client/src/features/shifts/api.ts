import { ApiEndpoint } from '../../api/endpoints';
import { httpClient } from '../../api/httpClient';
import {
  parseIsoTimes,
  type DataResponse,
  type Paginated,
  type WithIsoTimes,
} from '../../api/types';
import type { DateRange } from '../../lib/dates';
import type { Shift, ShiftListParams } from './types';

type ShiftResponse = WithIsoTimes<Shift>;

const toShift = (shift: ShiftResponse): Shift => parseIsoTimes<Shift>(shift);

export async function fetchShifts(
  params: ShiftListParams,
  signal?: AbortSignal,
): Promise<Paginated<Shift>> {
  const response = await httpClient<Paginated<ShiftResponse>>(ApiEndpoint.shifts.list, {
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
