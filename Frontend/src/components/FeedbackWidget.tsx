"use client";
import { useState } from "react";
import { useAuth } from "@/lib/auth";
import { feedbackApi } from "@/lib/api";

const CATEGORIES = [
  { value: "general", label: "General", emoji: "💬" },
  { value: "ai", label: "AI Features", emoji: "🤖" },
  { value: "ux", label: "User Experience", emoji: "🎨" },
  { value: "bug", label: "Bug Report", emoji: "🐛" },
  { value: "feature", label: "Feature Request", emoji: "💡" },
];

export default function FeedbackWidget() {
  const { token } = useAuth();
  const [open, setOpen] = useState(false);
  const [rating, setRating] = useState(5);
  const [category, setCategory] = useState("general");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = async () => {
    if (!token || !message.trim()) return;
    setSubmitting(true);
    try {
      await feedbackApi.submit(token, { rating, category, message: message.trim() });
      setSubmitted(true);
      setTimeout(() => {
        setOpen(false);
        setSubmitted(false);
        setMessage("");
        setRating(5);
        setCategory("general");
      }, 2000);
    } catch {
      alert("Failed to submit feedback");
    } finally {
      setSubmitting(false);
    }
  };

  if (!token) return null;

  return (
    <>
      {/* Floating Button */}
      <button
        onClick={() => setOpen(true)}
        className="fixed bottom-6 right-6 z-40 w-14 h-14 bg-[#f72585] text-white text-2xl border-3 border-black shadow-[4px_4px_0_#1a1a1a] hover:shadow-[6px_6px_0_#1a1a1a] hover:-translate-x-px hover:-translate-y-px transition-all flex items-center justify-center"
        title="Send Feedback"
        aria-label="Send Feedback"
      >
        💬
      </button>

      {/* Modal */}
      {open && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" onClick={() => setOpen(false)}>
          <div className="bg-[#f0e6d3] border-3 border-black shadow-[8px_8px_0_#1a1a1a] w-full max-w-md p-6" onClick={e => e.stopPropagation()}>
            {submitted ? (
              <div className="text-center py-8">
                <div className="text-5xl mb-3">🎉</div>
                <h2 className="text-xl font-black text-black uppercase">Thank You!</h2>
                <p className="text-gray-600 font-medium mt-2">Your feedback helps us improve.</p>
              </div>
            ) : (
              <>
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-lg font-black text-black uppercase">Send Feedback</h2>
                  <button onClick={() => setOpen(false)} className="w-8 h-8 bg-[#f72585] text-white border-2 border-black font-black text-sm">✕</button>
                </div>

                {/* Rating */}
                <div className="mb-4">
                  <label className="text-xs font-bold text-gray-600 uppercase tracking-wide mb-2 block">Rating</label>
                  <div className="flex gap-2">
                    {[1, 2, 3, 4, 5].map(n => (
                      <button
                        key={n}
                        onClick={() => setRating(n)}
                        className={`w-10 h-10 text-lg font-black border-2 border-black transition-all ${
                          n <= rating ? "bg-[#ffbe0b] shadow-[2px_2px_0_#1a1a1a]" : "bg-white"
                        }`}
                      >
                        ★
                      </button>
                    ))}
                  </div>
                </div>

                {/* Category */}
                <div className="mb-4">
                  <label className="text-xs font-bold text-gray-600 uppercase tracking-wide mb-2 block">Category</label>
                  <div className="flex flex-wrap gap-2">
                    {CATEGORIES.map(c => (
                      <button
                        key={c.value}
                        onClick={() => setCategory(c.value)}
                        className={`px-3 py-1.5 text-xs font-bold border-2 transition-all ${
                          category === c.value
                            ? "bg-[#4361ee] text-white border-black shadow-[2px_2px_0_#1a1a1a]"
                            : "bg-white text-gray-700 border-gray-300 hover:border-black"
                        }`}
                      >
                        {c.emoji} {c.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Message */}
                <div className="mb-4">
                  <label className="text-xs font-bold text-gray-600 uppercase tracking-wide mb-2 block">Message</label>
                  <textarea
                    value={message}
                    onChange={e => setMessage(e.target.value)}
                    placeholder="Tell us what you think..."
                    rows={4}
                    maxLength={2000}
                    className="w-full px-3 py-2 border-3 border-black shadow-[3px_3px_0_#1a1a1a] bg-white focus:shadow-[4px_4px_0_#4361ee] focus:border-[#4361ee] outline-none text-sm font-medium resize-none"
                  />
                  <div className="text-right text-xs text-gray-400 mt-1 font-medium">{message.length}/2000</div>
                </div>

                {/* Submit */}
                <button
                  onClick={handleSubmit}
                  disabled={submitting || !message.trim()}
                  className="w-full py-2.5 text-sm font-bold text-white bg-[#06d6a0] border-2 border-black shadow-[4px_4px_0_#1a1a1a] hover:shadow-[5px_5px_0_#1a1a1a] hover:-translate-x-px hover:-translate-y-px transition-all disabled:opacity-50"
                >
                  {submitting ? "Sending..." : "Submit Feedback"}
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </>
  );
}
