export interface VideoAsset {
  id: string;
  name: string;
  type: string; // 'video' | 'audio' | 'image'
  duration: number; // in seconds
  size: string;
  url: string;
}

export interface TimelineClip {
  id: string;
  assetId: string;
  name: string;
  type: string; // 'video' | 'audio'
  start: number; // start time on timeline in seconds
  duration: number; // duration of clip in seconds
  track: number; // track number (1 for Video, 2 for Audio, etc)
  color?: string;
  speed?: number; // play speed factor, default 1.0
  volume?: number; // audio volume, default 1.0
}

export interface SubtitleItem {
  id: string;
  text: string;
  start: number; // start time in seconds
  end: number; // end time in seconds
}

export interface AIAction {
  type: string;
  targetClipId: string | null;
  timestamp: number;
  duration?: number;
  details: string;
  params?: any;
}

export interface AIPlan {
  summary: string;
  actions: AIAction[];
}

export interface MCPServer {
  id: string;
  name: string;
  status: "Online" | "Offline" | "Loading";
  icon: string;
  tools: string[];
}

export interface AgentLog {
  agentName: string;
  role: string;
  status: "idle" | "working" | "done" | "error";
  message: string;
  timestamp: string;
  color: string;
}

export interface PluginItem {
  id: string;
  name: string;
  developer: string;
  rating: number;
  category: string;
  installs: string;
  price: string;
}
