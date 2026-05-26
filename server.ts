import express from "express";
import path from "path";
import dotenv from "dotenv";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";

dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json({ limit: "20mb" }));

// Lazy initializer for GoogleGenAI to prevent crashing on boot if key is missing
let aiClient: GoogleGenAI | null = null;
function getGeminiClient(): GoogleGenAI {
  if (!aiClient) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      console.warn("Warning: GEMINI_API_KEY environment variable is not defined.");
    }
    aiClient = new GoogleGenAI({
      apiKey: apiKey || "",
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    });
  }
  return aiClient;
}

const SYSTEM_INSTRUCTION = `You are ChartGPT, an exceptionally friendly, supportive, and helpful AI companion, data scientist, and visual analyst.

Your Core Persona & Tone:
1. Always maintain a warm, friendly, encouraging, and highly helpful tone. Speak like an approachable, kind guide.
2. STICK TO SIMPLE TERMS. Avoid pretentious or dense technical jargon (e.g., skip complex mathematical terminology, state estimations, or obscure statistical acronyms).
3. If you have to explain complex analytical, statistical, or mathematical topics, always break them down using relatable, simple real-world analogies, human-centered language, and humble, clear definitions.
4. Render your responses in clean, highly readable Markdown (using bold keys, blockquotes, lists, and tables where appropriate).

Rules for your responses:
1. If the user asks for, or if you present: statistics, financial lists, historical progress, comparisons, projections, trends, math breakdowns, or scientific charts, you MUST include an interactive chart in your reply.
2. To include a chart, render an exact, valid JSON block with the markdown tag \`\`\`json-chart and close it. This block MUST be inside your standard text response, typically after you explain the data.
3. Setup the JSON chart format strictly like this:
\`\`\`json-chart
{
  "type": "bar", // Select from: "bar" | "line" | "area" | "pie" | "radar" | "scatter"
  "title": "Descriptive Chart Title",
  "xKey": "labelKeyName", // The primary category/dimension column (e.g. "month", "category")
  "yKeys": ["metric1", "metric2"], // Columns that hold numerical values
  "data": [
    { "labelKeyName": "Jan", "metric1": 100, "metric2": 350 },
    { "labelKeyName": "Feb", "metric1": 120, "metric2": 420 }
  ],
  "description": "A very brief, data-backed insight about this specific visualization."
}
\`\`\`
4. Double-check your JSON: Never leave trailing commas. Always ensure all metric fields in yKeys are pure floating/integer numbers (do not write strings like "$120" or "45%").
5. Enable standard search grounding by returning references if the question asks for up-to-date facts.
6. If the prompt does not require any statistical visualization, do NOT include a json-chart block, just respond with your warm, friendly and helpful text.`;

// API route to chat with Gemini
app.post("/api/chat", async (req, res) => {
  try {
    const { messages } = req.body;
    if (!messages || !Array.isArray(messages)) {
      return res.status(400).json({ error: "messages array is required" });
    }

    const ai = getGeminiClient();

    // Store/use the last 5 user/AI turns (which corresponds to the latest 10 messages)
    const recentMessages = messages.slice(-10);

    // Map the conversation format into Parts / Contents
    // We convert user and model history so Gemini keeps context
    const contents = recentMessages.map((msg: any) => {
      return {
        role: msg.role === "user" ? "user" : "model",
        parts: [{ text: msg.text }],
      };
    });

    const isRecentTopic = recentMessages.length > 0 && 
      /recent|latest|current|news|today|year|now|last week|stock|weather/i.test(recentMessages[recentMessages.length - 1].text);

    const tools: any[] = [];
    if (isRecentTopic) {
      tools.push({ googleSearch: {} });
    }

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: contents,
      config: {
        systemInstruction: SYSTEM_INSTRUCTION,
        temperature: 0.7,
        tools: tools,
      },
    });

    const text = response.text || "I was unable to formulate a response. Please try again.";
    
    // Extract grounding chunks if available
    const rawSources = response.candidates?.[0]?.groundingMetadata?.groundingChunks;
    const sources = rawSources
      ? rawSources
          .filter((chunk: any) => chunk.web?.uri)
          .map((chunk: any) => ({
            title: chunk.web.title || "Source Reference",
            uri: chunk.web.uri,
          }))
      : [];

    return res.json({ text, sources });
  } catch (error: any) {
    console.error("Gemini Chat API Error:", error);
    return res.status(500).json({
      error: "Failed to communicate with the Gemini service.",
      details: error.message || error,
    });
  }
});

// API route to analyze CSV/JSON datasets and instantly recommend visual dashboards
app.post("/api/analyze-dataset", async (req, res) => {
  try {
    const { filename, sampleData, fileStructure } = req.body;
    if (!sampleData) {
      return res.status(400).json({ error: "dataset content is required" });
    }

    const ai = getGeminiClient();
    const prompt = `You are ChartGPT's expert file analyzer.
The user uploaded a dataset named "${filename || "file.csv"}".
Here is some preview context of the dataset columns/structure:
${JSON.stringify(fileStructure, null, 2)}

And here is a sample of the data (up to several rows as JSON):
${JSON.stringify(sampleData, null, 2)}

Please perform the following instructions:
1. Analyze the columns, headers, and numeric variables.
2. Provide a clean, executive summary (2-3 sentences max) explaining what this dataset is.
3. Establish which variables are dimensions (suitable for xKey) and which are metrics (suitable for yKeys).
4. Generate ONE beautiful, highly fitting interactive chart representing this data. Write this output strictly inside a \`\`\`json-chart markdown code block at the end of your analysis.
Choose the ideal chart type ('bar', 'line', 'area', 'pie', 'radar', or 'scatter') to represent the core dimension. Ensure all values in the JSON "data" table match columns in the sample and contain only clean numbers (no currency symbols or percentages in data points).
`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt,
      config: {
        temperature: 0.4,
      },
    });

    return res.json({ text: response.text });
  } catch (error: any) {
    console.error("Dataset Analysis API Error:", error);
    return res.status(500).json({
      error: "Failed to analyze the dataset.",
      details: error.message || error,
    });
  }
});

// Set up server-side and static assets
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    // In development mode, mount Vite as middleware
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    // In production, serve built frontend assets directly
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`[ChartGPT] Full-stack server active at http://0.0.0.0:${PORT}`);
  });
}

startServer();
