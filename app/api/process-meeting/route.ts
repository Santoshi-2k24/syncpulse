import { NextRequest, NextResponse } from "next/server";
import { supabase } from "@/lib/supabase";
import { extractActionItemsAndDeadlines } from "@/lib/extractor";
import { generateEmbedding } from "@/lib/embeddings";
import Groq from "groq-sdk";

const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const file = formData.get("file") as File | null;
    const title = (formData.get("title") as string) || "Sprint Sync Meeting";

    if (!file) {
      return NextResponse.json({ error: "No audio file provided" }, { status: 400 });
    }

    // 1. Transcribe with technical vocabulary prompt
    const transcription = await groq.audio.transcriptions.create({
      file: file,
      model: "whisper-large-v3",
      response_format: "verbose_json",
      prompt: "Sprint standup: PostgreSQL, Supabase, JWT auth service, Next.js, API endpoints, sprint deadlines.",
      temperature: 0,
    });

    const segments = (transcription as any).segments || [];

    // 2. Insert Meeting record into Supabase
    const { data: meeting, error: meetingError } = await supabase
      .from("meetings")
      .insert({ title })
      .select()
      .single();

    if (meetingError || !meeting) {
      return NextResponse.json(
        { error: `Database error: ${meetingError?.message}` },
        { status: 500 }
      );
    }

    const meetingId = meeting.id;

    // 3. Chunk segments
    const rawChunks = segments.map((s: any) => ({
      content: s.text.trim(),
      start_second: Math.floor(s.start),
      end_second: Math.ceil(s.end),
    }));

    // 4. Generate embeddings and insert chunks
    const chunkInserts = await Promise.all(
      rawChunks.map(async (chunk: any) => {
        const embedding = await generateEmbedding(chunk.content);
        return {
          meeting_id: meetingId,
          content: chunk.content,
          start_second: chunk.start_second,
          end_second: chunk.end_second,
          embedding: embedding,
        };
      })
    );

    if (chunkInserts.length > 0) {
      await supabase.from("transcript_chunks").insert(chunkInserts);
    }

    // 5. Extract Action Items with individual segment timestamps
    const extractedItems = await extractActionItemsAndDeadlines(segments);

    const actionItemInserts = extractedItems.map((item) => ({
      meeting_id: meetingId,
      task: item.task,
      assignee: item.assignee,
      due_date: item.due_date,
      timestamp_seconds: item.timestamp_seconds,
    }));

    if (actionItemInserts.length > 0) {
      await supabase.from("action_items").insert(actionItemInserts);
    }

    return NextResponse.json({
      success: true,
      meetingId,
      title,
      actionItems: actionItemInserts,
    });
  } catch (error: any) {
    console.error("Meeting process error:", error);
    return NextResponse.json(
      { error: error.message || "Failed to process meeting" },
      { status: 500 }
    );
  }
}