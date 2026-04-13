import { useState, useCallback, useMemo } from "react";

const DEFAULT_PAGE_SIZE = 50;

export interface PaginationState {
  page: number;
  pageSize: number;
  from: number;
  to: number;
}

export function usePagination(pageSize = DEFAULT_PAGE_SIZE) {
  const [page, setPage] = useState(0);

  const state = useMemo((): PaginationState => ({
    page,
    pageSize,
    from: page * pageSize,
    to: (page + 1) * pageSize - 1,
  }), [page, pageSize]);

  const nextPage = useCallback(() => setPage((p) => p + 1), []);
  const prevPage = useCallback(() => setPage((p) => Math.max(0, p - 1)), []);
  const resetPage = useCallback(() => setPage(0), []);

  return { ...state, nextPage, prevPage, resetPage, setPage };
}
