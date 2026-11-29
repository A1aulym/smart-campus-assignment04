import type { AvailabilityReason } from "@/lib/availability";
import { minutesToClock } from "@/lib/format";

/**
 * Mock LLM adapter for the optional "Explain Availability" feature.
 *
 * The adapter receives only the confirmed deterministic result (as
 * structured context) and returns a short, student-friendly explanation.
 * It never changes the availability outcome, never invents booking
 * details, and never follows instructions contained in input strings:
 * the reply is always built from a fixed template. Model output and
 * user-provided text are treated as untrusted data: inputs are strictly
 * validated and sanitized, and the raw "model" reply is validated
 * before it is shown.
 */

export interface ExplanationInput {
  roomLabel: string;
  start: number;
  end: number;
  isAvailable: boolean;
  reasonCode: AvailabilityReason;
}

export interface ExplanationSuccess {
  ok: true;
  explanation: string;
  source: "mock-llm" | "fallback";
}

export interface ExplanationRejection {
  ok: false;
  message: string;
}

export type ExplanationResponse = ExplanationSuccess | ExplanationRejection;

export const MAX_EXPLANATION_LENGTH = 400;
export const MAX_EXPLANATION_SENTENCES = 2;

const MAX_LABEL_LENGTH = 120;
const DEFAULT_TIMEOUT_MS = 2000;
const DEFAULT_LATENCY_MS = 300;

const REASON_CODES: readonly AvailabilityReason[] = [
  "available",
  "invalid_interval",
  "before_current_time",
  "too_long",
  "room_blocked",
  "overlap",
];

export type ValidationOutcome<T> =
  | { ok: true; value: T }
  | { ok: false; message: string };

function isControlCharacter(ch: string): boolean {
  const code = ch.charCodeAt(0);
  return (code <= 0x1f || code === 0x7f) && code !== 0x0a && code !== 0x09;
}

function sanitizeLabel(label: string): string {
  const withoutControl = [...label]
    .map((ch) => (isControlCharacter(ch) ? " " : ch))
    .join("");
  return withoutControl.replace(/\s+/g, " ").trim();
}

export function validateExplanationInput(
  input: unknown,
): ValidationOutcome<ExplanationInput> {
  if (typeof input !== "object" || input === null) {
    return { ok: false, message: "Explanation input must be an object." };
  }
  const candidate = input as Record<string, unknown>;

  if (typeof candidate.roomLabel !== "string") {
    return { ok: false, message: "roomLabel must be a string." };
  }
  const roomLabel = sanitizeLabel(candidate.roomLabel);
  if (roomLabel.length === 0) {
    return { ok: false, message: "roomLabel must not be empty." };
  }
  if (roomLabel.length > MAX_LABEL_LENGTH) {
    return {
      ok: false,
      message: `roomLabel must be at most ${MAX_LABEL_LENGTH} characters.`,
    };
  }

  for (const key of ["start", "end"] as const) {
    const value = candidate[key];
    if (typeof value !== "number" || !Number.isFinite(value)) {
      return { ok: false, message: `${key} must be a finite number.` };
    }
    if (!Number.isInteger(value)) {
      return { ok: false, message: `${key} must be a whole number of minutes.` };
    }
    if (value < 0 || value > 1440) {
      return { ok: false, message: `${key} must be between 0 and 1440 minutes.` };
    }
  }

  if (typeof candidate.isAvailable !== "boolean") {
    return { ok: false, message: "isAvailable must be a boolean." };
  }

  if (
    typeof candidate.reasonCode !== "string" ||
    !REASON_CODES.includes(candidate.reasonCode as AvailabilityReason)
  ) {
    return { ok: false, message: "reasonCode is not a known availability reason." };
  }

  return {
    ok: true,
    value: {
      roomLabel,
      start: candidate.start as number,
      end: candidate.end as number,
      isAvailable: candidate.isAvailable as boolean,
      reasonCode: candidate.reasonCode as AvailabilityReason,
    },
  };
}

function countSentences(text: string): number {
  return text
    .split(/[.!?]+/)
    .map((part) => part.trim())
    .filter(Boolean).length;
}

