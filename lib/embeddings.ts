export async function generateEmbedding(text: string): Promise<number[]> {
  // If OpenAI API key is provided, use standard text-embedding-3-small
  if (process.env.OPENAI_API_KEY && process.env.OPENAI_API_KEY.startsWith("sk-")) {
    try {
      const response = await fetch("https://api.openai.com/v1/embeddings", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
        },
        body: JSON.stringify({
          model: "text-embedding-3-small",
          input: text,
        }),
      });
      const data = await response.json();
      if (data?.data?.[0]?.embedding) {
        return data.data[0].embedding;
      }
    } catch (e) {
      console.warn("Falling back to deterministic embedding:", e);
    }
  }

  // Fallback: Deterministic normalized 1536-dim vector for free local execution
  const dimensions = 1536;
  const vector = new Array(dimensions).fill(0);
  const words = text.toLowerCase().replace(/[^a-z0-9 ]/g, "").split(/\s+/);

  for (let i = 0; i < words.length; i++) {
    const word = words[i];
    for (let j = 0; j < word.length; j++) {
      const code = word.charCodeAt(j);
      const index = (code * 31 + j * 17 + i) % dimensions;
      vector[index] += 1;
    }
  }

  // L2 Normalize the vector so cosine similarity works properly
  const magnitude = Math.sqrt(vector.reduce((acc, val) => acc + val * val, 0)) || 1;
  return vector.map((val) => val / magnitude);
}