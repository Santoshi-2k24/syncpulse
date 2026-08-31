"use client";

import React, { useState } from "react";
import { AudioProvider, useAudio } from "@/components/AudioContext";
import { ActionItemsTable, ActionItem } from "@/components/ActionItemsTable";
import { MeetingChat } from "@/components/MeetingChat";
import { UploadCloud, Play, Loader2, Radio, CheckCircle2, ListFilter } from "lucide-react";

function DashboardContent() {
  const { audioRef } = useAudio();
  const [file, setFile] = useState<File | null>(null);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [meetingTitle, setMeetingTitle] = useState("Sprint Planning & Sync");
  const [loading, setLoading] = useState(false);
  const [activeMeetingId, setActiveMeetingId] = useState<string | null>(null);
  const [actionItems, setActionItems] = useState<ActionItem[]>([]);
  const [assigneeFilter, setAssigneeFilter] = useState("all");

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const selected = e.target.files[0];
      setFile(selected);
      setAudioUrl(URL.createObjectURL(selected));
    }
  };

  const handleProcessMeeting = async () => {
    if (!file) return;
    setLoading(true);

    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("title", meetingTitle);

      const res = await fetch("/api/process-meeting", {
        method: "POST",
        body: formData,
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to process");

      setActiveMeetingId(data.meetingId);

      // Fetch newly extracted action items directly from Supabase
      const aiRes = await fetch(`/api/chat`); // or fallback directly to local list
      // For immediate view, load the extracted actions from db
      const { supabase } = await import("@/lib/supabase");
      const { data: dbItems } = await supabase
        .from("action_items")
        .select("*")
        .eq("meeting_id", data.meetingId);

      if (dbItems) {
        setActionItems(dbItems);
      }
    } catch (err: any) {
      alert("Error: " + err.message);
    } finally {
      setLoading(false);
    }
  };

  const assignees = Array.from(new Set(actionItems.map((item) => item.assignee || "Unassigned")));
  const filteredItems =
    assigneeFilter === "all"
      ? actionItems
      : actionItems.filter((i) => (i.assignee || "Unassigned") === assigneeFilter);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* Top Navbar */}
      <header className="border-b border-slate-200 bg-white sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Radio className="w-6 h-6 text-indigo-600 animate-pulse" />
            <h1 className="text-xl font-bold tracking-tight text-slate-900">
              SyncPulse <span className="text-xs font-normal text-slate-500 ml-1">v1.0</span>
            </h1>
          </div>
          <span className="text-xs font-medium bg-indigo-50 text-indigo-700 px-3 py-1 rounded-full border border-indigo-100">
            pgvector + Llama 3.3 Engine
          </span>
        </div>
      </header>

      <main className="max-w-7xl mx-auto p-6 space-y-6">
        {/* Step 1: Meeting Audio Upload Bar */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-center">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">
                Meeting Title
              </label>
              <input
                type="text"
                value={meetingTitle}
                onChange={(e) => setMeetingTitle(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-600 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">
                Audio File (.mp3, .m4a, .wav)
              </label>
              <input
                type="file"
                accept="audio/*"
                onChange={handleFileChange}
                className="w-full text-sm text-slate-500 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-indigo-50 file:text-indigo-700 hover:file:bg-indigo-100 cursor-pointer"
              />
            </div>

            <div className="flex items-end">
              <button
                onClick={handleProcessMeeting}
                disabled={!file || loading}
                className="w-full h-10 inline-flex items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50 transition cursor-pointer"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Transcribing & Syncing...
                  </>
                ) : (
                  <>
                    <UploadCloud className="w-4 h-4" />
                    Ingest & Extract Commitments
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Embedded Global HTML5 Audio Player */}
          {audioUrl && (
            <div className="mt-6 pt-4 border-t border-slate-100 flex flex-col md:flex-row items-center gap-4">
              <span className="text-xs font-semibold text-slate-500 flex items-center gap-1">
                <Play className="w-3.5 h-3.5 text-indigo-600" /> Meeting Playback:
              </span>
              <audio
                ref={audioRef}
                src={audioUrl}
                controls
                className="w-full h-10 rounded-lg outline-none"
              />
            </div>
          )}
        </div>

        {/* Dashboard Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left Column: Action Items & Commitment Ledger */}
          <div className="lg:col-span-7 space-y-4">
            {actionItems.length > 0 && (
              <div className="flex items-center justify-between bg-white px-4 py-2 rounded-xl border border-slate-200 text-xs">
                <span className="font-semibold text-slate-600 flex items-center gap-1">
                  <ListFilter className="w-3.5 h-3.5" /> Filter Assignee:
                </span>
                <select
                  value={assigneeFilter}
                  onChange={(e) => setAssigneeFilter(e.target.value)}
                  className="rounded-md border border-slate-300 px-2 py-1 text-xs focus:outline-none focus:border-indigo-600"
                >
                  <option value="all">All Members ({actionItems.length})</option>
                  {assignees.map((name) => (
                    <option key={name} value={name}>
                      {name}
                    </option>
                  ))}
                </select>
              </div>
            )}
            <ActionItemsTable items={filteredItems} />
          </div>

          {/* Right Column: Grounded Vector RAG Assistant */}
          <div className="lg:col-span-5">
            {activeMeetingId ? (
              <MeetingChat meetingId={activeMeetingId} />
            ) : (
              <div className="h-[580px] rounded-xl border border-slate-200 border-dashed bg-white p-8 flex flex-col items-center justify-center text-center text-slate-400 space-y-3">
                <Radio className="w-10 h-10 text-slate-300 animate-pulse" />
                <div>
                  <p className="font-medium text-slate-600">No Meeting Processed Yet</p>
                  <p className="text-xs text-slate-400 max-w-xs mt-1">
                    Upload and ingest an audio recording above to initialize semantic vector search.
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}

export default function Home() {
  return (
    <AudioProvider>
      <DashboardContent />
    </AudioProvider>
  );
}