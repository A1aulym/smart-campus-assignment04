import { Clock, Ban, CalendarX2 } from "lucide-react";
import { minutesToClock } from "@/lib/format";
import type { RoomState } from "@/lib/availability";

interface RoomContextCardProps {
  room: RoomState;
  onBlockedToggle: () => void;
}

export default function RoomContextCard({ room, onBlockedToggle }: RoomContextCardProps) {
  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
      {/* Current time */}
      <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4">
        <div className="flex items-center gap-2 text-amber-700">
          <Clock size={18} />
          <span className="text-xs font-semibold tracking-wide uppercase">Current Time</span>
        </div>
        <p className="mt-2 text-2xl font-bold text-amber-900">{room.currentTime} min</p>
        <p className="text-sm text-amber-700/80">{minutesToClock(room.currentTime)}</p>
      </div>

      {/* Blocked status */}
      <div
        className={`rounded-2xl border p-4 ${
          room.blocked ? "border-rose-200 bg-rose-50" : "border-emerald-200 bg-emerald-50"
        }`}
      >
        <div
          className={`flex items-center gap-2 ${
            room.blocked ? "text-rose-700" : "text-emerald-700"
          }`}
        >
          {room.blocked ? <Ban size={18} /> : <CalendarX2 size={18} />}
          <span className="text-xs font-semibold tracking-wide uppercase">Room Status</span>
        </div>
        <p
          className={`mt-2 text-2xl font-bold ${
            room.blocked ? "text-rose-900" : "text-emerald-900"
          }`}
        >
          {room.blocked ? "Blocked" : "Open"}
        </p>
        <p className={`text-sm ${room.blocked ? "text-rose-700/80" : "text-emerald-700/80"}`}>
          {room.blocked ? "No bookings accepted" : "Accepting bookings"}
        </p>
        <button
          type="button"
          onClick={onBlockedToggle}
          aria-pressed={room.blocked}
          aria-label={room.blocked ? "Set room status to Open" : "Set room status to Blocked"}
          className={`mt-3 inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-medium transition ${
            room.blocked
              ? "bg-rose-600 text-white hover:bg-rose-700 active:scale-[0.98]"
              : "bg-emerald-600 text-white hover:bg-emerald-700 active:scale-[0.98]"
          }`}
        >
          <span
            className={`relative inline-block h-3.5 w-7 rounded-full transition-colors ${
              room.blocked ? "bg-rose-200/40" : "bg-emerald-200/40"
            }`}
          >
            <span
              className={`absolute top-0.5 h-2.5 w-2.5 rounded-full bg-white shadow transition-transform ${
                room.blocked ? "translate-x-4" : "translate-x-0.5"
              }`}
            />
          </span>
          {room.blocked ? "Blocked" : "Open"}
        </button>
      </div>

      {/* Existing bookings summary */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4">
        <div className="flex items-center gap-2 text-slate-600">
          <CalendarX2 size={18} />
          <span className="text-xs font-semibold tracking-wide uppercase">Bookings</span>
        </div>
        <p className="mt-2 text-2xl font-bold text-slate-800">{room.bookings.length}</p>
        <p className="text-sm text-slate-500">
          {room.bookings.map((b) => `${b.start}–${b.end}`).join(", ") || "None"}
        </p>
      </div>
    </div>
  );
}
