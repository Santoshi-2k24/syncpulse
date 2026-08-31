"use client";
import React from "react";
import { useAudio } from "./AudioContext";
import { Play } from "lucide-react";

export function TimestampBadge({
  seconds,
  label,
}: {
  seconds: number;
  label?: string;
}) {
  const { seekTo } = useAudio();

  const formatTime = (totalSeconds: number) => {
    const mins = Math.floor(totalSeconds / 60)
      .toString()
      .padStart(2, "0");
    const secs = (totalSeconds % 60).toString().padStart(2, "0");
    return `${mins}:${secs}`;
  };

  const displayText = label || formatTime(seconds);

  return (
    <button
      onClick={() => seekTo(seconds)}
      className="inline-flex items-center gap-1 rounded-md bg-indigo-50 px-2 py-0.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-100 hover:text-indigo-900 transition-colors border border-indigo-200 shadow-sm cursor-pointer"
      title={`Jump to ${displayText}`}
    >
      <Play className="w-3 h-3 fill-indigo-600" />
      {displayText}
    </button>
  );
}