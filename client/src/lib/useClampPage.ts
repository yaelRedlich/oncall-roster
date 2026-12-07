import { useEffect } from 'react';

/** A page past the end (e.g. from an old link or after deleting the last row) moves to the last page. */
export function useClampPage(
  page: number,
  totalPages: number | undefined,
  onPageChange: (page: number) => void,
): void {
  useEffect(() => {
    if (totalPages && page > totalPages) onPageChange(totalPages);
  }, [page, totalPages, onPageChange]);
}
