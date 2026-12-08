export async function POST(request) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return Response.json({ error: "AI is not configured. Add GEMINI_API_KEY to .env.local and restart the app." }, { status: 503 });
  }

  let payload;
  try {
    payload = await request.json();
  } catch {
    return Response.json({ error: "Request body must be valid JSON." }, { status: 400 });
  }

  if (!payload || typeof payload !== "object" || typeof payload.prompt !== "string" || !payload.prompt.trim() || payload.prompt.length > 1200) {
    return Response.json({ error: "Enter a question of up to 1,200 characters." }, { status: 400 });
  }
  const tasks = Array.isArray(payload.tasks)
    ? payload.tasks.filter((task) => task && typeof task === "object").slice(0, 30).map((task) => ({
      title: String(task.title || "").slice(0, 200),
      subject: String(task.subject || "").slice(0, 80),
      due: String(task.due || "").slice(0, 10),
      priority: String(task.priority || "").slice(0, 20),
    }))
    : [];

  try {
    const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${process.env.GEMINI_MODEL || "gemini-3.5-flash-lite"}:generateContent`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": apiKey,
      },
      body: JSON.stringify({
        systemInstruction: {
          parts: [{ text: "You are a supportive study-planning assistant. Give practical, specific study guidance grounded in the student's task list. Keep the answer concise, non-judgmental, and never claim to have completed work." }],
        },
        contents: [{
          role: "user",
          parts: [{ text: JSON.stringify({ question: payload.prompt.trim(), openTasks: tasks }) }],
        }],
        generationConfig: { temperature: 0.4, maxOutputTokens: 512 },
      }),
      cache: "no-store",
    });

    if (!response.ok) {
      console.error("Gemini assistant request failed with status", response.status);
      if (response.status === 401 || response.status === 403) {
        return Response.json({ error: "Gemini rejected the credentials. Check GEMINI_API_KEY and confirm that the key has Gemini API access." }, { status: response.status });
      }
      if (response.status === 429) {
        return Response.json({ error: "The Gemini free-tier limit was reached. Wait a little and try again." }, { status: 429 });
      }
      if (response.status === 503) {
        return Response.json({ error: "Gemini is temporarily busy. Please retry shortly." }, { status: 503 });
      }
      return Response.json({ error: "The study assistant could not respond right now. Check the server logs and try again." }, { status: 502 });
    }

    const result = await response.json();
    const reply = Array.isArray(result.candidates?.[0]?.content?.parts)
      ? result.candidates[0].content.parts.map((part) => part.text || "").filter(Boolean).join("\n")
      : "";
    if (!reply.trim()) {
      console.error("Gemini assistant returned an empty response.");
      return Response.json({ error: "The study assistant returned an empty response. Please try again." }, { status: 502 });
    }
    return Response.json({ reply: reply.trim() });
  } catch (error) {
    console.error("Gemini assistant request could not be completed.", error);
    return Response.json({ error: "Could not connect to the study assistant. Check your connection and try again." }, { status: 502 });
  }
}
