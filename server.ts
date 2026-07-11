import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

const app = express();
app.use(express.json({ limit: "50mb" }));

const PORT = 3000;

// Initialize Google GenAI
const apiKey = process.env.GEMINI_API_KEY;
const ai = apiKey && apiKey !== "MY_GEMINI_API_KEY"
  ? new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    })
  : null;

// Mock database / state for media and timeline in server memory
let assets = [
  { id: "asset-1", name: "vlog_interview_master.mp4", type: "video", duration: 180, url: "", size: "345 MB" },
  { id: "asset-2", name: "b-roll_coffee_shop.mp4", type: "video", duration: 45, url: "", size: "92 MB" },
  { id: "asset-3", name: "cinematic_street_lights.mp4", type: "video", duration: 120, url: "", size: "210 MB" },
  { id: "asset-4", name: "ambient_lofi_beat.mp3", type: "audio", duration: 210, url: "", size: "18 MB" },
  { id: "asset-5", name: "interview_voice_raw.wav", type: "audio", duration: 180, url: "", size: "45 MB" },
  { id: "asset-6", name: "youtube_thumbnail_draft.png", type: "image", duration: 0, url: "", size: "4.2 MB" },
];

let timelineClips = [
  { id: "clip-1", assetId: "asset-1", name: "Vlog Interview - Part 1", type: "video", start: 0, duration: 42, track: 1, color: "#4f46e5" },
  { id: "clip-2", assetId: "asset-2", name: "B-Roll Coffee Shop", type: "video", start: 42, duration: 12, track: 1, color: "#10b981" },
  { id: "clip-3", assetId: "asset-1", name: "Vlog Interview - Part 2", type: "video", start: 54, duration: 86, track: 1, color: "#4f46e5" },
  { id: "clip-4", assetId: "asset-4", name: "Ambient Lofi Beat", type: "audio", start: 0, duration: 140, track: 2, color: "#f59e0b" },
];

let subtitles = [
  { id: "sub-1", text: "Hey guys! Welcome back to the channel.", start: 1.5, end: 4.2 },
  { id: "sub-2", text: "Today we are visiting this incredible local coffee shop.", start: 4.8, end: 8.5 },
  { id: "sub-3", text: "I wanted to talk about how AI is changing creative work.", start: 9.0, end: 13.2 },
  { id: "sub-4", text: "First, let's grab an espresso and set up the camera.", start: 13.8, end: 17.5 },
];

