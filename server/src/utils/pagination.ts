export interface PaginationParams {
  page: number;
  limit: number;
}

export interface PaginatedResult<T> {
  data: T[];
  pagination: PaginationParams & { total: number; totalPages: number };
}

export function toSkip({ page, limit }: PaginationParams): number {
  return (page - 1) * limit;
}

export function toPaginatedResult<T>(
  data: T[],
  total: number,
  { page, limit }: PaginationParams,
): PaginatedResult<T> {
  return { data, pagination: { page, limit, total, totalPages: Math.ceil(total / limit) } };
}
