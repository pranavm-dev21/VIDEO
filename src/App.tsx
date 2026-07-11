import React, { useState, useEffect, useRef } from "react";
import {
  Sparkles, Play, Pause, Cpu, Send, CheckCircle, Video, Terminal,
  Plus, Trash2, Settings, Layers, Activity, FileCode, Sliders,
  Download, Maximize2, RefreshCw, Clock, ArrowRightLeft, Volume2,
  Compass, HelpCircle, FolderOpen, Workflow, SlidersHorizontal,
  Eye, Music, Bot, Zap, Image as ImageIcon, MessageSquare, Mic, AlertCircle, Copy
} from "lucide-react";
import WorkspaceHeader from "./components/WorkspaceHeader";
import MediaLibrary from "./components/MediaLibrary";
import { VideoAsset, TimelineClip, SubtitleItem, MCPServer, AgentLog, PluginItem, AIPlan, AIAction } from "./types";

export default function App() {
  // Tabs: 'workspace' | 'image-gen' | 'mcp-manager' | 'adapters' | 'plugins'
  const [activeTab, setActiveTab] = useState<"workspace" | "image-gen" | "mcp-manager" | "adapters" | "plugins">("workspace");

  // Core media state
  const [assets, setAssets] = useState<VideoAsset[]>([]);
  const [clips, setClips] = useState<TimelineClip[]>([]);
  const [subtitles, setSubtitles] = useState<SubtitleItem[]>([]);
  
  // App settings & playhead state
  const [currentTime, setCurrentTime] = useState<number>(14.0);
  const [maxTime, setMaxTime] = useState<number>(180);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [selectedClipId, setSelectedClipId] = useState<string | null>("clip-1");
  const [aiActive, setAiActive] = useState<boolean>(false);
  const [provider, setProvider] = useState<"gemma" | "gemini">("gemma");
  const [aiKey, setAiKey] = useState<string>("");

  // AI Chat & Assistant States
  const [chatInput, setChatInput] = useState<string>("");
  const [chatHistory, setChatHistory] = useState<Array<{ role: "user" | "assistant"; text: string; provider?: string }>>([
    {
      role: "assistant",
      text: "Hello! I am your VID-ED X Director Agent copilot. I am connected to our Video, Audio, Vision, and Subtitle MCP servers. Tell me what kind of edit you'd like to perform today!",
      provider: "Gemma 3 (Local)"
    }
  ]);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [currentPlan, setCurrentPlan] = useState<AIPlan | null>(null);

  // MCP & Agents status
  const [mcpServers, setMcpServers] = useState<MCPServer[]>([]);
  const [agentLogs, setAgentLogs] = useState<AgentLog[]>([
    { agentName: "Director Agent", role: "Planning", status: "idle", message: "Awaiting instructions", timestamp: "04:00:29", color: "text-indigo-400" },
    { agentName: "Editor Agent", role: "Timeline Cuts", status: "idle", message: "Standing by", timestamp: "04:00:29", color: "text-blue-400" },
    { agentName: "Subtitle Agent", role: "Transcription", status: "idle", message: "Ready to index subtitles", timestamp: "04:00:29", color: "text-amber-400" },
    { agentName: "Colorist Agent", role: "LUTs & Grading", status: "idle", message: "Waiting for video tracks", timestamp: "04:00:29", color: "text-emerald-400" },
    { agentName: "Audio Engineer", role: "Sonic Master", status: "idle", message: "Noise gates calibrated", timestamp: "04:00:29", color: "text-rose-400" },
  ]);

  // Image Generation Workspace State
  const [imagePrompt, setImagePrompt] = useState<string>("Cinematic cyber-punk editing bay, purple lighting, photorealistic, 4k");
  const [imageAspectRatio, setImageAspectRatio] = useState<string>("16:9");
  const [generatedImages, setGeneratedImages] = useState<Array<{ url: string; prompt: string; assetId: string }>>([]);
  const [isGeneratingImg, setIsGeneratingImg] = useState<boolean>(false);

  // Adapters Interoperability State
  const [adapterFormat, setAdapterFormat] = useState<"premiere" | "openshot" | "clipchamp">("premiere");
  const [adapterCode, setAdapterCode] = useState<string>("");
  const [adapterFilename, setAdapterFilename] = useState<string>("project_timeline.xml");
  const [copied, setCopied] = useState<boolean>(false);

  // Plugin Marketplace State
  const [plugins, setPlugins] = useState<PluginItem[]>([]);
  const [installedPluginIds, setInstalledPluginIds] = useState<string[]>(["p1", "p3", "p5"]);
  const [pluginSearch, setPluginSearch] = useState<string>("");

  // Dev Terminal Console
  const [terminalLogs, setTerminalLogs] = useState<string[]>([
    "[SYSTEM] VID-ED X v1.0.0 initializing...",
    "[SYSTEM] Loading Universal Timeline schema",
    "[MCP] 8 active MCP servers connected successfully",
    "[LOCAL AI] Gemma 3 8B model found on http://localhost:11434",
    "[SYSTEM] System calibrated. Ready for creative input."
  ]);

  // Audio simulation state for visualizer
  const [audioWaves, setAudioWaves] = useState<number[]>(Array.from({ length: 30 }, () => Math.random() * 80));

  const timerRef = useRef<any>(null);

  // -------------------------------------------------------------
  // INITIAL DATA FETCH & REFRESH
  // -------------------------------------------------------------
  const refreshData = async () => {
    try {
      // Fetch assets
      const assetsRes = await fetch("/api/assets");
      const assetsData = await assetsRes.json();
      if (assetsData.success) {
        setAssets(assetsData.assets);
      }

      // Fetch timeline
      const timelineRes = await fetch("/api/timeline");
      const timelineData = await timelineRes.json();
      if (timelineData.success) {
        setClips(timelineData.clips);
        setSubtitles(timelineData.subtitles);
      }

      // Fetch MCP servers
      const mcpRes = await fetch("/api/mcp/servers");
      const mcpData = await mcpRes.json();
      if (mcpData.success) {
        setMcpServers(mcpData.servers);
      }

      // Fetch health
      const healthRes = await fetch("/api/health");
      const healthData = await healthRes.json();
      setAiActive(healthData.aiActive);

      // Fetch plugins
      const pluginRes = await fetch("/api/plugins/list");
      const pluginData = await pluginRes.json();
      if (pluginData.success) {
        setPlugins(pluginData.plugins);
      }
    } catch (err) {
      console.warn("Failed to contact API backend, utilizing in-memory states:", err);
      // Fallbacks are set via default state initializations
    }
  };

  useEffect(() => {
    refreshData();
  }, []);

  // Update adapter XML/JSON output when clips or format changes
  useEffect(() => {
    const fetchAdapterOutput = async () => {
      try {
        const res = await fetch("/api/adapters/export", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ timeline: clips, format: adapterFormat })
        });
        const data = await res.json();
        if (data.success) {
          setAdapterCode(data.code);
          setAdapterFilename(data.filename);
        }
      } catch (err) {
        console.error("Error generating adapter blueprint:", err);
      }
    };
    fetchAdapterOutput();
  }, [clips, adapterFormat]);

  // -------------------------------------------------------------
  // AUDIO VISUALIZER SIMULATOR
  // -------------------------------------------------------------
  useEffect(() => {
    let interval: any = null;
    if (isPlaying) {
      interval = setInterval(() => {
        setAudioWaves(Array.from({ length: 30 }, () => Math.random() * 80 + 10));
      }, 150);
    } else {
      setAudioWaves(Array.from({ length: 30 }, () => Math.random() * 20 + 2));
    }
    return () => clearInterval(interval);
  }, [isPlaying]);

  // -------------------------------------------------------------
  // PLAYHEAD RUNNER
  // -------------------------------------------------------------
  useEffect(() => {
    if (isPlaying) {
      timerRef.current = setInterval(() => {
        setCurrentTime((prev) => {
          if (prev >= 140) {
            return 0; // Wrap around sequence duration
          }
          return Number((prev + 0.1).toFixed(1));
        });
      }, 100);
    } else {
      if (timerRef.current) {
        clearInterval(timerRef.current);
      }
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [isPlaying]);

  const togglePlayPause = () => {
    setIsPlaying(!isPlaying);
    logToTerminal(`[TIMELINE] Playback ${!isPlaying ? "started" : "paused"} at ${currentTime}s`);
  };

  const handleScrub = (time: number) => {
    setCurrentTime(time);
    logToTerminal(`[TIMELINE] Seek playhead to ${time.toFixed(2)}s`);
  };

  // -------------------------------------------------------------
  // MEDIA UPLOAD & ADD TO TIMELINE
  // -------------------------------------------------------------
  const handleUploadMedia = async (fileData: { name: string; type: string; size: string }) => {
    logToTerminal(`[FILESYSTEM] Importing file: ${fileData.name} (${fileData.size})`);
    try {
      const res = await fetch("/api/assets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...fileData, duration: fileData.type === "video" ? 45 : 120 }),
      });
      const data = await res.json();
      if (data.success) {
        setAssets((prev) => [...prev, data.asset]);
        logToTerminal(`[SYSTEM] New asset registered under ID ${data.asset.id}`);
      }
    } catch (err) {
      // Local fallback if API unavailable
      const mockAsset: VideoAsset = {
        id: `asset-${Date.now()}`,
        name: fileData.name,
        type: fileData.type,
        duration: fileData.type === "video" ? 45 : 120,
        size: fileData.size,
        url: ""
      };
      setAssets((prev) => [...prev, mockAsset]);
    }
  };

  const handleAddAssetToTimeline = (asset: VideoAsset) => {
    const isVideo = asset.type === "video";
    const track = isVideo ? 1 : 2;
    const color = isVideo ? "#4f46e5" : "#f59e0b";

    const newClip: TimelineClip = {
      id: `clip-${Date.now()}`,
      assetId: asset.id,
      name: asset.name,
      type: isVideo ? "video" : "audio",
      start: Math.round(currentTime),
      duration: asset.duration || 15,
      track,
      color,
      volume: 1.0,
      scale: 100,
      opacity: 100,
      speed: 1.0
    } as any;

    setClips((prev) => [...prev, newClip]);
    logToTerminal(`[TIMELINE] Added clip "${asset.name}" to Track ${track} starting at ${newClip.start}s`);
  };

  // Delete clip from timeline
  const handleDeleteClip = (id: string) => {
    setClips((prev) => prev.filter((c) => c.id !== id));
    if (selectedClipId === id) setSelectedClipId(null);
    logToTerminal(`[TIMELINE] Deleted clip ID: ${id}`);
  };

  // -------------------------------------------------------------
  // AI COPILOT WORKFLOWS
  // -------------------------------------------------------------
  const triggerAIWorkflow = async (prompt: string) => {
    if (!prompt.trim()) return;
    setIsLoading(true);
    logToTerminal(`[COPILOT] Querying director model for: "${prompt}"`);

    // Temporarily set specialized agents to working
    updateAgentStatus("Director Agent", "working", "Analyzing request and calculating timeline impact");
    updateAgentStatus("Editor Agent", "working", "Verifying project clips metadata");

    try {
      // 1. Send query to chat endpoint
      const chatRes = await fetch("/api/ai/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt, history: chatHistory.slice(-5), provider })
      });
      const chatData = await chatRes.json();

      if (chatData.success) {
        setChatHistory((prev) => [
          ...prev,
          { role: "user", text: prompt },
          { role: "assistant", text: chatData.text, provider: chatData.provider }
        ]);
        logToTerminal(`[AI RESPONSE] Copilot responded via provider ${chatData.provider}`);
      }

      // 2. Fetch timeline plan for prompt
      const planRes = await fetch("/api/ai/generate-plan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt })
      });
      const planData = await planRes.json();
      if (planData.success) {
        setCurrentPlan(planData.plan);
        logToTerminal(`[TIMELINE PLAN] Calculated editing plan with ${planData.plan.actions.length} operational steps`);
      }

      updateAgentStatus("Director Agent", "done", "Finished action planning");
      updateAgentStatus("Editor Agent", "idle", "Awaiting confirmation to apply plan");

    } catch (err) {
      logToTerminal(`[ERROR] Failed to query AI copilot: ${err}`);
      updateAgentStatus("Director Agent", "error", "Connection error");
    } finally {
      setIsLoading(false);
    }
  };

  const handleExecutePlan = () => {
    if (!currentPlan) return;
    logToTerminal(`[EXECUTION ENGINE] Applying plan: "${currentPlan.summary}"`);
    
    // Simulate specialized agents performing active work
    updateAgentStatus("Editor Agent", "working", "Cutting timeline clips...");
    updateAgentStatus("Subtitle Agent", "working", "Rendering caption triggers...");
    updateAgentStatus("Colorist Agent", "working", "Applying cinematic grade...");

    setTimeout(() => {
      // Apply plan logic to local in-memory states
      let updatedClips = [...clips];
      let updatedSubs = [...subtitles];

      currentPlan.actions.forEach((action) => {
        if (action.type === "split") {
          // Find clip to split
          const target = updatedClips.find(c => c.id === action.targetClipId || c.type === "video");
          if (target) {
            logToTerminal(`[EFFECTS] Split clip "${target.name}" at ${action.timestamp}s`);
            target.duration = Math.max(5, action.timestamp - target.start);
          }
        } else if (action.type === "add_effect" || action.type === "crop_format") {
          logToTerminal(`[EFFECTS] Action executed: ${action.details}`);
        } else if (action.type === "add_subtitle") {
          const newSub: SubtitleItem = {
            id: `sub-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
            text: action.details.replace("Generate high-impact pop text: ", "").replace(/"/g, ""),
            start: action.timestamp,
            end: action.timestamp + (action.duration || 4.0)
          };
          updatedSubs.push(newSub);
          logToTerminal(`[SUBTITLE MCP] Injected subtitle overlay "${newSub.text}"`);
        } else if (action.type === "add_clip") {
          // Add a generated or referenced b-roll clip
          const newBroll: TimelineClip = {
            id: `clip-gen-${Date.now()}`,
            assetId: "asset-2",
            name: "AI Cinematic B-Roll Overlay",
            type: "video",
            start: action.timestamp,
            duration: action.duration || 8,
            track: 1,
            color: "#10b981"
          };
          updatedClips.push(newBroll);
          logToTerminal(`[TIMELINE MCP] Injected generated clip starting at ${newBroll.start}s`);
        }
      });

      setClips(updatedClips);
      setSubtitles(updatedSubs);
      setCurrentPlan(null);

      // Re-trigger color and audio engineers for finish alerts
      updateAgentStatus("Editor Agent", "done", "Timeline successfully updated");
      updateAgentStatus("Subtitle Agent", "done", "Caption timeline updated");
      updateAgentStatus("Colorist Agent", "done", "Professional Color correction applied");
      updateAgentStatus("Audio Engineer", "done", "Orchestrated backing audio tracks balanced");

      logToTerminal(`[SYSTEM] Plan applied perfectly. Sequence now holds ${updatedClips.length} tracks.`);
    }, 1500);
  };

  const handleGenerateVoiceover = async (text: string, voice: string) => {
    logToTerminal(`[SPEECH MCP] Preparing Voiceover Generation for: "${text.slice(0, 30)}..." with voice "${voice}"`);
    try {
      const res = await fetch("/api/ai/generate-audio", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt: text, voice })
      });
      const data = await res.json();
      if (data.success) {
        setAssets((prev) => [...prev, data.asset]);
        logToTerminal(`[SPEECH MCP] Successfully created voice clip "${data.asset.name}" and imported into media pool.`);
        return data.asset;
      }
    } catch (err) {
      logToTerminal(`[ERROR] Audio generation request failed: ${err}`);
    }
  };

  // -------------------------------------------------------------
  // IMAGE GEN WORKSPACE
  // -------------------------------------------------------------
  const handleGenerateImage = async () => {
    if (!imagePrompt.trim()) return;
    setIsGeneratingImg(true);
    logToTerminal(`[IMAGE MCP] Orchestrating vision generator for: "${imagePrompt}"`);
    try {
      const res = await fetch("/api/ai/generate-image", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt: imagePrompt, aspectRatio: imageAspectRatio })
      });
      const data = await res.json();
      if (data.success) {
        setGeneratedImages((prev) => [
          { url: data.imageUrl, prompt: imagePrompt, assetId: data.asset.id },
          ...prev
        ]);
        setAssets((prev) => [...prev, data.asset]);
        logToTerminal(`[IMAGE MCP] visual concept generated successfully: "${data.asset.name}" added to assets pool.`);
      }
    } catch (err) {
      logToTerminal(`[ERROR] Image generation failed: ${err}`);
    } finally {
      setIsGeneratingImg(false);
    }
  };

  // -------------------------------------------------------------
  // HELPER LOGS & AGENT UPDATES
  // -------------------------------------------------------------
  const logToTerminal = (message: string) => {
    const time = new Date().toTimeString().split(" ")[0];
    setTerminalLogs((prev) => [...prev, `[${time}] ${message}`]);
  };

  const updateAgentStatus = (agentName: string, status: "idle" | "working" | "done" | "error", msg: string) => {
    setAgentLogs((prev) =>
      prev.map((log) =>
        log.agentName === agentName
          ? { ...log, status, message: msg, timestamp: new Date().toTimeString().split(" ")[0] }
          : log
      )
    );
  };

  // Copy adapter code to clipboard
  const copyToClipboard = () => {
    navigator.clipboard.writeText(adapterCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
    logToTerminal(`[INTEROP] Copied universal sequence blueprint to clipboard`);
  };

  // Download code as file
  const downloadBlueprint = () => {
    const element = document.createElement("a");
    const file = new Blob([adapterCode], { type: "text/plain" });
    element.href = URL.createObjectURL(file);
    element.download = adapterFilename;
    document.body.appendChild(element);
    element.click();
    document.body.removeChild(element);
    logToTerminal(`[INTEROP] Downloaded universal sequence blueprint: ${adapterFilename}`);
  };

  // -------------------------------------------------------------
  // ACTIVE PREVIEW DISPLAY DETECTOR
  // -------------------------------------------------------------
  const activeClip = clips.find(c => currentTime >= c.start && currentTime <= (c.start + c.duration));
  const activeSub = subtitles.find(s => currentTime >= s.start && currentTime <= s.end);
  const activeAsset = activeClip ? assets.find(a => a.id === activeClip.assetId) : null;

  return (
    <div className="h-screen w-screen bg-[#0c0c0e] text-zinc-300 flex flex-col font-sans overflow-hidden">
      
      {/* 1. Header Navigation */}
      <WorkspaceHeader
        onRunPrompt={triggerAIWorkflow}
        aiActive={aiActive}
        onPlayPause={togglePlayPause}
        isPlaying={isPlaying}
        currentTime={currentTime}
        maxTime={maxTime}
      />

      {/* Sub-header Mode Selector Tabs */}
      <div className="h-10 border-b border-zinc-800 px-6 flex items-center justify-between bg-zinc-950/40">
        <nav className="flex gap-6 text-xs font-semibold text-zinc-500">
          <button
            onClick={() => setActiveTab("workspace")}
            className={`pb-2.5 transition-all outline-none flex items-center gap-1.5 ${activeTab === "workspace" ? "text-indigo-400 border-b-2 border-indigo-500 pt-1" : "hover:text-zinc-300"}`}
          >
            <Layers className="w-3.5 h-3.5" />
            WORKSPACE TIMELINE
          </button>
          <button
            onClick={() => setActiveTab("image-gen")}
            className={`pb-2.5 transition-all outline-none flex items-center gap-1.5 ${activeTab === "image-gen" ? "text-indigo-400 border-b-2 border-indigo-500 pt-1" : "hover:text-zinc-300"}`}
          >
            <ImageIcon className="w-3.5 h-3.5" />
            IMAGE WORKSPACE
          </button>
          <button
            onClick={() => setActiveTab("mcp-manager")}
            className={`pb-2.5 transition-all outline-none flex items-center gap-1.5 ${activeTab === "mcp-manager" ? "text-indigo-400 border-b-2 border-indigo-500 pt-1" : "hover:text-zinc-300"}`}
          >
            <Workflow className="w-3.5 h-3.5" />
            MCP SERVICES ({mcpServers.length})
          </button>
          <button
            onClick={() => setActiveTab("adapters")}
            className={`pb-2.5 transition-all outline-none flex items-center gap-1.5 ${activeTab === "adapters" ? "text-indigo-400 border-b-2 border-indigo-500 pt-1" : "hover:text-zinc-300"}`}
          >
            <ArrowRightLeft className="w-3.5 h-3.5" />
            EDITOR INTEROP
          </button>
          <button
            onClick={() => setActiveTab("plugins")}
            className={`pb-2.5 transition-all outline-none flex items-center gap-1.5 ${activeTab === "plugins" ? "text-indigo-400 border-b-2 border-indigo-500 pt-1" : "hover:text-zinc-300"}`}
          >
            <Compass className="w-3.5 h-3.5" />
            PLUGIN MARKETPLACE
          </button>
        </nav>

        {/* Model configuration widget */}
        <div className="flex items-center gap-3 bg-zinc-900/60 border border-zinc-800/80 px-3 py-1 rounded-md text-[10px] text-zinc-400 shadow-inner">
          <span className="flex items-center gap-1">
            <Cpu className="w-3 h-3 text-indigo-400" />
            PROVIDER:
          </span>
          <select
            value={provider}
            onChange={(e) => {
              setProvider(e.target.value as any);
              logToTerminal(`[AI MANAGER] Switched default reasoning model to: ${e.target.value === "gemini" ? "Google Gemini 3.5 Cloud" : "Local Gemma 3"}`);
            }}
            className="bg-transparent border-none text-zinc-200 outline-none cursor-pointer focus:ring-0 font-medium font-mono"
          >
            <option value="gemma" className="bg-zinc-950 text-zinc-200">Gemma 3 (Local via Ollama)</option>
            <option value="gemini" className="bg-zinc-950 text-zinc-200">Gemini 3.5 Flash (Cloud API)</option>
          </select>
        </div>
      </div>

      {/* 2. Main Content Container */}
      <main className="flex-1 grid grid-cols-1 lg:grid-cols-[280px_1fr_320px] overflow-hidden">
        
        {/* ========================================================= */}
        {/* LEFT COLUMN: Assets Panel / Context / Tab views */}
        {/* ========================================================= */}
        <aside className="border-r border-zinc-800 bg-zinc-950/20 flex flex-col overflow-hidden">
          {activeTab === "workspace" ? (
            <div className="flex flex-col h-full overflow-hidden">
              <div className="flex-1 overflow-y-auto">
                <MediaLibrary
                  assets={assets}
                  onAddAssetToTimeline={handleAddAssetToTimeline}
                  onUploadMedia={handleUploadMedia}
                  onGenerateVoiceover={handleGenerateVoiceover}
                />
              </div>

              {/* MCP Status indicator block inside Sidebar */}
              <div className="p-4 border-t border-zinc-800 bg-zinc-900/10">
                <div className="flex items-center justify-between mb-3">
                  <span className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest">Active MCP Services</span>
                  <span className="bg-emerald-500/10 text-emerald-400 text-[8px] font-mono px-1.5 py-0.5 rounded border border-emerald-500/15">
                    ● ALL ONLINE
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2 text-[10px]">
                  {mcpServers.slice(0, 6).map((server) => (
                    <div key={server.id} className="flex items-center gap-1.5 text-zinc-400">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 shadow shadow-emerald-500/40"></span>
                      <span className="truncate">{server.name}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <div className="p-4 flex-1 flex flex-col justify-center items-center text-center text-zinc-500 bg-zinc-950/40">
              <Compass className="w-8 h-8 text-indigo-500 mb-3 animate-pulse" />
              <p className="text-xs font-semibold text-zinc-300">Mode-specific layout</p>
              <p className="text-[10px] mt-1 text-zinc-500 max-w-[200px]">
                Please explore the center workspace area to interact with your selected tab utility.
              </p>
              <button
                onClick={() => setActiveTab("workspace")}
                className="mt-4 px-3 py-1.5 bg-zinc-900 text-zinc-300 border border-zinc-800 rounded-md text-[10px] font-medium hover:bg-zinc-800 transition-colors"
              >
                Return to Workspace
              </button>
            </div>
          )}
        </aside>

        {/* ========================================================= */}
        {/* CENTER COLUMN: Central preview, timeline, tab panel view */}
        {/* ========================================================= */}
        <section className="flex flex-col bg-black overflow-hidden border-r border-zinc-800">
          
          {activeTab === "workspace" && (
            <div className="flex-1 flex flex-col overflow-hidden">
              
              {/* Preview Window Panel */}
              <div className="flex-1 relative flex flex-col items-center justify-center bg-zinc-950/60 p-4 border-b border-zinc-800">
                <div className="w-full max-w-4xl aspect-video bg-zinc-950 rounded-xl shadow-2xl shadow-indigo-950/10 relative overflow-hidden flex flex-col items-center justify-center border border-zinc-800 group">
                  
                  {/* Dynamic Visual Content */}
                  {activeClip ? (
                    <div className="absolute inset-0 flex flex-col items-center justify-center bg-gradient-to-b from-zinc-900 to-zinc-950 text-center p-6">
                      {activeAsset?.url ? (
                        <img
                          src={activeAsset.url}
                          alt={activeAsset.name}
                          className="absolute inset-0 w-full h-full object-contain"
                        />
                      ) : (
                        <div className="flex flex-col items-center gap-3">
                          <div className="p-4 bg-indigo-500/10 text-indigo-400 rounded-full border border-indigo-500/20">
                            <Video className="w-10 h-10 text-indigo-400" />
                          </div>
                          <div>
                            <p className="text-sm font-semibold text-white truncate max-w-md">{activeClip.name}</p>
                            <p className="text-[10px] text-zinc-500 uppercase font-mono tracking-wider mt-1">
                              RENDERING SEQUENCE {activeClip.type === "video" ? "V1" : "A1"} • TRACK {activeClip.track}
                            </p>
                          </div>
                        </div>
                      )}
                      
                      {/* Audio simulation waves overlay on active video */}
                      {isPlaying && (
                        <div className="absolute bottom-6 left-6 right-6 flex items-end justify-center gap-0.5 h-8 opacity-40 pointer-events-none">
                          {audioWaves.map((h, i) => (
                            <div
                              key={i}
                              style={{ height: `${h}%` }}
                              className="w-1 bg-gradient-to-t from-indigo-500 to-purple-500 rounded-full transition-all duration-150"
                            />
                          ))}
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="text-zinc-600 text-xs flex flex-col items-center gap-2">
                      <HelpCircle className="w-10 h-10 text-zinc-800" />
                      <p className="font-serif italic text-zinc-600">No active video clip at playhead position</p>
                      <p className="text-[10px] text-zinc-700">Add assets to timeline tracks to preview media content</p>
                    </div>
                  )}

                  {/* Safearray boundary grids */}
                  <div className="absolute inset-6 border border-white/[0.02] pointer-events-none rounded-lg"></div>

                  {/* Active Subtitles display overlay */}
                  {activeSub && (
                    <div className="absolute bottom-10 left-1/2 -translate-x-1/2 bg-black/80 backdrop-blur border border-white/10 px-4 py-2 rounded-lg text-xs md:text-sm text-center font-medium max-w-lg shadow-xl text-white">
                      💬 {activeSub.text}
                    </div>
                  )}

                  {/* Watermark badge */}
                  <div className="absolute top-4 left-4 flex gap-2">
                    <div className="px-2.5 py-1 bg-black/80 backdrop-blur-md rounded-md text-[9px] border border-white/10 text-white font-mono tracking-wider flex items-center gap-1.5">
                      <span className={`w-1.5 h-1.5 rounded-full ${isPlaying ? "bg-red-500 animate-pulse" : "bg-zinc-500"}`}></span>
                      {isPlaying ? "PLAYING" : "PAUSED"}
                    </div>
                    {activeClip && (
                      <div className="px-2.5 py-1 bg-indigo-500/20 backdrop-blur-md rounded-md text-[9px] border border-indigo-500/30 text-indigo-400 font-mono tracking-wider">
                        LUT APPLIED // COLD CINEMATIC
                      </div>
                    )}
                  </div>

                  {/* Mini-Timecode Overlay */}
                  <div className="absolute bottom-4 right-4 bg-zinc-950/90 backdrop-blur border border-zinc-800 px-3 py-1 rounded-md text-[10px] text-zinc-300 font-mono">
                    FRAME: {Math.floor(currentTime * 30)}
                  </div>
                </div>
              </div>

              {/* Dynamic Action Plan Confirmation overlay panel */}
              {currentPlan && (
                <div className="bg-indigo-950/40 border-y border-indigo-500/30 px-6 py-3.5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 backdrop-blur-md">
                  <div className="flex items-start gap-3">
                    <div className="bg-indigo-500/20 p-2 rounded-lg text-indigo-400 border border-indigo-500/30 mt-0.5">
                      <Sparkles className="w-5 h-5" />
                    </div>
                    <div>
                      <h4 className="text-xs font-bold text-white uppercase tracking-wider">AI Director Plan Ready</h4>
                      <p className="text-[11px] text-indigo-200 mt-0.5">{currentPlan.summary}</p>
                      <div className="flex flex-wrap gap-1.5 mt-2">
                        {currentPlan.actions.map((act, idx) => (
                          <span key={idx} className="bg-indigo-900/40 border border-indigo-500/20 text-[9px] font-mono text-indigo-300 px-2 py-0.5 rounded">
                            {act.type}: {act.details.slice(0, 35)}...
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 w-full sm:w-auto">
                    <button
                      onClick={handleExecutePlan}
                      className="flex-1 sm:flex-none px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold rounded-lg shadow shadow-indigo-500/20 transition-all flex items-center justify-center gap-1.5"
                    >
                      <CheckCircle className="w-4 h-4" />
                      Apply AI Plan
                    </button>
                    <button
                      onClick={() => {
                        setCurrentPlan(null);
                        logToTerminal("[COPILOT] Cancelled active editing plan");
                      }}
                      className="px-3 py-2 bg-zinc-900 hover:bg-zinc-800 text-zinc-400 text-xs font-semibold rounded-lg border border-zinc-800 transition-all"
                    >
                      Discard
                    </button>
                  </div>
                </div>
              )}

              {/* Interactive Timeline Workspace Area */}
              <div className="h-[280px] bg-[#0c0c0e] border-t border-zinc-800 flex flex-col overflow-hidden select-none">
                {/* Timeline Header bar */}
                <div className="h-10 border-b border-zinc-900 flex items-center justify-between px-6 bg-zinc-950/80">
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] text-zinc-500 font-bold uppercase tracking-widest">
                      Universal Sequence • Master_V1
                    </span>
                    <span className="bg-zinc-800 text-zinc-400 text-[9px] font-mono px-1.5 py-0.5 rounded">
                      24 fps
                    </span>
                  </div>
                  
                  {/* Timeline quick action buttons */}
                  <div className="flex items-center gap-3">
                    <button
                      onClick={() => {
                        setClips([]);
                        setSubtitles([]);
                        logToTerminal("[SYSTEM] Cleared entire editing sequence");
                      }}
                      className="text-[10px] text-zinc-500 hover:text-red-400 transition-colors flex items-center gap-1"
                      title="Clear Timeline"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Clear Sequence
                    </button>
                    <button
                      onClick={() => {
                        // Quick test simulation split
                        const active = clips[0];
                        if (active) {
                          const splitPt = Math.floor(active.start + active.duration / 2);
                          const dur = active.duration;
                          active.duration = splitPt - active.start;
                          const secondHalf: TimelineClip = {
                            id: `clip-${Date.now()}`,
                            assetId: active.assetId,
                            name: `${active.name} (Split Part)`,
                            type: active.type,
                            start: splitPt,
                            duration: dur - active.duration,
                            track: active.track,
                            color: active.color
                          };
                          setClips((prev) => [...prev, secondHalf]);
                          logToTerminal(`[TIMELINE] Splitted clip at ${splitPt}s`);
                        }
                      }}
                      disabled={clips.length === 0}
                      className="bg-zinc-900 border border-zinc-800 hover:bg-zinc-800 text-zinc-300 px-2.5 py-1 rounded text-[10px] font-medium transition-colors"
                    >
                      Split Selected (S)
                    </button>
                  </div>
                </div>

                {/* Timeline Tracks viewport */}
                <div className="flex-1 overflow-y-auto relative bg-zinc-950 flex flex-col">
                  
                  {/* Vertical Playhead Scrubbing Bar overlay */}
                  <div
                    style={{ left: `${(currentTime / maxTime) * 100}%` }}
                    className="absolute top-0 bottom-0 w-[2px] bg-red-500 z-40 transition-all duration-75 pointer-events-none"
                  >
                    <div className="w-3 h-3 bg-red-500 rounded-full -ml-[5px] -mt-[1px] shadow-lg shadow-red-500/50"></div>
                  </div>

                  {/* Time ruler on top */}
                  <div
                    className="h-8 border-b border-zinc-900/60 bg-zinc-950/80 flex text-[9px] text-zinc-600 font-mono relative cursor-ew-resize select-none"
                    onClick={(e) => {
                      const rect = e.currentTarget.getBoundingClientRect();
                      const x = e.clientX - rect.left;
                      const pct = x / rect.width;
                      handleScrub(Number((pct * maxTime).toFixed(1)));
                    }}
                  >
                    {Array.from({ length: 11 }).map((_, idx) => {
                      const sec = Math.round((idx / 10) * maxTime);
                      const leftPct = (idx / 10) * 100;
                      return (
                        <div
                          key={idx}
                          style={{ left: `${leftPct}%` }}
                          className="absolute border-l border-zinc-800 h-full pt-1.5 pl-1"
                        >
                          {sec}s
                        </div>
                      );
                    })}
                  </div>

                  {/* Interactive Subtitles AI Track */}
                  <div className="flex h-10 border-b border-zinc-900/40 bg-indigo-950/5 relative group">
                    <div className="w-24 border-r border-zinc-900 bg-zinc-950/60 text-[9px] flex items-center px-3 font-semibold text-indigo-400 select-none z-10 flex-shrink-0">
                      CC • AI SUBTITLES
                    </div>
                    <div className="flex-1 relative overflow-hidden">
                      {subtitles.map((sub) => {
                        const startPct = (sub.start / maxTime) * 100;
                        const widthPct = ((sub.end - sub.start) / maxTime) * 100;
                        const isCurrentlyOn = currentTime >= sub.start && currentTime <= sub.end;
                        return (
                          <div
                            key={sub.id}
                            style={{ left: `${startPct}%`, width: `${widthPct}%` }}
                            onClick={() => handleScrub(sub.start)}
                            className={`absolute top-2 bottom-2 rounded px-2 text-[9px] truncate flex items-center font-medium cursor-pointer transition-all border ${isCurrentlyOn ? "bg-indigo-500 text-white border-indigo-400 shadow shadow-indigo-500/25 scale-[1.02]" : "bg-indigo-950/40 text-indigo-300 border-indigo-800/40 hover:bg-indigo-900/30"}`}
                            title={`Subtitle: "${sub.text}" (${sub.start}s - ${sub.end}s)`}
                          >
                            💬 {sub.text}
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Video track (V1) */}
                  <div className="flex h-16 border-b border-zinc-900/40 bg-zinc-900/5 relative">
                    <div className="w-24 border-r border-zinc-900 bg-zinc-950/60 text-[9px] flex items-center px-3 font-semibold text-zinc-400 select-none z-10 flex-shrink-0">
                      V1 • VIDEO LAYERS
                    </div>
                    <div className="flex-1 relative overflow-hidden">
                      {clips.filter((c) => c.type === "video").map((clip) => {
                        const startPct = (clip.start / maxTime) * 100;
                        const widthPct = (clip.duration / maxTime) * 100;
                        const isSelected = selectedClipId === clip.id;
                        return (
                          <div
                            key={clip.id}
                            style={{ left: `${startPct}%`, width: `${widthPct}%`, backgroundColor: `${clip.color}30`, borderColor: clip.color }}
                            onClick={() => {
                              setSelectedClipId(clip.id);
                              logToTerminal(`[TIMELINE] Selected video clip: ${clip.name}`);
                            }}
                            className={`absolute top-2.5 bottom-2.5 rounded border flex flex-col justify-center px-3 cursor-pointer transition-all ${isSelected ? "border-2 ring-1 ring-white/10 shadow-lg scale-[1.01]" : "hover:brightness-110"}`}
                          >
                            <p className="text-[10px] font-bold text-zinc-100 truncate">{clip.name}</p>
                            <p className="text-[8px] text-zinc-400">{clip.duration}s</p>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Audio track (A1) */}
                  <div className="flex h-14 border-b border-zinc-900/40 bg-zinc-900/5 relative">
                    <div className="w-24 border-r border-zinc-900 bg-zinc-950/60 text-[9px] flex items-center px-3 font-semibold text-zinc-400 select-none z-10 flex-shrink-0">
                      A1 • AUDIO TRACK
                    </div>
                    <div className="flex-1 relative overflow-hidden">
                      {clips.filter((c) => c.type === "audio").map((clip) => {
                        const startPct = (clip.start / maxTime) * 100;
                        const widthPct = (clip.duration / maxTime) * 100;
                        const isSelected = selectedClipId === clip.id;
                        return (
                          <div
                            key={clip.id}
                            style={{ left: `${startPct}%`, width: `${widthPct}%`, backgroundColor: `${clip.color}20`, borderColor: clip.color }}
                            onClick={() => {
                              setSelectedClipId(clip.id);
                              logToTerminal(`[TIMELINE] Selected audio clip: ${clip.name}`);
                            }}
                            className={`absolute top-2 bottom-2 rounded border flex items-center px-3 cursor-pointer transition-all ${isSelected ? "border-2 shadow-lg" : "hover:brightness-110"}`}
                          >
                            <Music className="w-3.5 h-3.5 text-amber-400 mr-2 flex-shrink-0" />
                            <div className="overflow-hidden flex-1">
                              <p className="text-[10px] font-bold text-zinc-200 truncate">{clip.name}</p>
                              {/* Audio waves visual vector line */}
                              <svg className="w-full h-3 mt-1 text-amber-500/40" preserveAspectRatio="none" viewBox="0 0 100 20">
                                <path d="M 0 10 Q 5 1, 10 18 T 20 10 T 30 2 T 40 15 T 50 10 T 60 18 T 70 5 T 80 15 T 90 2 T 100 10" fill="none" stroke="currentColor" strokeWidth="1.5" />
                              </svg>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                </div>
              </div>

            </div>
          )}

          {/* ========================================================= */}
          {/* TAB VIEW 2: Image Workspace */}
          {/* ========================================================= */}
          {activeTab === "image-gen" && (
            <div className="flex-1 flex flex-col overflow-y-auto p-6 bg-zinc-950/80">
              <div className="max-w-4xl mx-auto w-full space-y-6">
                
                {/* Header title */}
                <div className="flex items-center gap-2">
                  <div className="bg-indigo-600/10 p-2 rounded-lg text-indigo-400 border border-indigo-500/20">
                    <ImageIcon className="w-5 h-5" />
                  </div>
                  <div>
                    <h2 className="text-base font-bold text-white">AI Image Workspace</h2>
                    <p className="text-xs text-zinc-400">Generate professional thumbnails, storyboard scenes, and graphic elements using Gemini Image models.</p>
                  </div>
                </div>

                {/* Generator controls */}
                <div className="bg-zinc-900/50 rounded-xl p-5 border border-zinc-800 space-y-4">
                  <div className="flex flex-col gap-2">
                    <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider">Concept / Scene Prompt</label>
                    <textarea
                      value={imagePrompt}
                      onChange={(e) => setImagePrompt(e.target.value)}
                      placeholder="e.g., 'A vibrant high-contrast podcast thumbnail featuring neon audio wave graphics, cinematic lighting'"
                      className="w-full h-20 bg-zinc-950 border border-zinc-800 rounded-lg p-3 text-xs text-slate-100 placeholder-zinc-500 focus:border-indigo-500 outline-none resize-none transition-all"
                    />
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider block">Aspect Ratio</span>
                      <div className="flex gap-2">
                        {["16:9", "9:16", "1:1"].map((ratio) => (
                          <button
                            key={ratio}
                            onClick={() => setImageAspectRatio(ratio)}
                            className={`flex-1 py-1.5 rounded-lg border text-xs font-semibold transition-all ${imageAspectRatio === ratio ? "bg-indigo-600 border-indigo-500 text-white" : "bg-zinc-950 border-zinc-800 text-zinc-400 hover:text-zinc-200"}`}
                          >
                            {ratio}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="flex items-end">
                      <button
                        onClick={handleGenerateImage}
                        disabled={isGeneratingImg || !imagePrompt.trim()}
                        className="w-full py-2 bg-indigo-600 hover:bg-indigo-500 disabled:bg-zinc-800 disabled:text-zinc-500 text-white font-bold rounded-lg shadow-lg shadow-indigo-500/10 transition-all flex items-center justify-center gap-2"
                      >
                        <Sparkles className="w-4 h-4 animate-pulse" />
                        {isGeneratingImg ? "Generating via Gemini Engine..." : "Generate AI Visual Concept"}
                      </button>
                    </div>
                  </div>
                </div>

                {/* Grid of generated concepts */}
                <div className="space-y-3">
                  <h3 className="text-xs font-bold text-zinc-400 uppercase tracking-widest">Visual Asset History</h3>
                  {generatedImages.length === 0 ? (
                    <div className="text-center py-10 border border-dashed border-zinc-800 rounded-xl text-zinc-500 text-xs">
                      No visuals generated yet. Type a prompt above to create thumbnails or references.
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {generatedImages.map((img, idx) => (
                        <div key={idx} className="bg-zinc-900 border border-zinc-800 rounded-xl p-3 flex flex-col gap-3 group overflow-hidden">
                          <div className="aspect-video bg-black rounded-lg overflow-hidden border border-zinc-800 relative">
                            <img src={img.url} alt={img.prompt} className="w-full h-full object-cover" />
                            <div className="absolute top-2 right-2 flex gap-1">
                              <span className="bg-black/80 backdrop-blur text-[8px] font-mono font-bold text-emerald-400 px-1.5 py-0.5 rounded-md border border-emerald-500/20">
                                16:9
                              </span>
                            </div>
                          </div>
                          <div>
                            <p className="text-[10px] text-zinc-400 line-clamp-2 italic">"{img.prompt}"</p>
                            <div className="flex gap-2 mt-2.5">
                              <button
                                onClick={() => {
                                  const targetAsset = assets.find(a => a.id === img.assetId);
                                  if (targetAsset) {
                                    handleAddAssetToTimeline(targetAsset);
                                  }
                                }}
                                className="flex-1 py-1 bg-indigo-600 hover:bg-indigo-500 text-white text-[10px] font-bold rounded"
                              >
                                Insert into Timeline
                              </button>
                              <a
                                href={img.url}
                                download="generated_thumbnail.png"
                                className="px-2 py-1 bg-zinc-800 hover:bg-zinc-700 text-zinc-300 rounded flex items-center justify-center text-[10px]"
                                title="Download image asset"
                              >
                                <Download className="w-3.5 h-3.5" />
                              </a>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

              </div>
            </div>
          )}

          {/* ========================================================= */}
          {/* TAB VIEW 3: MCP Services Manager */}
          {/* ========================================================= */}
          {activeTab === "mcp-manager" && (
            <div className="flex-1 flex flex-col overflow-y-auto p-6 bg-zinc-950/80">
              <div className="max-w-4xl mx-auto w-full space-y-6">
                
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-base font-bold text-white flex items-center gap-1.5">
                      <Workflow className="w-5 h-5 text-indigo-400" />
                      Model Context Protocol (MCP) Dashboard
                    </h2>
                    <p className="text-xs text-zinc-400">Manage specialized orchestration micro-servers executing advanced localized capabilities.</p>
                  </div>
                  <button
                    onClick={() => {
                      logToTerminal("[MCP] Checking server connections...");
                      refreshData();
                    }}
                    className="p-1.5 bg-zinc-900 border border-zinc-800 hover:bg-zinc-800 rounded-md text-zinc-300 transition-colors"
                  >
                    <RefreshCw className="w-4 h-4" />
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {mcpServers.map((server) => (
                    <div key={server.id} className="bg-zinc-900 border border-zinc-800 rounded-xl p-4 flex flex-col justify-between hover:border-zinc-700 transition-colors">
                      <div>
                        <div className="flex items-center justify-between">
                          <h3 className="text-xs font-bold text-white uppercase tracking-wider">{server.name}</h3>
                          <span className="bg-emerald-500/15 text-emerald-400 text-[8px] font-bold px-2 py-0.5 rounded border border-emerald-500/20">
                            {server.status}
                          </span>
                        </div>
                        <p className="text-[11px] text-zinc-400 mt-2.5">
                          Exposes {server.tools.length} system tools directly to Gemma 3 model.
                        </p>
                        
                        <div className="flex flex-wrap gap-1 mt-3">
                          {server.tools.map((tool, index) => (
                            <span key={index} className="bg-zinc-950 border border-zinc-800 text-[8px] text-zinc-400 font-mono px-1.5 py-0.5 rounded">
                              {tool}()
                            </span>
                          ))}
                        </div>
                      </div>

                      <div className="mt-4 pt-3 border-t border-zinc-800 flex justify-end">
                        <button
                          onClick={() => {
                            logToTerminal(`[MCP] Simulated diagnostic call to ${server.name}::${server.tools[0]}() succeeded`);
                            alert(`Diagnostic test successful on ${server.name}. Connection latency: 4ms.`);
                          }}
                          className="text-[10px] text-indigo-400 font-bold hover:text-indigo-300"
                        >
                          Trigger Diagnostic Test
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

              </div>
            </div>
          )}

          {/* ========================================================= */}
          {/* TAB VIEW 4: Interoperability Adapters */}
          {/* ========================================================= */}
          {activeTab === "adapters" && (
            <div className="flex-1 flex flex-col overflow-y-auto p-6 bg-zinc-950/80">
              <div className="max-w-4xl mx-auto w-full space-y-6">
                
                <div>
                  <h2 className="text-base font-bold text-white flex items-center gap-2">
                    <ArrowRightLeft className="w-5 h-5 text-indigo-400" />
                    Professional Editor Interoperability
                  </h2>
                  <p className="text-xs text-zinc-400">
                    VID-ED X maintains an editor-independent Universal Timeline. Sync your active edit to professional suites instantly.
                  </p>
                </div>

                {/* Formats select */}
                <div className="flex bg-zinc-900 border border-zinc-800 rounded-xl p-1 text-xs">
                  {(["premiere", "openshot", "clipchamp"] as const).map((fmt) => (
                    <button
                      key={fmt}
                      onClick={() => setAdapterFormat(fmt)}
                      className={`flex-1 py-2 rounded-lg font-bold uppercase tracking-wider transition-all ${adapterFormat === fmt ? "bg-indigo-600 text-white" : "text-zinc-400 hover:text-zinc-200"}`}
                    >
                      {fmt === "premiere" ? "Adobe Premiere (XML)" : fmt === "openshot" ? "OpenShot (JSON)" : "Microsoft Clipchamp (JSON)"}
                    </button>
                  ))}
                </div>

                {/* Code display pane */}
                <div className="bg-zinc-950 border border-zinc-800 rounded-xl p-4 flex flex-col gap-3">
                  <div className="flex items-center justify-between border-b border-zinc-800/80 pb-3">
                    <div className="flex items-center gap-2">
                      <FileCode className="w-4 h-4 text-indigo-400" />
                      <span className="text-xs font-mono text-zinc-300">{adapterFilename}</span>
                    </div>
                    <div className="flex gap-2">
                      <button
                        onClick={copyToClipboard}
                        className="px-2.5 py-1 bg-zinc-900 hover:bg-zinc-800 text-zinc-300 border border-zinc-800 rounded text-[10px] font-semibold flex items-center gap-1 transition-all"
                      >
                        <Copy className="w-3 h-3" />
                        {copied ? "Copied!" : "Copy Code"}
                      </button>
                      <button
                        onClick={downloadBlueprint}
                        className="px-2.5 py-1 bg-indigo-600 hover:bg-indigo-500 text-white rounded text-[10px] font-semibold flex items-center gap-1 transition-all"
                      >
                        <Download className="w-3 h-3" />
                        Download File
                      </button>
                    </div>
                  </div>

                  <pre className="text-[10px] font-mono text-zinc-400 bg-black/50 p-4 rounded-lg overflow-x-auto max-h-[300px] leading-relaxed">
                    {adapterCode || "Generating timeline interop mapping..."}
                  </pre>
                </div>

              </div>
            </div>
          )}

          {/* ========================================================= */}
          {/* TAB VIEW 5: Plugin Marketplace */}
          {/* ========================================================= */}
          {activeTab === "plugins" && (
            <div className="flex-1 flex flex-col overflow-y-auto p-6 bg-zinc-950/80">
              <div className="max-w-4xl mx-auto w-full space-y-6">
                
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div>
                    <h2 className="text-base font-bold text-white flex items-center gap-2">
                      <Compass className="w-5 h-5 text-indigo-400" />
                      Creative AI Plugin Marketplace
                    </h2>
                    <p className="text-xs text-zinc-400">Extend your timeline and audio assets with sandboxed native creative modules.</p>
                  </div>

                  {/* Plugin Search Bar */}
                  <input
                    type="text"
                    value={pluginSearch}
                    onChange={(e) => setPluginSearch(e.target.value)}
                    placeholder="Search transition plugins, AI voices, templates..."
                    className="bg-zinc-900 border border-zinc-800 rounded-lg px-4 py-1.5 text-xs text-zinc-200 outline-none focus:border-indigo-500 max-w-xs"
                  />
                </div>

                {/* Plugin Items list */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {plugins
                    .filter(p => p.name.toLowerCase().includes(pluginSearch.toLowerCase()))
                    .map((plug) => {
                      const isInstalled = installedPluginIds.includes(plug.id);
                      return (
                        <div key={plug.id} className="bg-zinc-900 border border-zinc-800 rounded-xl p-4 flex flex-col justify-between hover:border-zinc-700 transition-colors">
                          <div>
                            <div className="flex items-center justify-between">
                              <span className="bg-zinc-950 border border-zinc-800 text-[8px] font-bold text-indigo-400 px-2 py-0.5 rounded">
                                {plug.category}
                              </span>
                              <span className="text-[10px] text-zinc-500">{plug.installs} installs</span>
                            </div>
                            <h3 className="text-xs font-bold text-white mt-2.5">{plug.name}</h3>
                            <p className="text-[10px] text-zinc-500 mt-1">By {plug.developer} • Rating: ⭐ {plug.rating}</p>
                          </div>

                          <div className="mt-4 pt-3 border-t border-zinc-800 flex items-center justify-between">
                            <span className="text-xs font-mono font-bold text-indigo-300">{plug.price}</span>
                            <button
                              onClick={() => {
                                if (isInstalled) {
                                  setInstalledPluginIds(prev => prev.filter(id => id !== plug.id));
                                  logToTerminal(`[SYSTEM] Uninstalled plugin: ${plug.name}`);
                                } else {
                                  setInstalledPluginIds(prev => [...prev, plug.id]);
                                  logToTerminal(`[SYSTEM] Installed plugin: ${plug.name}`);
                                }
                              }}
                              className={`px-3 py-1 text-[10px] font-bold rounded transition-all ${isInstalled ? "bg-zinc-800 hover:bg-zinc-750 text-zinc-400" : "bg-indigo-600 hover:bg-indigo-500 text-white"}`}
                            >
                              {isInstalled ? "Uninstall" : "Install Plugin"}
                            </button>
                          </div>
                        </div>
                      );
                    })}
                </div>

              </div>
            </div>
          )}

          {/* AI Persistent Command Prompt bar (Universal baseline) */}
          <div className="px-4 py-2 border-t border-zinc-800 bg-zinc-950/80">
            <div className="relative">
              <input
                type="text"
                placeholder="Talk to Director Agent: 'Remove silent intervals', 'Apply professional grade', 'Generate a cinematic short'..."
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    triggerAIWorkflow(chatInput);
                    setChatInput("");
                  }
                }}
                className="w-full bg-zinc-900/50 border border-zinc-800 rounded-lg py-2.5 pl-10 pr-12 text-xs focus:outline-none focus:border-indigo-500 transition-colors placeholder:text-zinc-600 text-zinc-100"
              />
              <div className="absolute left-3 top-1/2 -translate-y-1/2">
                <div className="w-5 h-5 bg-gradient-to-tr from-indigo-600 to-purple-600 rounded-full blur-[2px] opacity-80"></div>
                <div className="absolute inset-0 flex items-center justify-center text-white text-[9px] font-bold">✦</div>
              </div>
              <button
                onClick={() => {
                  triggerAIWorkflow(chatInput);
                  setChatInput("");
                }}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 bg-indigo-600 hover:bg-indigo-500 text-white p-1 rounded-md"
              >
                <Send className="w-3 h-3" />
              </button>
            </div>
          </div>
        </section>

        {/* ========================================================= */}
        {/* RIGHT COLUMN: AI Copilot Chat, specialized Agents, Inspector */}
        {/* ========================================================= */}
        <aside className="border-l border-zinc-800 flex flex-col bg-zinc-950/40 overflow-hidden">
          
          {/* Top Panel: Agent Intelligence Chat Log */}
          <div className="flex-1 flex flex-col overflow-hidden">
            <div className="p-4 border-b border-zinc-800/80 bg-zinc-900/10 flex items-center justify-between">
              <span className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest">AI Director Intelligence</span>
              <span className="px-2 py-0.5 bg-indigo-900/30 rounded text-[9px] font-mono text-indigo-400 border border-indigo-500/20">
                ACTIVE
              </span>
            </div>

            {/* Conversation list */}
            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {chatHistory.map((chat, idx) => (
                <div
                  key={idx}
                  className={`p-3 rounded-lg border text-xs leading-relaxed max-w-[95%] ${chat.role === "user" ? "bg-zinc-900 border-zinc-800/60 ml-auto" : "bg-indigo-950/20 border-indigo-500/20 mr-auto"}`}
                >
                  <div className="flex items-center justify-between gap-1 mb-1.5">
                    <span className={`text-[9px] font-bold uppercase tracking-wider ${chat.role === "user" ? "text-zinc-400" : "text-indigo-400"}`}>
                      {chat.role === "user" ? "User" : "Director Agent"}
                    </span>
                    {chat.provider && (
                      <span className="text-[8px] font-mono text-zinc-500">{chat.provider}</span>
                    )}
                  </div>
                  <p className="text-zinc-200 whitespace-pre-line">{chat.text}</p>
                </div>
              ))}
              {isLoading && (
                <div className="p-3 bg-zinc-900 border border-zinc-800 rounded-lg text-xs mr-auto animate-pulse flex items-center gap-2">
                  <div className="w-2 h-2 rounded-full bg-indigo-500 animate-ping"></div>
                  <span className="text-zinc-400 font-mono text-[10px]">AI Model is contemplating execution plan...</span>
                </div>
              )}
            </div>

            {/* Specialized agent list sub-tab */}
            <div className="p-4 border-t border-zinc-800 bg-zinc-950/60 space-y-2.5 max-h-[160px] overflow-y-auto">
              <div className="text-[10px] text-zinc-500 uppercase font-bold tracking-widest">Specialized Agent Nodes</div>
              
              {agentLogs.map((log, idx) => (
                <div key={idx} className="flex items-center justify-between p-2 rounded bg-zinc-900/30 border border-zinc-800/50 text-[10px]">
                  <div className="flex items-center gap-1.5">
                    <Bot className={`w-3.5 h-3.5 ${log.color}`} />
                    <span className="font-semibold text-zinc-300">{log.agentName}</span>
                  </div>
                  <span className={`font-mono text-[9px] px-1.5 py-0.2 rounded-full ${log.status === "working" ? "bg-amber-500/10 text-amber-400" : log.status === "done" ? "bg-emerald-500/10 text-emerald-400" : "bg-zinc-800 text-zinc-500"}`}>
                    {log.status.toUpperCase()}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Properties Inspector Panel */}
          <div className="p-4 border-t border-zinc-800 bg-zinc-950">
            <div className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest mb-3 flex items-center gap-1.5">
              <Sliders className="w-3.5 h-3.5 text-zinc-400" />
              Clip Properties Inspector
            </div>
            
            {selectedClipId ? (
              (() => {
                const selectedClip = clips.find(c => c.id === selectedClipId);
                if (!selectedClip) {
                  return <div className="text-[10px] text-zinc-500 italic py-3">Clip no longer present on timeline.</div>;
                }
                return (
                  <div className="space-y-3.5 text-xs">
                    <div className="bg-zinc-900/60 p-2.5 rounded-lg border border-zinc-800/80 mb-2">
                      <div className="text-[9px] text-zinc-500 uppercase font-bold">Active Selection</div>
                      <div className="font-semibold text-zinc-200 truncate mt-0.5">{selectedClip.name}</div>
                      <div className="text-[9px] text-zinc-500 mt-0.5 font-mono">ID: {selectedClip.id.slice(0, 10)}...</div>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <div className="text-[9px] text-zinc-500 uppercase mb-1">Start Time</div>
                        <div className="text-xs text-white font-mono bg-zinc-900 px-2 py-1 rounded border border-zinc-850">
                          {selectedClip.start}s
                        </div>
                      </div>
                      <div>
                        <div className="text-[9px] text-zinc-500 uppercase mb-1">Duration</div>
                        <div className="text-xs text-white font-mono bg-zinc-900 px-2 py-1 rounded border border-zinc-850">
                          {selectedClip.duration}s
                        </div>
                      </div>
                    </div>

                    {/* Scale Property */}
                    <div className="space-y-1">
                      <div className="flex justify-between text-[9px] text-zinc-500 uppercase">
                        <span>Scale</span>
                        <span className="text-zinc-300">100%</span>
                      </div>
                      <div className="h-1 bg-zinc-900 rounded-full overflow-hidden">
                        <div className="w-[100%] h-full bg-indigo-600"></div>
                      </div>
                    </div>

                    {/* Volume Property */}
                    <div className="space-y-1">
                      <div className="flex justify-between text-[9px] text-zinc-500 uppercase">
                        <span>Opacity</span>
                        <span className="text-zinc-300">100%</span>
                      </div>
                      <div className="h-1 bg-zinc-900 rounded-full overflow-hidden">
                        <div className="w-[100%] h-full bg-indigo-600"></div>
                      </div>
                    </div>

                    <div className="flex gap-2 pt-2">
                      <button
                        onClick={() => handleDeleteClip(selectedClip.id)}
                        className="w-full py-1.5 bg-red-950 hover:bg-red-900 text-red-200 text-[10px] font-bold rounded-lg border border-red-500/20 transition-all flex items-center justify-center gap-1"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        Remove Clip
                      </button>
                    </div>
                  </div>
                );
              })()
            ) : (
              <div className="text-[10px] text-zinc-500 italic py-6 text-center border border-dashed border-zinc-900 rounded-lg">
                Select any timeline clip to inspect properties.
              </div>
            )}
          </div>
        </aside>
      </main>

      {/* 3. Bottom Status Bar & collapsible console logs */}
      <footer className="h-7 border-t border-zinc-800 px-6 flex items-center justify-between bg-zinc-950 text-[10px] text-zinc-500 flex-shrink-0">
        <div className="flex gap-6 items-center">
          <span className="flex items-center gap-1">
            <Activity className="w-3.5 h-3.5 text-zinc-600" />
            GPU: <strong className="text-zinc-400">NVIDIA RTX 4090</strong> (8.2GB Used)
          </span>
          <span className="hidden md:inline text-indigo-400/80 animate-pulse">
            ⚡ Ready // Active AI Copilot waiting...
          </span>
        </div>
        
        <div className="flex gap-6 items-center">
          <span>DISK: 2.4 TB Free</span>
          <div className="flex items-center gap-1.5 text-zinc-400 border-l border-zinc-800 pl-4">
            <Terminal className="w-3.5 h-3.5" />
            CONSOLE ACTIVE
          </div>
        </div>
      </footer>
    </div>
  );
}
