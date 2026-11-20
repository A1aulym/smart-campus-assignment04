import type { Room } from "@/lib/types";

export const CURRENT_TIME = 540;

export const ROOMS: Room[] = [
  {
    id: "b-204",
    name: "B-204 · Engineering Block",
    capacity: 30,
    equipment: ["projector", "whiteboard"],
    blocked: false,
    currentTime: CURRENT_TIME,
    bookings: [{ start: 600, end: 660, label: "Calculus 101" }],
  },
];

export const ALL_EQUIPMENT: string[] = (() => {
  const set = new Set<string>();
  for (const room of ROOMS) {
    for (const item of room.equipment) set.add(item);
  }
  return [...set].sort();
})();