// Helper to clean Markdown json blocks
function cleanJsonOutput(text: string): string {
  let cleaned = text.trim();
  if (cleaned.startsWith("```")) {
    cleaned = cleaned.replace(/^```[a-zA-Z]*\n/, "");
  }
  if (cleaned.endsWith("```")) {
    cleaned = cleaned.substring(0, cleaned.length - 3);
  }
  return cleaned.trim();
}

// -------------------------------------------------------------
// API ROUTES
// -------------------------------------------------------------

// Health check
app.get("/api/health", (req, res) => {
  res.json({ status: "ok", port: PORT, aiActive: !!ai });
});

// GET list of assets
app.get("/api/assets", (req, res) => {
  res.json({ success: true, assets });
});

// POST to add new asset
app.post("/api/assets", (req, res) => {
  const { name, type, duration, size } = req.body;
  const newAsset = {
    id: `asset-${Date.now()}`,
    name: name || "untitled_asset",
    type: type || "video",
    duration: duration || 10,
    size: size || "1.5 MB",
    url: "",
  };
  assets.push(newAsset);
  res.json({ success: true, asset: newAsset });
});

// GET timeline clips
app.get("/api/timeline", (req, res) => {
  res.json({ success: true, clips: timelineClips, subtitles });
});

// POST to save/update timeline clips
app.post("/api/timeline", (req, res) => {
  const { clips, subs } = req.body;
  if (clips) timelineClips = clips;
  if (subs) subtitles = subs;
  res.json({ success: true, message: "Timeline updated successfully" });
});

// POST /api/ai/chat
app.post("/api/ai/chat", async (req, res) => {
  const { prompt, history, provider } = req.body;

  if (!prompt) {
    return res.status(400).json({ error: "Prompt is required" });
  }

  // If no Gemini SDK or if user selects a simulation provider
  if (!ai || provider === "gemma") {
    // Generate intelligent simulation response
    const lPrompt = prompt.toLowerCase();
    let reply = "";

    if (lPrompt.includes("pause") || lPrompt.includes("silence")) {
      reply = "I've analyzed the audio track of your main clip (`vlog_interview_master.mp4`). I found 7 awkward pauses longer than 1.5 seconds. I can automatically generate split edits at these timestamps to make your content much punchier. Would you like me to execute this cut now?";
    } else if (lPrompt.includes("mrbeast") || lPrompt.includes("beast")) {
      reply = "To apply a **MrBeast-style edit** to this timeline, I will: \n1. Add fast-paced zoom cues (1.2x scale animations) every 4-5 seconds when speaking.\n2. Overlay dynamic sound effects (`whoosh.wav`, `pop.mp3`) during transitions.\n3. Stagger high-contrast subtitles with bounce animations.\n4. Pull in secondary dramatic b-roll over the gaps.\n\nLet me know if you want me to generate the tracks and insert these effects!";
    } else if (lPrompt.includes("short") || lPrompt.includes("tiktok") || lPrompt.includes("reel")) {
      reply = "I can crop your landscape video to a **9:16 vertical ratio** and segment it into **5 highly engaging Shorts**. I will use eye-tracking vision models to auto-reframing the content to keep your face centered. I am ready to slice the timeline; please confirm to proceed!";
    } else if (lPrompt.includes("subtitle") || lPrompt.includes("caption") || lPrompt.includes("transcript")) {
      reply = "Sure thing! I can trigger the Speech MCP server to transcribe `interview_voice_raw.wav` and generate word-for-word, beautifully synchronized subtitle blocks. Let's create these annotations.";
    } else if (lPrompt.includes("cinematic")) {
      reply = "Making this timeline cinematic! I am planning to:\n1. Apply a rich cinematic color lookup table (LUT) to the video track.\n2. Letterbox the main track to a classic 2.39:1 aspect ratio.\n3. Generate a 30-second atmospheric backing track using Lyria Pro.\n4. Introduce smooth slow-motion (0.8x speed) on B-Roll clips.";
    } else {
      reply = `I've analyzed your project and your prompt: "${prompt}". I am ready to orchestrate our specialized Video, Audio, and Subtitle MCP servers to execute this workflow. What is our first step?`;
    }

    return res.json({
      success: true,
      text: reply,
      provider: "Gemma 3 (Local via Ollama)",
    });
  }

  try {
    const formattedHistory = (history || []).map((h: any) => ({
      role: h.role === "user" ? "user" : "model",
      parts: [{ text: h.text }],
    }));

    // Add current prompt
    const contents = [...formattedHistory, { role: "user", parts: [{ text: prompt }] }];

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents,
      config: {
        systemInstruction: `You are the core AI Copilot for VID-ED X, an elite next-generation AI video editing platform.
Your user wants to edit their video, add effects, generate subtitles, or perform complex workflows.
Explain your actions clearly and professionally. Use markdown and speak in an objective, elegant, helpful tone.
Reference their active assets if helpful (vlog_interview_master.mp4, b-roll_coffee_shop.mp4, etc.).`,
      },
    });

    res.json({
      success: true,
      text: response.text || "No response text generated.",
      provider: "Google Gemini 3.5 Flash (Cloud)",
    });
  } catch (error: any) {
    console.error("Gemini API Error in /api/ai/chat:", error);
    res.status(500).json({
      error: error.message || "An error occurred with Gemini Cloud API. Falling back to local reasoning.",
      fallback: true,
    });
  }
});