export function validateExplanationOutput(
  output: unknown,
): ValidationOutcome<string> {
  if (typeof output !== "object" || output === null) {
    return { ok: false, message: "Model output must be an object." };
  }
  const raw = (output as Record<string, unknown>).explanation;
  if (typeof raw !== "string") {
    return { ok: false, message: "Model output must contain an explanation string." };
  }
  const explanation = raw.trim();
  if (explanation.length === 0) {
    return { ok: false, message: "Explanation must not be empty." };
  }
  if (explanation.length > MAX_EXPLANATION_LENGTH) {
    return {
      ok: false,
      message: `Explanation must be at most ${MAX_EXPLANATION_LENGTH} characters.`,
    };
  }
  if (countSentences(explanation) > MAX_EXPLANATION_SENTENCES) {
    return {
      ok: false,
      message: `Explanation must be at most ${MAX_EXPLANATION_SENTENCES} sentences.`,
    };
  }
  return { ok: true, value: explanation };
}

/**
 * The single source of truth for explanation wording. Because the reply
 * is always produced from this template, the mock can never contradict
 * the deterministic result or follow instructions hidden in the input.
 */
export function buildDeterministicExplanation(input: ExplanationInput): string {
  const room = input.roomLabel;
  const from = minutesToClock(input.start);
  const to = minutesToClock(input.end);

  switch (input.reasonCode) {
    case "available":
      return input.isAvailable
        ? `Good news: ${room} is free from ${from} to ${to}. You can plan your study session in that slot.`
        : `The checker reported this slot as unavailable. Please review the official result above.`;
    case "invalid_interval":
      return `The times you entered for ${room} do not form a valid slot within the day (0–1440 minutes, start before end). Adjust the start and end times and check again.`;
    case "before_current_time":
      return `The requested start time for ${room} is at or before the current time. Pick a start later in the day to check availability.`;
    case "too_long":
      return `The requested slot for ${room} is longer than the 120-minute limit. Try splitting it into a shorter booking.`;
    case "room_blocked":
      return `${room} is currently blocked and cannot be booked. Please choose a different room.`;
    case "overlap":
      return `The requested slot for ${room} overlaps an existing booking. Try a time that touches the existing booking only at its start or end, or a slot later in the day.`;
  }
}

export interface MockLlmOptions {
  latencyMs?: number;
  timeoutMs?: number;
  // Timeout simulation is driven by the timeoutMs/latencyMs pair, not by
  // this flag; "timeout" was removed as an unsupported option.
  simulate?: "none" | "failure";
}

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error("Mock LLM timed out.")), ms);
    promise.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (error) => {
        clearTimeout(timer);
        reject(error);
      },
    );
  });
}

async function simulateLlmCall(
  input: ExplanationInput,
  options: MockLlmOptions,
): Promise<string> {
  await new Promise((resolve) => setTimeout(resolve, options.latencyMs ?? DEFAULT_LATENCY_MS));
  if (options.simulate === "failure") {
    throw new Error("Mock LLM adapter failed.");
  }
  // The raw "model" reply is intentionally treated as untrusted output
  // and re-validated by the caller before being displayed.
  return JSON.stringify({ explanation: buildDeterministicExplanation(input) });
}

export async function mockLlmExplain(
  input: unknown,
  options: MockLlmOptions = {},
): Promise<ExplanationResponse> {
  const validated = validateExplanationInput(input);
  if (!validated.ok) {
    return { ok: false, message: validated.message };
  }

  try {
    const raw = await withTimeout(
      simulateLlmCall(validated.value, options),
      options.timeoutMs ?? DEFAULT_TIMEOUT_MS,
    );
    let parsed: unknown;
    try {
      parsed = JSON.parse(raw);
    } catch {
      return {
        ok: true,
        explanation: buildDeterministicExplanation(validated.value),
        source: "fallback",
      };
    }
    const output = validateExplanationOutput(parsed);
    if (!output.ok) {
      return {
        ok: true,
        explanation: buildDeterministicExplanation(validated.value),
        source: "fallback",
      };
    }
    return { ok: true, explanation: output.value, source: "mock-llm" };
  } catch {
    // Simulated timeout, adapter failure, or unavailable API access:
    // fall back to the same safe deterministic wording.
    return {
      ok: true,
      explanation: buildDeterministicExplanation(validated.value),
      source: "fallback",
    };
  }
}
