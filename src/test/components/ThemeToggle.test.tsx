import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { ThemeToggleButton } from "@/components/ThemeToggle";

describe("ThemeToggleButton", () => {
  it("renders sun icon in dark mode", () => {
    const onToggle = vi.fn();
    render(<ThemeToggleButton theme="dark" onToggle={onToggle} />);
    const btn = screen.getByTitle("Mode clair");
    expect(btn).toBeInTheDocument();
    expect(btn.textContent).toContain("☀️");
  });

  it("renders moon icon in light mode", () => {
    const onToggle = vi.fn();
    render(<ThemeToggleButton theme="light" onToggle={onToggle} />);
    const btn = screen.getByTitle("Mode sombre");
    expect(btn.textContent).toContain("🌙");
  });

  it("calls onToggle when clicked", () => {
    const onToggle = vi.fn();
    render(<ThemeToggleButton theme="dark" onToggle={onToggle} />);
    fireEvent.click(screen.getByTitle("Mode clair"));
    expect(onToggle).toHaveBeenCalledOnce();
  });
});