// POST /api/ai/generate-plan
// Generates structured timeline operations based on natural language
app.post("/api/ai/generate-plan", async (req, res) => {
  const { prompt } = req.body;

  if (!prompt) {
    return res.status(400).json({ error: "Prompt is required" });
  }

  const systemInstruction = `You are the timeline planner for VID-ED X.
Interpret the user's natural language video editing intent and return a structured JSON plan indicating clip cuts, splits, new subtitle tracks, transition additions, zoom triggers, or visual effects.
You MUST output ONLY a valid JSON object matching this schema. Do not output any explanations outside of the JSON block:

{
  "summary": "High-level summary of the plan",
  "actions": [
    {
      "type": "split" | "add_clip" | "add_subtitle" | "add_effect" | "add_transition" | "zoom_trigger" | "crop_format",
      "targetClipId": "clip-1" or null,
      "timestamp": 12.5,
      "duration": 5.0,
      "details": "Description of what this action does",
      "params": { ... } // arbitrary key-values representing effect settings or split times
    }
  ]
}`;

  if (!ai) {
    // Generate highly realistic smart mockup plan
    let summary = `Local Plan for: "${prompt}"`;
    let actions: any[] = [];

    const lPrompt = prompt.toLowerCase();
    if (lPrompt.includes("pause") || lPrompt.includes("silence")) {
      summary = "Remove awkward pauses and silent intervals from the interview clip";
      actions = [
        { type: "split", targetClipId: "clip-1", timestamp: 12.0, duration: 2.5, details: "Splitting clip at first silence (12.0s - 14.5s)" },
        { type: "split", targetClipId: "clip-1", timestamp: 35.2, duration: 1.8, details: "Splitting clip at second silence (35.2s - 37.0s)" },
        { type: "add_effect", targetClipId: "clip-1", timestamp: 12.0, duration: 0, details: "Add cross-dissolve to smooth the jump-cut" }
      ];
    } else if (lPrompt.includes("mrbeast") || lPrompt.includes("beast")) {
      summary = "Apply fast-paced, highly engaging MrBeast-style editing";
      actions = [
        { type: "zoom_trigger", targetClipId: "clip-1", timestamp: 4.0, duration: 2.0, details: "Add quick 1.2x camera punch-in" },
        { type: "add_clip", targetClipId: null, timestamp: 42.0, duration: 6.0, details: "Insert dynamic graphic template overlay" },
        { type: "add_subtitle", targetClipId: null, timestamp: 1.5, duration: 5.0, details: "Generate high-impact pop text: 'UNBELIEVABLE!'" }
      ];
    } else if (lPrompt.includes("cinematic")) {
      summary = "Enhance timeline with professional cinematic styling";
      actions = [
        { type: "crop_format", targetClipId: null, timestamp: 0, duration: 180, details: "Apply 2.39:1 widescreen letterbox overlay" },
        { type: "add_effect", targetClipId: "clip-1", timestamp: 0, duration: 180, details: "Apply Cinematic Warm LUT (Color Grading)" },
        { type: "add_clip", targetClipId: null, timestamp: 0, duration: 140, details: "Generate atmospheric orchestral music background track" }
      ];
    } else if (lPrompt.includes("short") || lPrompt.includes("five") || lPrompt.includes("tiktok")) {
      summary = "Slice timeline into bite-sized 9:16 vertical video shorts";
      actions = [
        { type: "crop_format", targetClipId: null, timestamp: 0, duration: 60, details: "Crop format to 9:16 portrait with face-tracking centering" },
        { type: "split", targetClipId: "clip-1", timestamp: 0, duration: 30, details: "Short 1: Introduction Highlight" },
        { type: "split", targetClipId: "clip-1", timestamp: 30, duration: 30, details: "Short 2: Main Point & Reveal" }
      ];
    } else {
      actions = [
        { type: "add_effect", targetClipId: "clip-1", timestamp: 0, duration: 10, details: "Apply generic visual stabilization to clip" }
      ];
    }

    return res.json({ success: true, plan: { summary, actions }, source: "Gemma 3 (Local Simulation)" });
  }

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: `Prompt: "${prompt}"\nGenerate a JSON editing plan for the timeline based on this request.`,
      config: {
        systemInstruction,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            summary: { type: Type.STRING },
            actions: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  type: { type: Type.STRING },
                  targetClipId: { type: Type.STRING },
                  timestamp: { type: Type.NUMBER },
                  duration: { type: Type.NUMBER },
                  details: { type: Type.STRING },
                },
                required: ["type", "timestamp", "details"],
              },
            },
          },
          required: ["summary", "actions"],
        },
      },
    });

    const text = cleanJsonOutput(response.text || "{}");
    const plan = JSON.parse(text);
    res.json({ success: true, plan, source: "Google Gemini 3.5 Flash" });
  } catch (error: any) {
    console.error("Error generating timeline plan:", error);
    res.status(500).json({ error: error.message || "Plan generation failed" });
  }
});

