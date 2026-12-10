"use client";
import { useState, useEffect } from "react";
import { useAuth } from "@/lib/auth";
import { interviewApi, studentApi } from "@/lib/api";

export default function StudentInterviewsPage() {
  const { token } = useAuth();
  const [slots, setSlots] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [booking, setBooking] = useState<number | null>(null);
  const [cancelling, setCancelling] = useState<number | null>(null);
  const [filter, setFilter] = useState("all");

  const loadSlots = async () => {
    if (!token) return;
    try {
      const s = await studentApi.interviewSlots(token);
      setSlots(Array.isArray(s) ? s : []);
    } catch { /* ignore */ }
    setLoading(false);
  };

  useEffect(() => { loadSlots(); }, [token]);

  const handleBook = async (slotId: number) => {
    if (!token) return;
    setBooking(slotId);
    try {
      await interviewApi.book(token, slotId);
      await loadSlots();
    } catch (err: any) {
      alert(err.message || "Failed to book");
    } finally {
      setBooking(null);
    }
  };

  const handleCancel = async (bookingId: number) => {
    if (!token) return;
    setCancelling(bookingId);
    try {
      await interviewApi.cancelBooking(token, bookingId);
      await loadSlots();
    } catch (err: any) {
      alert(err.message || "Failed to cancel");
    } finally {
      setCancelling(null);
    }
  };

  const today = new Date().toISOString().split("T")[0];
  const filtered = slots.filter(s => {
    if (filter === "available") return !s.is_full && !s.my_booking;
    if (filter === "booked") return !!s.my_booking;
    if (filter === "upcoming") return s.slot_date >= today;
    return true;
  });

  if (loading) return <div className="flex items-center justify-center h-64"><div className="animate-spin w-8 h-8 border-4 border-black border-t-[#4361ee]" /></div>;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-black text-black">Interview Scheduler</h1>
        <p className="text-gray-600 mt-1">Book your interview slots</p>
      </div>

      <div className="flex gap-2">
        {["all", "available", "booked", "upcoming"].map(f => (
          <button key={f} onClick={() => setFilter(f)} className={`px-4 py-2 text-xs font-bold border transition-all capitalize ${filter === f ? "bg-[#4361ee] text-white border-black" : "bg-white text-gray-700 border-gray-200 hover:border-black"}`}>
            {f}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div className="text-center py-16 text-gray-500">
          <div className="text-4xl mb-3">📅</div>
          <p>No interview slots {filter !== "all" ? `matching "${filter}"` : "available"}</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((slot: any) => {
            const isPast = slot.slot_date < today;
            const myBooking = slot.my_booking;

            return (
              <div key={slot.id} className={`bg-white border p-5 shadow-[6px_6px_0_#1a1a1a] transition-all ${myBooking ? "border-[#4361ee]" : slot.is_full ? "border-gray-300" : "border-black hover:shadow-xl"}`}>
                <div className="flex items-center justify-between mb-3">
                  <div>
                    <span className="text-sm font-bold text-black">{slot.campaign_company}</span>
                    {slot.campaign_role && <span className="text-xs text-gray-500 ml-2">— {slot.campaign_role}</span>}
                  </div>
                  <span className={`px-2 py-0.5 text-xs font-bold ${myBooking ? "bg-[#4361ee] text-white border-2 border-black" : slot.is_full ? "bg-gray-400 text-white border-2 border-black" : "bg-[#06d6a0] text-black border-2 border-black"}`}>
                    {myBooking ? "Booked" : slot.is_full ? "Full" : "Available"}
                  </span>
                </div>

                <div className="space-y-1.5 text-sm text-gray-600 mb-4">
                  <div>📅 {slot.slot_date}</div>
                  <div>⏰ {slot.start_time} — {slot.end_time}</div>
                  {slot.venue && <div>📍 {slot.venue}</div>}
                  <div className="text-xs text-gray-400">👥 {slot.booked_count}/{slot.max_candidates} booked</div>
                </div>

                {myBooking ? (
                  <button onClick={() => handleCancel(myBooking.id)} disabled={cancelling === myBooking.id || isPast} className="w-full py-2 text-sm font-medium text-[#f72585] bg-[#f72585]/20 border border-[#f72585] hover:bg-[#f72585]/30 transition-all disabled:opacity-50">
                    {cancelling === myBooking.id ? "Cancelling..." : isPast ? "Completed" : "Cancel Booking"}
                  </button>
                ) : !slot.is_full ? (
                  <button onClick={() => handleBook(slot.id)} disabled={booking === slot.id || isPast} className="w-full py-2 text-sm font-bold text-white bg-[#4361ee] shadow-[4px_4px_0_#1a1a1a] transition-all disabled:opacity-50">
                    {booking === slot.id ? "Booking..." : isPast ? "Expired" : "Book Slot"}
                  </button>
                ) : (
                  <div className="text-center text-sm text-gray-400 py-2">All slots filled</div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
