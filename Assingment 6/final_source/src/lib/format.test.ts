import { describe, it, expect } from "vitest";
import { isValidMinuteInput, minutesToClock } from "@/lib/format";

describe("isValidMinuteInput", () => {
  it("accepts plain decimal integers within the day", () => {
    expect(isValidMinuteInput("0")).toBe(true);
    expect(isValidMinuteInput("540")).toBe(true);
    expect(isValidMinuteInput("1440")).toBe(true);
  });

  it("accepts surrounding whitespace around a valid number", () => {
    expect(isValidMinuteInput(" 660 ")).toBe(true);
  });

  it("rejects blank and whitespace-only input", () => {
    expect(isValidMinuteInput("")).toBe(false);
    expect(isValidMinuteInput("   ")).toBe(false);
  });

  it("rejects fractional minutes", () => {
    expect(isValidMinuteInput("12.5")).toBe(false);
  });

  it("rejects negative values and non-numeric text", () => {
    expect(isValidMinuteInput("-10")).toBe(false);
    expect(isValidMinuteInput("abc")).toBe(false);
    expect(isValidMinuteInput("1e2")).toBe(false);
    expect(isValidMinuteInput("0x10")).toBe(false);
  });

  it("rejects out-of-range values (below 0 handled by sign, above 1440 by range)", () => {
    expect(isValidMinuteInput("1441")).toBe(false);
    expect(isValidMinuteInput("9999")).toBe(false);
  });
});

describe("minutesToClock", () => {
  it("formats known values as HH:MM", () => {
    expect(minutesToClock(540)).toBe("09:00");
    expect(minutesToClock(0)).toBe("00:00");
    expect(minutesToClock(1440)).toBe("24:00");
  });
});
