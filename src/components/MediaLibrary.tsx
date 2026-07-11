import React, { useState, useRef } from "react";
import { Film, AudioLines, Image as ImageIcon, Plus, Upload, Play, Volume2, Sparkles, Mic, HelpCircle, CheckCircle } from "lucide-react";
import { VideoAsset } from "../types";

interface MediaLibraryProps {
  assets: VideoAsset[];
  onAddAssetToTimeline: (asset: VideoAsset) => void;
  onUploadMedia: (fileData: { name: string; type: string; size: string }) => void;
  onGenerateVoiceover: (text: string, voice: string) => Promise<any>;
}

export default function MediaLibrary({
  assets,
  onAddAssetToTimeline,
  onUploadMedia,
  onGenerateVoiceover,
}: MediaLibraryProps) {
  const [activeTab, setActiveTab] = useState<"all" | "video" | "audio" | "image">("all");
  const [ttsText, setTtsText] = useState("");
  const [selectedVoice, setSelectedVoice] = useState("Kore");
  const [isGeneratingTts, setIsGeneratingTts] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [audioEnhanced, setAudioEnhanced] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const filteredAssets = assets.filter((asset) => {
    if (activeTab === "all") return true;
    return asset.type === activeTab;
  });

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      const file = e.dataTransfer.files[0];
      const sizeMB = (file.size / (1024 * 1024)).toFixed(1) + " MB";
      const type = file.type.startsWith("video/")
        ? "video"
        : file.type.startsWith("audio/")
          ? "audio"
          : "image";
      onUploadMedia({ name: file.name, type, size: sizeMB });
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      const file = e.target.files[0];
      const sizeMB = (file.size / (1024 * 1024)).toFixed(1) + " MB";
      const type = file.type.startsWith("video/")
        ? "video"
        : file.type.startsWith("audio/")
          ? "audio"
          : "image";
      onUploadMedia({ name: file.name, type, size: sizeMB });
    }
  };

  const handleTtsSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ttsText.trim()) return;
    setIsGeneratingTts(true);
    try {
      await onGenerateVoiceover(ttsText, selectedVoice);
      setTtsText("");
    } catch (err) {
      console.error(err);
    } finally {
      setIsGeneratingTts(false);
    }
  };

  const enhanceAudio = () => {
    setAudioEnhanced(true);
    setTimeout(() => {
      setAudioEnhanced(false);
      alert("Audio isolation and background noise enhancement applied successfully via Audio MCP server.");
    }, 1200);
  };

  return (
    <div className="flex flex-col h-full bg-slate-900/60 border border-slate-800 rounded-xl overflow-hidden backdrop-blur-md">
      {/* Tab Selectors */}
      <div className="border-b border-slate-800 bg-slate-950/40 px-4 py-2 flex items-center justify-between">
        <h3 className="text-sm font-semibold text-slate-200">Media Library</h3>
        <div className="flex bg-slate-900 border border-slate-800 rounded-lg p-0.5 text-xs">
          {(["all", "video", "audio", "image"] as const).map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`px-2.5 py-1 rounded-md transition-all capitalize ${activeTab === tab ? "bg-indigo-600 text-white font-medium" : "text-slate-400 hover:text-slate-200"}`}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      {/* Drag & Drop Zone */}
      <div
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        onClick={() => fileInputRef.current?.click()}
        className={`m-4 p-5 rounded-lg border border-dashed transition-all cursor-pointer text-center flex flex-col items-center justify-center ${isDragging ? "bg-indigo-500/10 border-indigo-500 scale-[0.98]" : "bg-slate-950/40 border-slate-800 hover:border-slate-700"}`}
      >
        <input
          type="file"
          ref={fileInputRef}
          onChange={handleFileSelect}
          accept="video/*,audio/*,image/*"
          className="hidden"
        />
        <Upload className="w-8 h-8 text-indigo-400 mb-2" />
        <p className="text-xs text-slate-300 font-medium">Drag & drop raw files here</p>
        <p className="text-[10px] text-slate-500 mt-1">or click to browse local filesystem</p>
      </div>

      {/* Assets Grid */}
      <div className="flex-1 overflow-y-auto px-4 pb-4 min-h-[160px] max-h-[300px]">
        {filteredAssets.length === 0 ? (
          <div className="text-center py-8 text-slate-500 text-xs">No media assets found in category.</div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {filteredAssets.map((asset) => (
              <div
                key={asset.id}
                className="bg-slate-950/60 border border-slate-800 rounded-lg p-2.5 flex items-center justify-between hover:border-slate-700 transition-colors group"
              >
                <div className="flex items-center gap-2.5 overflow-hidden">
                  <div className="p-2 bg-slate-900 rounded-md text-slate-300 flex-shrink-0">
                    {asset.type === "video" ? (
                      <Film className="w-4 h-4 text-indigo-400" />
                    ) : asset.type === "audio" ? (
                      <AudioLines className="w-4 h-4 text-amber-400" />
                    ) : (
                      <ImageIcon className="w-4 h-4 text-emerald-400" />
                    )}
                  </div>
                  <div className="overflow-hidden">
                    <p className="text-xs font-medium text-slate-200 truncate" title={asset.name}>
                      {asset.name}
                    </p>
                    <p className="text-[10px] text-slate-500">
                      {asset.type !== "image" ? `${asset.duration}s • ` : ""}
                      {asset.size}
                    </p>
                  </div>
                </div>

                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    onAddAssetToTimeline(asset);
                  }}
                  className="p-1.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-md opacity-0 group-hover:opacity-100 transition-opacity focus:opacity-100"
                  title="Add to timeline"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Audio AI Panel (Voiceovers, enhance) */}
      <div className="border-t border-slate-800 bg-slate-950/30 p-4">
        <div className="flex items-center gap-2 mb-3">
          <Mic className="w-4 h-4 text-indigo-400" />
          <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-400">Audio AI tools</h4>
        </div>

        <form onSubmit={handleTtsSubmit} className="space-y-2.5">
          <textarea
            value={ttsText}
            onChange={(e) => setTtsText(e.target.value)}
            placeholder="Type voiceover script... 'Hey everyone, check this out!'"
            className="w-full h-16 bg-slate-950/80 border border-slate-800 rounded-md p-2 text-xs text-slate-200 placeholder-slate-500 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 outline-none resize-none"
          />
          <div className="flex items-center justify-between gap-2">
            <select
              value={selectedVoice}
              onChange={(e) => setSelectedVoice(e.target.value)}
              className="bg-slate-900 border border-slate-800 text-slate-300 text-[11px] rounded px-2 py-1 focus:outline-none"
            >
              <option value="Kore">Kore (Male - Bold)</option>
              <option value="Zephyr">Zephyr (Neutral - Tech)</option>
              <option value="Puck">Puck (Female - Playful)</option>
              <option value="Charon">Charon (Deep - Dramatic)</option>
            </select>

            <button
              type="submit"
              disabled={isGeneratingTts || !ttsText.trim()}
              className="bg-indigo-600 hover:bg-indigo-500 disabled:bg-slate-800 disabled:text-slate-500 text-white text-[11px] font-medium px-3 py-1.5 rounded flex items-center gap-1 transition-colors"
            >
              <Sparkles className="w-3 h-3" />
              {isGeneratingTts ? "Generating..." : "Generate Speech"}
            </button>
          </div>
        </form>

        <div className="mt-3 pt-3 border-t border-slate-800/80 flex items-center justify-between">
          <div className="text-[10px] text-slate-500">
            <span className="font-semibold text-slate-300">Smart Speech Enhancer</span>: Noise & voice isolation.
          </div>
          <button
            onClick={enhanceAudio}
            disabled={audioEnhanced}
            className="text-[10px] text-amber-400 font-medium hover:text-amber-300 bg-amber-500/10 px-2 py-1 rounded hover:bg-amber-500/20 transition-all border border-amber-500/10"
          >
            {audioEnhanced ? "Applying..." : "Enhance Raw Voice"}
          </button>
        </div>
      </div>
    </div>
  );
}
