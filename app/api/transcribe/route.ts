import { NextRequest, NextResponse } from "next/server";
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

    // 1. Transcribe audio using Groq Whisper (returns detailed timestamp segments)
    const transcription = await groq.audio.transcriptions.create({
      file: file,
      model: "whisper-large-v3",
      response_format: "verbose_json",
      temperature: 0,
    });

    const segments = (transcription as any).segments || [];

    // 2. Chunk segments into ~60-second window blocks
    const chunks: { content: string; start_second: number; end_second: number }[] = [];
    let currentChunkText: string[] = [];
    let chunkStart = 0;
    let chunkEnd = 0;

    for (const segment of segments) {
      if (currentChunkText.length === 0) {
        chunkStart = Math.floor(segment.start);
      }
      currentChunkText.push(segment.text.trim());
      chunkEnd = Math.ceil(segment.end);

      // When window reaches ~60 seconds, save chunk
      if (chunkEnd - chunkStart >= 60) {
        chunks.push({
          content: currentChunkText.join(" "),
          start_second: chunkStart,
          end_second: chunkEnd,
        });
        currentChunkText = [];
      }
    }

    // Push any remaining segments as the final chunk
    if (currentChunkText.length > 0) {
      chunks.push({
        content: currentChunkText.join(" "),
        start_second: chunkStart,
        end_second: chunkEnd,
      });
    }

    return NextResponse.json({
      title,
      fullText: transcription.text,
      chunks,
    });
  } catch (error: any) {
    console.error("Transcription error:", error);
    return NextResponse.json(
      { error: error.message || "Failed to process audio" },
      { status: 500 }
    );
  }
}