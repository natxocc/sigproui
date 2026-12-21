import { describe, expect, test } from "bun:test";
import { relativeTime } from "../src/core/time.ts";

describe("relativeTime", () => {
  const now = new Date("2026-01-01T12:00:00Z");

  test("formats past minutes", () => {
    expect(relativeTime(new Date("2026-01-01T11:55:00Z"), now)).toBe("5 minutes ago");
  });

  test("formats past hours", () => {
    expect(relativeTime(new Date("2026-01-01T10:00:00Z"), now)).toBe("2 hours ago");
  });

  test("formats future time", () => {
    expect(relativeTime(new Date("2026-01-01T12:05:00Z"), now)).toBe("in 5 minutes");
  });

  test("returns empty string for invalid dates", () => {
    expect(relativeTime("not-a-date", now)).toBe("");
  });
});
