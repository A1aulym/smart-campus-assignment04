import { describe, it, expect } from "vitest";
import { withBlockedState, checkAvailability, type RoomState } from "@/lib/availability";

function openRoom(): RoomState {
  return {
    blocked: false,
    currentTime: 540,
    bookings: [{ start: 600, end: 660, label: "Calculus 101" }],
  };
}

describe("withBlockedState", () => {
  it("returns a copy with blocked = true without mutating the original", () => {
    const room = openRoom();
    const updated = withBlockedState(room, true);
    expect(updated.blocked).toBe(true);
    expect(room.blocked).toBe(false);
    expect(updated).not.toBe(room);
    expect(updated.bookings).toBe(room.bookings);
  });

  it("checkAvailability rejects a blocked copy via the existing room_blocked rule", () => {
    const blocked = withBlockedState(openRoom(), true);
    const result = checkAvailability(670, 720, blocked);
    expect(result.available).toBe(false);
    expect(result.reason).toBe("room_blocked");
  });

  it("checkAvailability still accepts the room after toggling back to Open", () => {
    const reopened = withBlockedState(withBlockedState(openRoom(), true), false);
    const result = checkAvailability(670, 720, reopened);
    expect(result.available).toBe(true);
    expect(result.reason).toBe("available");
  });
});