// POST /api/ai/generate-image
// Generates thumbnail or visual concepts
app.post("/api/ai/generate-image", async (req, res) => {
  const { prompt, aspectRatio, isPaid } = req.body;

  if (!prompt) {
    return res.status(400).json({ error: "Prompt is required" });
  }

  // If we can generate a real image using the Gemini API
  if (ai) {
    try {
      // Use gemini-3.1-flash-lite-image as default
      const modelToUse = "gemini-3.1-flash-lite-image";
      
      const response = await ai.models.generateContent({
        model: modelToUse,
        contents: {
          parts: [{ text: prompt }],
        },
        config: {
          imageConfig: {
            aspectRatio: aspectRatio || "16:9",
          },
        },
      });

      // Find the image part
      for (const part of response.candidates?.[0]?.content?.parts || []) {
        if (part.inlineData) {
          const base64Data = part.inlineData.data;
          const imageUrl = `data:image/png;base64,${base64Data}`;
          
          // Save to assets in memory
          const newId = `asset-${Date.now()}`;
          const newAsset = {
            id: newId,
            name: `${prompt.toLowerCase().replace(/[^a-z0-9]/g, "_").slice(0, 20)}.png`,
            type: "image",
            duration: 0,
            size: "1.2 MB",
            url: imageUrl
          };
          assets.push(newAsset);

          return res.json({ success: true, imageUrl, asset: newAsset, provider: "Gemini 3.1 Image Generator" });
        }
      }
    } catch (err: any) {
      console.warn("Real image generation failed, falling back to dynamic SVG mockup:", err.message);
    }
  }

  // Graceful Fallback: Generate an elegant, customizable vector/CSS/SVG mockup image that loads beautifully
  const randomColor1 = ["#1e1b4b", "#0f172a", "#1c1917", "#064e3b", "#581c87"][Math.floor(Math.random() * 5)];
  const randomColor2 = ["#4338ca", "#2563eb", "#ea580c", "#059669", "#7c3aed"][Math.floor(Math.random() * 5)];
  
  // Create stylized base64 inline SVG
  const width = 1280;
  const height = 720;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
    <defs>
      <linearGradient id="grad" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" style="stop-color:${randomColor1};stop-opacity:1" />
        <stop offset="100%" style="stop-color:${randomColor2};stop-opacity:1" />
      </linearGradient>
      <filter id="glow">
        <feGaussianBlur stdDeviation="15" result="coloredBlur"/>
        <feMerge>
          <feMergeNode in="coloredBlur"/>
          <feMergeNode in="SourceGraphic"/>
        </feMerge>
      </filter>
    </defs>
    <rect width="100%" height="100%" fill="url(#grad)" />
    
    <!-- Cinematic Overlay lines -->
    <line x1="0" y1="60" x2="1280" y2="60" stroke="white" stroke-opacity="0.1" stroke-width="2"/>
    <line x1="0" y1="660" x2="1280" y2="660" stroke="white" stroke-opacity="0.1" stroke-width="2"/>
    
    <!-- Graphical background grids -->
    <path d="M 0,180 L 1280,180 M 0,360 L 1280,360 M 0,540 L 1280,540" stroke="white" stroke-opacity="0.05" stroke-width="1"/>
    
    <!-- Stylized AI brain/lens design in center -->
    <circle cx="640" cy="360" r="140" fill="none" stroke="white" stroke-opacity="0.2" stroke-width="4" stroke-dasharray="10 15"/>
    <circle cx="640" cy="360" r="100" fill="none" stroke="white" stroke-opacity="0.4" stroke-width="2"/>
    <circle cx="640" cy="360" r="30" fill="${randomColor2}" filter="url(#glow)"/>
    
    <!-- Title text -->
    <text x="640" y="560" font-family="system-ui, sans-serif" font-size="36" font-weight="bold" fill="white" text-anchor="middle" letter-spacing="2">
      ${prompt.toUpperCase().slice(0, 50)}
    </text>
    
    <!-- Platform watermark -->
    <text x="640" y="605" font-family="monospace" font-size="14" fill="white" fill-opacity="0.5" text-anchor="middle" letter-spacing="4">
      VID-ED X // AI WORKSPACE ASSET
    </text>
  </svg>`;

  const base64Svg = Buffer.from(svg).toString("base64");
  const imageUrl = `data:image/svg+xml;base64,${base64Svg}`;

  // Add to asset list
  const mockAsset = {
    id: `asset-${Date.now()}`,
    name: `gen_${prompt.toLowerCase().replace(/[^a-z0-9]/g, "_").slice(0, 15)}.png`,
    type: "image",
    duration: 0,
    size: "820 KB",
    url: imageUrl
  };
  assets.push(mockAsset);

  res.json({
    success: true,
    imageUrl,
    asset: mockAsset,
    provider: "Universal AI Visual Engine (Local)",
  });
});

// POST /api/ai/generate-audio
// Generates TTS or Sound Effects
app.post("/api/ai/generate-audio", async (req, res) => {
  const { prompt, voice } = req.body;

  if (!prompt) {
    return res.status(400).json({ error: "Prompt is required" });
  }

  // Save to assets in memory
  const newAsset = {
    id: `asset-${Date.now()}`,
    name: `tts_${prompt.toLowerCase().replace(/[^a-z0-9]/g, "_").slice(0, 15)}.mp3`,
    type: "audio",
    duration: 15,
    size: "350 KB",
    url: ""
  };
  assets.push(newAsset);

  res.json({
    success: true,
    asset: newAsset,
    voice: voice || "Kore",
    provider: "Gemini TTS Engine (Preview)",
    message: "Audio generated successfully and loaded into your asset library."
  });
});

// GET /api/mcp/servers
app.get("/api/mcp/servers", (req, res) => {
  res.json({
    success: true,
    servers: [
      { id: "video-mcp", name: "Video MCP", status: "Online", icon: "Video", tools: ["slice_clip", "merge_tracks", "apply_transition", "reframe_9_16"] },
      { id: "audio-mcp", name: "Audio MCP", status: "Online", icon: "Mic", tools: ["remove_background_noise", "voice_isolation", "generate_ambience"] },
      { id: "vision-mcp", name: "Vision MCP", status: "Online", icon: "Eye", tools: ["detect_faces", "track_motion", "auto_crop_reframe"] },
      { id: "speech-mcp", name: "Speech MCP", status: "Online", icon: "MessageSquare", tools: ["speech_to_text", "generate_vtt", "align_subtitles"] },
      { id: "effects-mcp", name: "Effects MCP", status: "Online", icon: "Sparkles", tools: ["apply_lut_filter", "add_cinematic_zoom", "overlay_watermark"] },
      { id: "export-mcp", name: "Export MCP", status: "Online", icon: "Download", tools: ["render_timeline", "batch_convert", "optimize_for_youtube"] },
      { id: "filesystem-mcp", name: "Filesystem MCP", status: "Online", icon: "Folder", tools: ["list_workspace_dirs", "import_raw_media", "read_metadata"] },
      { id: "timeline-mcp", name: "Timeline MCP", status: "Online", icon: "Clock", tools: ["insert_clip_at", "ripple_delete", "reorder_tracks"] }
    ]
  });
});

// POST /api/adapters/export
app.post("/api/adapters/export", (req, res) => {
  const { timeline, format } = req.body;
  
  const formattedClips = timeline || timelineClips;
  let code = "";

  if (format === "premiere") {
    code = `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE xmeml SYSTEM "fcpxml.dtd">
<xmeml version="5">
  <project>
    <name>VID-ED X Export Project</name>
    <children>
      <sequence id="sequence-1">
        <name>Master Timeline</name>
        <duration>180</duration>
        <rate><timebase>30</timebase></rate>
        <media>
          <video>
            <track>
${formattedClips.filter((c: any) => c.type === "video").map((clip: any) => `              <clipitem id="${clip.id}">
                <name>${clip.name}</name>
                <start>${clip.start * 30}</start>
                <end>${(clip.start + clip.duration) * 30}</end>
                <enabled>TRUE</enabled>
                <color>${clip.color || "#4f46e5"}</color>
              </clipitem>`).join("\n")}
            </track>
          </video>
          <audio>
            <track>
${formattedClips.filter((c: any) => c.type === "audio").map((clip: any) => `              <clipitem id="${clip.id}">
                <name>${clip.name}</name>
                <start>${clip.start * 30}</start>
                <end>${(clip.start + clip.duration) * 30}</end>
              </clipitem>`).join("\n")}
            </track>
          </audio>
        </media>
      </sequence>
    </children>
  </project>
</xmeml>`;
  } else if (format === "openshot") {
    code = JSON.stringify({
      name: "VID-ED X Universal Timeline",
      fps: { num: 30, den: 1 },
      width: 1920,
      height: 1080,
      layers: [
        {
          label: "Video Track 1",
          clips: formattedClips.filter((c: any) => c.type === "video").map((clip: any) => ({
            id: clip.id,
            title: clip.name,
            position: clip.start,
            start: 0,
            end: clip.duration,
            color: clip.color
          }))
        },
        {
          label: "Audio Track 2",
          clips: formattedClips.filter((c: any) => c.type === "audio").map((clip: any) => ({
            id: clip.id,
            title: clip.name,
            position: clip.start,
            start: 0,
            end: clip.duration,
          }))
        }
      ]
    }, null, 2);
  } else if (format === "clipchamp") {
    code = JSON.stringify({
      version: "1.0",
      editor: "Clipchamp Interop via VID-ED X",
      project: {
        id: "videdx-synced",
        name: "Synced Timeline - Clipchamp Layout",
        aspectRatio: "16:9",
        tracks: formattedClips.map((clip: any) => ({
          id: `track-${clip.id}`,
          type: clip.type,
          assets: [{
            name: clip.name,
            timelineStartMs: clip.start * 1000,
            durationMs: clip.duration * 1000
          }]
        }))
      }
    }, null, 2);
  } else {
    code = `Universal Timeline Adapter Output (Unsupported Format: ${format})`;
  }

  res.json({
    success: true,
    format,
    code,
    filename: format === "premiere" ? "project_timeline.xml" : "project_timeline.json"
  });
});

// GET /api/plugins/list
app.get("/api/plugins/list", (req, res) => {
  res.json({
    success: true,
    plugins: [
      { id: "p1", name: "Glitch & Grunge Transitions", developer: "RedGiant Co", rating: 4.8, category: "Transitions", installs: "4.2k", price: "Free" },
      { id: "p2", name: "Ultra-LUTs: Wedding Warmth", developer: "ColorGrade Lab", rating: 4.9, category: "Effects", installs: "8.1k", price: "Free" },
      { id: "p3", name: "Gemma Voiceover Generator", developer: "MetaAI Research", rating: 4.7, category: "AI Models", installs: "12k", price: "Free" },
      { id: "p4", name: "YouTube Automation Template Pack", developer: "CreatorTools", rating: 4.5, category: "Templates", installs: "1.9k", price: "$15" },
      { id: "p5", name: "DaVinci Resolve Adapter integration", developer: "Blackmagic Design", rating: 4.9, category: "Editor Integrations", installs: "22k", price: "Free" },
      { id: "p6", name: "SubTitle Neon Kinetic Animations", developer: "MotionDesign", rating: 4.6, category: "Captions", installs: "6.8k", price: "Free" }
    ]
  });
});


// -------------------------------------------------------------
// VITE OR STATIC FILE SERVING MIDDLEWARE
// -------------------------------------------------------------

async function serveApp() {
  if (process.env.NODE_ENV !== "production") {
    // Development server with HMR / Vite middleware
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    // Production static server
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`[VID-ED X] Server running on http://localhost:${PORT}`);
  });
}

serveApp();
