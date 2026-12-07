import { useCallback } from 'react';
import { useSearchParams } from 'react-router';
import { ShiftScope } from '../features/shifts/types';

export const BoardTab = {
  Shifts: 'shifts',
  TeamMembers: 'team',
} as const;

export type BoardTab = (typeof BoardTab)[keyof typeof BoardTab];

const SearchParam = {
  Tab: 'tab',
  Scope: 'scope',
  Member: 'member',
  Page: 'page',
} as const;

interface BoardState {
  tab: BoardTab;
  scope: ShiftScope;
  memberId?: string;
  page: number;
}

const DEFAULT_STATE: BoardState = { tab: BoardTab.Shifts, scope: ShiftScope.Upcoming, page: 1 };

function oneOf<T extends string>(value: string | null, allowed: Record<string, T>): T | undefined {
  return Object.values(allowed).find((option) => option === value);
}

function parseBoardState(params: URLSearchParams): BoardState {
  const page = Number(params.get(SearchParam.Page));
  return {
    tab: oneOf(params.get(SearchParam.Tab), BoardTab) ?? DEFAULT_STATE.tab,
    scope: oneOf(params.get(SearchParam.Scope), ShiftScope) ?? DEFAULT_STATE.scope,
    memberId: params.get(SearchParam.Member) ?? undefined,
    page: Number.isInteger(page) && page >= 1 ? page : DEFAULT_STATE.page,
  };
}

/** Default values are left out, so the plain board has a clean URL. */
function toSearchParams({ tab, scope, memberId, page }: BoardState): URLSearchParams {
  const params = new URLSearchParams();
  if (tab !== DEFAULT_STATE.tab) params.set(SearchParam.Tab, tab);
  if (scope !== DEFAULT_STATE.scope) params.set(SearchParam.Scope, scope);
  if (memberId) params.set(SearchParam.Member, memberId);
  if (page !== DEFAULT_STATE.page) params.set(SearchParam.Page, String(page));
  return params;
}

/**
 * Board state kept in the URL, so a refresh or a shared link shows the same view.
 * Changing a filter goes back to page 1.
 */
export function useBoardSearchParams() {
  const [searchParams, setSearchParams] = useSearchParams();

  const update = useCallback(
    (changes: Partial<BoardState>) =>
      setSearchParams((current) => toSearchParams({ ...parseBoardState(current), ...changes })),
    [setSearchParams],
  );

  return {
    ...parseBoardState(searchParams),
    setTab: useCallback((tab: BoardTab) => update({ tab }), [update]),
    setScope: useCallback((scope: ShiftScope) => update({ scope, page: 1 }), [update]),
    setMemberId: useCallback((memberId?: string) => update({ memberId, page: 1 }), [update]),
    setPage: useCallback((page: number) => update({ page }), [update]),
  };
}
