"use client";

import { useState } from "react";
import { auth } from "@/lib/firebase";

export default function PushNotificationsPage() {
  const [title, setTitle] = useState("Royal Cricket Bedauli");
  const [message, setMessage] = useState("");
  const [link, setLink] = useState("/live-score");
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);

  async function sendNotification() {
    const user = auth.currentUser;
    if (!user) { setStatus("Please login as Admin."); return; }
    if (!title.trim() || !message.trim()) { setStatus("Title and message are required."); return; }

    setBusy(true);
    setStatus("");
    try {
      const token = await user.getIdToken();
      const response = await fetch("/api/push/send", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ title, body: message, link })
      });
      const raw = await response.text();
      let result: any = {};
      try {
        result = raw ? JSON.parse(raw) : {};
      } catch {
        throw new Error(`Server returned invalid response (${response.status}): ${raw.slice(0, 200) || "Empty response"}`);
      }
      if (!response.ok) throw new Error(result.error || `Send failed (${response.status})`);
      setStatus(result.sent > 0
        ? `Notification sent to ${result.sent} device(s).`
        : (result.message || "No subscribed devices found."));
      setMessage("");
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Notification failed.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="mx-auto max-w-2xl space-y-5 p-4 sm:p-6">
      <div>
        <h1 className="text-2xl font-black text-[#007a5e]">Push Notifications</h1>
        <p className="mt-1 text-sm text-gray-500">Send cricket alerts to subscribed devices.</p>
      </div>
      <section className="space-y-4 rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
        <label className="block text-sm font-bold">Notification Title
          <input value={title} onChange={e => setTitle(e.target.value)} maxLength={100}
            className="mt-1 w-full rounded-lg border p-3 font-normal" />
        </label>
        <label className="block text-sm font-bold">Message
          <textarea value={message} onChange={e => setMessage(e.target.value)} maxLength={300}
            rows={4} placeholder="Example: Royal Cricket Bedauli match starts now!"
            className="mt-1 w-full rounded-lg border p-3 font-normal" />
        </label>
        <label className="block text-sm font-bold">Open Link
          <select value={link} onChange={e => setLink(e.target.value)}
            className="mt-1 w-full rounded-lg border p-3 font-normal">
            <option value="/live-score">Live Score</option>
            <option value="/matches">Matches</option>
            <option value="/points-table">Points Table</option>
            <option value="/news">News</option>
            <option value="/">Home</option>
          </select>
        </label>
        <button onClick={sendNotification} disabled={busy}
          className="w-full rounded-lg bg-[#009270] px-5 py-3 font-bold text-white disabled:opacity-50">
          {busy ? "Sending..." : "Send Notification"}
        </button>
        {status && <p role="status" className="text-sm font-semibold text-[#007a5e]">{status}</p>}
      </section>
    </main>
  );
}
