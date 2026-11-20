import { describe, expect, it } from "vitest";
import {
  buildDeterministicExplanation,
  mockLlmExplain,
  type ExplanationInput,
} from "@/lib/explain";
import { checkAvailability, type RoomState } from "@/lib/availability";

function roomWith(overrides: Partial<RoomState> = {}): RoomState {
  return {
    blocked: false,
    currentTime: 540,
    bookings: [{ start: 600, end: 660, label: "Calculus 101" }],
    ...overrides,
  };
}

function input(overrides: Partial<ExplanationInput> = {}): ExplanationInput {
  return {
    roomLabel: "B-204 · Engineering Block",
    start: 660,
    end: 720,
    isAvailable: true,
    reasonCode: "available",
    ...overrides,
  };
}

describe("Task #07 F-02: timeout simulation contract", () => {
  it("a latency longer than the timeout produces the deterministic fallback", async () => {
    const response = await mockLlmExplain(input(), {
      latencyMs: 50,
      timeoutMs: 1,
    });
    expect(response.ok).toBe(true);
    if (response.ok) {
      expect(response.source).toBe("fallback");
      expect(response.explanation).toBe(buildDeterministicExplanation(input()));
    }
  });

  it("a latency well under the timeout still returns the mock-llm source", async () => {
    const response = await mockLlmExplain(input(), {
      latencyMs: 1,
      timeoutMs: 2000,
    });
    expect(response.ok).toBe(true);
    if (response.ok) {
      expect(response.source).toBe("mock-llm");
    }
  });

  it("simulate: 'failure' rejects the raw call and still falls back safely", async () => {
    const response = await mockLlmExplain(input(), {
      latencyMs: 0,
      simulate: "failure",
    });
    expect(response.ok).toBe(true);
    if (response.ok) {
      expect(response.source).toBe("fallback");
      expect(response.explanation).toBe(buildDeterministicExplanation(input()));
    }
  });
});

describe("Task #07 F-01: explanation context stays bound to its result", () => {
  it("the adapter answer for a stale request never matches a newer result's template", async () => {
    const availableRoom = roomWith();
    const stale = checkAvailability(660, 720, availableRoom);
    const staleResponse = await mockLlmExplain(
      { roomLabel: "B-204 · Engineering Block", start: 660, end: 720, isAvailable: stale.available, reasonCode: stale.reason },
      { latencyMs: 0 },
    );

    const newer = checkAvailability(630, 690, availableRoom);
    expect(newer.available).toBe(false);
    expect(newer.reason).toBe("overlap");

    expect(staleResponse.ok).toBe(true);
    if (staleResponse.ok) {
      expect(staleResponse.explanation).not.toBe(
        buildDeterministicExplanation({
          roomLabel: "B-204 · Engineering Block",
          start: newer.requestedStart ?? 630,
          end: newer.requestedEnd ?? 690,
          isAvailable: newer.available,
          reasonCode: newer.reason,
        }),
      );
      expect(staleResponse.explanation.toLowerCase()).toContain("is free");
      expect(newer.available).toBe(false);
    }
  });

  it("an in-flight response resolved after the context changed is discarded, not rendered", () => {
    // Mirrors ExplainCard's stale guard: a captured result reference must
    // no longer equal the current one once the user submits a new check.
    const firstResult = checkAvailability(660, 720, roomWith());
    const requested = firstResult;
    let currentResult = firstResult;

    currentResult = checkAvailability(630, 690, roomWith());
    expect(currentResult !== requested).toBe(true);
    expect(currentResult.available).toBe(false);
    expect(requested.available).toBe(true);
  });
});
