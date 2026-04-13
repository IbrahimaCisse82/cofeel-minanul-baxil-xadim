import { describe, it, expect } from "vitest";
import { renderHook, act } from "@testing-library/react";
import { usePagination } from "@/hooks/usePagination";

describe("usePagination", () => {
  it("starts at page 0 with correct range", () => {
    const { result } = renderHook(() => usePagination(50));
    expect(result.current.page).toBe(0);
    expect(result.current.from).toBe(0);
    expect(result.current.to).toBe(49);
  });

  it("nextPage increments", () => {
    const { result } = renderHook(() => usePagination(20));
    act(() => result.current.nextPage());
    expect(result.current.page).toBe(1);
    expect(result.current.from).toBe(20);
    expect(result.current.to).toBe(39);
  });

  it("prevPage does not go below 0", () => {
    const { result } = renderHook(() => usePagination(10));
    act(() => result.current.prevPage());
    expect(result.current.page).toBe(0);
  });

  it("resetPage resets to 0", () => {
    const { result } = renderHook(() => usePagination(10));
    act(() => result.current.nextPage());
    act(() => result.current.nextPage());
    expect(result.current.page).toBe(2);
    act(() => result.current.resetPage());
    expect(result.current.page).toBe(0);
  });
});
