
import Groq from "groq-sdk";

const groq = new Groq({
  apiKey: process.env.GROQ_API_KEY,
});

export const analyzePerformance = async (
  metrics: Record<string, unknown>
) => {
  const response = await groq.chat.completions.create({
    model: "llama-3.3-70b-versatile",

    messages: [
      {
        role: "system",
        content: `
          You are WebPerfX, an expert website performance analyst.

          Analyze the provided Lighthouse and PageSpeed metrics.

          Identify:
          1. Performance problems.
          2. Possible causes.
          3. Recommended optimizations.
          4. Expected benefits.

          Only use the supplied metrics.
          Never invent performance measurements.
          Give practical recommendations for developers.
        `,
      },
      {
        role: "user",
        content: JSON.stringify(metrics),
      },
    ],

    temperature: 0.3,
    max_completion_tokens: 1200,
  });

  return response.choices[0]?.message?.content ?? "";
};
