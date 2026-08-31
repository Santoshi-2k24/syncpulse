import { NextRequest, NextResponse } from "next/server";
import { supabase } from "@/lib/supabase";
import { generateEmbedding } from "@/lib/embeddings";
import Groq from "groq-sdk";

const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });

export async function POST(req: NextRequest) {
  try {
    const { meetingId, question } = await req.json();

    if (!meetingId || !question) {
      return NextResponse.json({ error: "Missing meetingId or question" }, { status: 400 });
    }

    const queryEmbedding = await generateEmbedding(question);

    const { data: matchedChunks } = await supabase.rpc("match_transcript_chunks", {
      query_embedding: queryEmbedding,
      match_threshold: 0.05,
      match_count: 5,
      filter_meeting_id: meetingId,
    });

    const contextText = (matchedChunks || [])
      .map((c: any) => {
        const mins = Math.floor(c.start_second / 60).toString().padStart(2, "0");
        const secs = (c.start_second % 60).toString().padStart(2, "0");
        return `[${mins}:${secs}]: ${c.content}`;
      })
      .join("\n");

    const chatCompletion = await groq.chat.completions.create({
      model: "qwen/qwen3.8-27b",
      messages: [
        {
          role: "system",
          content: `You are a helpful sprint assistant. Answer questions directly using the meeting context. Cite timestamps like [00:08] when referencing facts.\n\nContext:\n${contextText}`,
        },
        { role: "user", content: question },
      ],
      stream: true,
      temperature: 0.2,
    });

    const stream = new ReadableStream({
      async start(controller) {
        for await (const chunk of chatCompletion) {
          const content = chunk.choices[0]?.delta?.content || "";
          controller.enqueue(new TextEncoder().encode(content));
        }
        controller.close();
      },
    });

    return new Response(stream, {
      headers: { "Content-Type": "text/plain; charset=utf-8" },
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}