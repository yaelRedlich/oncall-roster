import { ApiEndpoint } from '../../api/endpoints';
import { httpClient } from '../../api/httpClient';
import { parseIsoTimes, type DataResponse, type WithIsoTimes } from '../../api/types';
import type { Shift } from './types';

type ShiftResponse = WithIsoTimes<Shift>;

const toShift = (shift: ShiftResponse): Shift => parseIsoTimes<Shift>(shift);

export async function fetchCurrentShifts(): Promise<Shift[]> {
  const { data } = await httpClient<DataResponse<ShiftResponse[]>>(ApiEndpoint.shifts.current);
  return data.map(toShift);
}
