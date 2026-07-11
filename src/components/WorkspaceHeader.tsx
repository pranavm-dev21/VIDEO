import React, { useState } from "react";
import { Sparkles, Play, Pause, Cpu, Send, CheckCircle, Video, Terminal } from "lucide-react";
import { motion } from "motion/react";

interface WorkspaceHeaderProps {
  onRunPrompt: (prompt: string) => void;
  aiActive: boolean;
  onPlayPause: () => void;
  isPlaying: boolean;
  currentTime: number;
  maxTime: number;
}

export default function WorkspaceHeader({
  onRunPrompt,
  aiActive,
  onPlayPause,
  isPlaying,
  currentTime,
  maxTime,
}: WorkspaceHeaderProps) {
  const [promptInput, setPromptInput] = useState("");

  const formatTime = (secs: number) => {
    const minutes = Math.floor(secs / 60);
    const seconds = Math.floor(secs % 60);
    const ms = Math.floor((secs % 1) * 100);
    return `${minutes.toString().padStart(2, "0")}:${seconds.toString().padStart(2, "0")}.${ms.toString().padStart(2, "0")}`;
  };

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!promptInput.trim()) return;
    onRunPrompt(promptInput);
    setPromptInput("");
  };

  const samplePrompts = [
    "Remove awkward pauses",
    "Make cinematic",
    "MrBeast style",
    "Generate subtitles",
    "Slice into five Shorts",
  ];

  return (
    <header className="bg-slate-950/80 border-b border-slate-800 backdrop-blur-md px-6 py-4 flex flex-col md:flex-row md:items-center justify-between gap-4 sticky top-0 z-50">
      {/* Brand Logo & Title */}
      <div className="flex items-center gap-3">
        <div className="bg-indigo-600 p-2 rounded-lg shadow-lg shadow-indigo-500/20 flex items-center justify-center">
          <Video className="w-6 h-6 text-white" />
        </div>
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-bold font-sans tracking-tight text-white">VID-ED X</h1>
            <span className="bg-indigo-500/10 text-indigo-400 text-xs px-2 py-0.5 rounded border border-indigo-500/20 font-mono">
              AI-NATIVE
            </span>
          </div>
          <p className="text-xs text-slate-400">Universal Video Orchestration Engine</p>
        </div>
      </div>

      {/* AI Command Bar (Centerpiece) */}
      <div className="flex-1 max-w-2xl mx-auto w-full">
        <form onSubmit={handleSend} className="relative flex items-center">
          <div className="absolute left-3.5 text-slate-400 flex items-center pointer-events-none">
            <Sparkles className="w-5 h-5 text-indigo-400 animate-pulse" />
          </div>
          <input
            type="text"
            value={promptInput}
            onChange={(e) => setPromptInput(e.target.value)}
            placeholder="Instruct the AI: 'Make this cinematic', 'Remove awkward pauses', 'Create a thumbnail'..."
            className="w-full bg-slate-900 border border-slate-800 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 rounded-full pl-11 pr-24 py-2.5 text-sm text-slate-100 placeholder-slate-400 outline-none transition-all"
          />
          <div className="absolute right-2 flex items-center gap-2">
            <button
              type="submit"
              className="bg-indigo-600 hover:bg-indigo-500 text-white p-1.5 rounded-full shadow-lg transition-colors"
              title="Execute AI workflow"
            >
              <Send className="w-4 h-4" />
            </button>
          </div>
        </form>

        {/* Quick Suggestion Prompts */}
        <div className="flex flex-wrap gap-1.5 mt-2 overflow-x-auto pb-0.5 max-h-8">
          {samplePrompts.map((p, idx) => (
            <button
              key={idx}
              onClick={() => setPromptInput(p)}
              className="text-[10px] font-medium bg-slate-900 hover:bg-slate-800 text-slate-300 px-2.5 py-0.5 rounded-full border border-slate-800 transition-colors whitespace-nowrap"
            >
              ⚡ {p}
            </button>
          ))}
        </div>
      </div>

      {/* Editor Controls & Status Indicators */}
      <div className="flex items-center gap-4 justify-between md:justify-end">
        {/* Playback time display */}
        <div className="flex items-center gap-3 bg-slate-900 border border-slate-800 px-4 py-2 rounded-lg font-mono text-sm shadow-inner text-slate-300">
          <button
            onClick={onPlayPause}
            className={`p-1 rounded transition-colors ${isPlaying ? "text-amber-400 bg-amber-500/10" : "text-indigo-400 bg-indigo-500/10 hover:bg-indigo-500/20"}`}
          >
            {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
          </button>
          <div className="flex items-baseline gap-1">
            <span className="text-white font-medium">{formatTime(currentTime)}</span>
            <span className="text-slate-500 text-xs">/ {formatTime(maxTime)}</span>
          </div>
        </div>

        {/* AI Backend Connection Status */}
        <div className="flex items-center gap-2">
          {aiActive ? (
            <div className="flex items-center gap-1.5 bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 px-2.5 py-1.5 rounded-lg text-xs font-medium">
              <CheckCircle className="w-3.5 h-3.5 text-emerald-400" />
              <span className="hidden sm:inline">Gemini Online</span>
            </div>
          ) : (
            <div className="flex items-center gap-1.5 bg-amber-500/10 text-amber-400 border border-amber-500/20 px-2.5 py-1.5 rounded-lg text-xs font-medium">
              <Cpu className="w-3.5 h-3.5 text-amber-400" />
              <span className="hidden sm:inline">Local Gemma Active</span>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
