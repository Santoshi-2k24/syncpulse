"use client";
import React from "react";
import { TimestampBadge } from "./TimestampBadge";
import { Calendar, User, CheckCircle2 } from "lucide-react";

export interface ActionItem {
  id?: string;
  task: string;
  assignee: string;
  due_date: string | null;
  timestamp_seconds: number;
}

export function ActionItemsTable({ items }: { items: ActionItem[] }) {
  if (!items || items.length === 0) {
    return (
      <div className="rounded-xl border border-gray-200 bg-white p-6 text-center text-gray-500 shadow-sm">
        No action items extracted yet.
      </div>
    );
  }

  const handleAddToCalendar = (task: string, dueDate: string) => {
    const start = new Date(dueDate).toISOString().replace(/-|:|\.\d+/g, "");
    const end = new Date(new Date(dueDate).getTime() + 60 * 60 * 1000)
      .toISOString()
      .replace(/-|:|\.\d+/g, "");

    const url = `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(
      task
    )}&dates=${start}/${end}&details=${encodeURIComponent(
      "Auto-extracted commitment from SyncPulse Sprint Sync"
    )}`;
    window.open(url, "_blank");
  };

  return (
    <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
      <div className="border-b border-gray-200 bg-gray-50/50 px-6 py-4 flex items-center justify-between">
        <h3 className="text-base font-semibold text-gray-900 flex items-center gap-2">
          <CheckCircle2 className="w-5 h-5 text-indigo-600" />
          Extracted Commitments & Deadlines ({items.length})
        </h3>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm text-gray-600">
          <thead className="bg-gray-50 text-xs font-semibold uppercase text-gray-500">
            <tr>
              <th className="px-6 py-3">Task</th>
              <th className="px-6 py-3">Assignee</th>
              <th className="px-6 py-3">Due Date</th>
              <th className="px-6 py-3">Proof / Seek</th>
              <th className="px-6 py-3">Sync</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {items.map((item, idx) => (
              <tr key={idx} className="hover:bg-gray-50/80 transition-colors">
                <td className="px-6 py-4 font-medium text-gray-900">{item.task}</td>
                <td className="px-6 py-4">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700">
                    <User className="w-3 h-3 text-slate-500" />
                    {item.assignee || "Unassigned"}
                  </span>
                </td>
                <td className="px-6 py-4">
                  {item.due_date ? (
                    <span className="inline-flex items-center gap-1 text-xs font-medium text-amber-700 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded">
                      {new Date(item.due_date).toLocaleDateString("en-US", {
                        month: "short",
                        day: "numeric",
                      })}
                    </span>
                  ) : (
                    <span className="text-xs text-gray-400">No deadline</span>
                  )}
                </td>
                <td className="px-6 py-4">
                  <TimestampBadge seconds={item.timestamp_seconds} />
                </td>
                <td className="px-6 py-4">
                  {item.due_date && (
                    <button
                      onClick={() => handleAddToCalendar(item.task, item.due_date!)}
                      className="inline-flex items-center gap-1 text-xs font-medium text-indigo-600 hover:text-indigo-800 transition"
                    >
                      <Calendar className="w-3.5 h-3.5" />
                      Add to Cal
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}