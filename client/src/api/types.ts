export interface PaginationParams {
  page: number;
  limit: number;
}

export interface PageInfo extends PaginationParams {
  total: number;
  totalPages: number;
}

export interface Paginated<T> {
  data: T[];
  pagination: PageInfo;
}

export interface DataResponse<T> {
  data: T;
}

interface TimeRange {
  start: Date;
  end: Date;
}

/** A record as sent over the wire: `start` and `end` are ISO-8601 strings. */
export type WithIsoTimes<T extends TimeRange> = Omit<T, 'start' | 'end'> & {
  start: string;
  end: string;
};

export function parseIsoTimes<T extends TimeRange>(record: WithIsoTimes<T>): T {
  return { ...record, start: new Date(record.start), end: new Date(record.end) } as T;
}
