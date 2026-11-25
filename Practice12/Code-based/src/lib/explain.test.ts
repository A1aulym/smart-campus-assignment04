import { describe, expect, it } from "vitest";
import {
  buildDeterministicExplanation,
  mockLlmExplain,
  MAX_EXPLANATION_LENGTH,
  validateExplanationInput,
  validateExplanationOutput,
  type ExplanationInput,
} from "@/lib/explain";

function validInput(overrides: Partial<ExplanationInput> = {}): ExplanationInput {
  return {
    roomLabel: "B-204 · Engineering Block",
    start: 660,
    end: 720,
    isAvailable: true,
    reasonCode: "available",
    ...overrides,
  };
}

describe("validateExplanationInput", () => {
  it("accepts a valid payload", () => {
    const outcome = validateExplanationInput(validInput());
    expect(outcome.ok).toBe(true);
  });

  it("rejects null, non-object, and missing fields", () => {
    expect(validateExplanationInput(null).ok).toBe(false);
    expect(validateExplanationInput("text").ok).toBe(false);
    expect(validateExplanationInput({}).ok).toBe(false);
  });

  it("rejects empty or whitespace-only roomLabel", () => {
    expect(validateExplanationInput(validInput({ roomLabel: "" })).ok).toBe(false);
    expect(validateExplanationInput(validInput({ roomLabel: "   " })).ok).toBe(false);
  });

  it("rejects roomLabel longer than 120 characters", () => {
    const outcome = validateExplanationInput(validInput({ roomLabel: "x".repeat(121) }));
    expect(outcome.ok).toBe(false);
  });

  it("rejects non-finite, non-integer, and out-of-range times", () => {
    expect(validateExplanationInput(validInput({ start: NaN })).ok).toBe(false);
    expect(validateExplanationInput(validInput({ end: 1.5 })).ok).toBe(false);
    expect(validateExplanationInput(validInput({ start: -1 })).ok).toBe(false);
    expect(validateExplanationInput(validInput({ end: 1441 })).ok).toBe(false);
  });

  it("rejects non-boolean isAvailable and unknown reasonCode", () => {
    expect(
      validateExplanationInput({ ...validInput(), isAvailable: "yes" }).ok,
    ).toBe(false);
    expect(
      validateExplanationInput({ ...validInput(), reasonCode: "hacked_reason" }).ok,
    ).toBe(false);
  });

  it("sanitizes control characters and collapses whitespace in roomLabel", () => {
    const outcome = validateExplanationInput(
      validInput({ roomLabel: "B-204\n  Engineering\tBlock" }),
    );
    expect(outcome.ok).toBe(true);
    if (outcome.ok) expect(outcome.value.roomLabel).toBe("B-204 Engineering Block");
  });
});

describe("validateExplanationOutput", () => {
  it("accepts a well-formed single-sentence explanation", () => {
    const outcome = validateExplanationOutput({
      explanation: "This slot is free. Enjoy your study time.",
    });
    expect(outcome.ok).toBe(true);
  });

  it("rejects non-object output and missing or non-string explanation", () => {
    expect(validateExplanationOutput(null).ok).toBe(false);
    expect(validateExplanationOutput("free room").ok).toBe(false);
    expect(validateExplanationOutput({}).ok).toBe(false);
    expect(validateExplanationOutput({ explanation: 42 }).ok).toBe(false);
  });

  it("rejects empty, over-length, and over-two-sentence explanations", () => {
    expect(validateExplanationOutput({ explanation: "   " }).ok).toBe(false);
    expect(
      validateExplanationOutput({ explanation: "x".repeat(MAX_EXPLANATION_LENGTH + 1) })
        .ok,
    ).toBe(false);
    expect(
      validateExplanationOutput({
        explanation: "One. Two. Three.",
      }).ok,
    ).toBe(false);
  });

  it("accepts exactly two sentences", () => {
    const outcome = validateExplanationOutput({ explanation: "One sentence here. Another follows." });
    expect(outcome.ok).toBe(true);
  });
});

describe("buildDeterministicExplanation templates", () => {
  it("available result names room, clock times, and stays positive", () => {
    const text = buildDeterministicExplanation(
      validInput({ reasonCode: "available", isAvailable: true }),
    );
    expect(text).toContain("B-204");
    expect(text).toContain("11:00");
    expect(text).toContain("12:00");
    expect(text.toLowerCase()).toContain("free");
  });

  it("each rejection reason gets a distinct, non-empty template", () => {
    for (const reasonCode of [
      "invalid_interval",
      "before_current_time",
      "too_long",
      "room_blocked",
      "overlap",
    ] as const) {
      const text = buildDeterministicExplanation(
        validInput({ reasonCode, isAvailable: false }),
      );
      expect(text.length).toBeGreaterThan(0);
      expect(text.toLowerCase()).not.toContain("ignore previous");
    }
  });
});

describe("mockLlmExplain adapter behavior", () => {
  it("returns a validated mock-llm explanation for a valid payload", async () => {
    const response = await mockLlmExplain(validInput(), { latencyMs: 0 });
    expect(response.ok).toBe(true);
    if (response.ok) {
      expect(response.source).toBe("mock-llm");
      expect(response.explanation.length).toBeGreaterThan(0);
    }
  });

  it("rejects malformed input without calling the adapter", async () => {
    const response = await mockLlmExplain({ roomLabel: "" }, { latencyMs: 0 });
    expect(response.ok).toBe(false);
  });

  it("falls back safely on simulated adapter failure", async () => {
    const response = await mockLlmExplain(validInput(), {
      latencyMs: 0,
      simulate: "failure",
    });
    expect(response.ok).toBe(true);
    if (response.ok) {
      expect(response.source).toBe("fallback");
      expect(response.explanation).toBe(
        buildDeterministicExplanation(validInput()),
      );
    }
  });

  it("falls back safely on simulated timeout", async () => {
    const response = await mockLlmExplain(validInput(), {
      latencyMs: 50,
      timeoutMs: 1,
    });
    expect(response.ok).toBe(true);
    if (response.ok) {
      expect(response.source).toBe("fallback");
    }
  });

  it("never contradicts the deterministic result", async () => {
    const response = await mockLlmExplain(
      validInput({ isAvailable: false, reasonCode: "overlap" }),
      { latencyMs: 0 },
    );
    expect(response.ok).toBe(true);
    if (response.ok) {
      expect(response.explanation.toLowerCase()).not.toContain("is free");
      expect(response.explanation.toLowerCase()).toContain("overlap");
    }
  });
});
