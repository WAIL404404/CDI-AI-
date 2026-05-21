/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from "react";
import { 
  Send,Plus, Trash2, Volume2, VolumeX, Terminal, ExternalLink, 
  MessageSquare, Cpu, Sparkles, Code, Copy, Check, Info, 
  Settings, Zap, Menu, X, ChevronRight, Compass, ShieldAlert,
  Loader2, Play, Keyboard
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { sfx } from "./utils/audio";
import { Message, ChatSession } from "./types";

export default function App() {
  const [sessions, setSessions] = useState<ChatSession[]>([]);
  const [activeSessionId, setActiveSessionId] = useState<string>("");
  const [inputText, setInputText] = useState("");
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [isThinking, setIsThinking] = useState(false);
  const [useThinkingMode, setUseThinkingMode] = useState(true);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [soundVolume, setSoundVolume] = useState(0.15);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [localApiKey, setLocalApiKey] = useState("");
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [characterCount, setCharacterCount] = useState(0);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const lastTickTime = useRef<number>(0);

  // Suggestion chips about CDI ENCG Agadir
  const suggestions = [
    { label: "🚀 About CDI Hackathon", prompt: "Tell me all about the annual CDI Hackathon! What is the format and who can participate?" },
    { label: "💻 Join Tech Pole", prompt: "How can I join the Pôle Technique (Tech/Dev) inside CDI? What technologies do they work on?" },
    { label: "🎨 What is Innov'Camp?", prompt: "Describe the Innov'Camp event by CDI ENCG Agadir. What skills do students learn there?" },
    { label: "📈 Pitch a CDI Startup Idea", prompt: "Can you pitch a highly innovative business idea that combines technology and management for CDI members to build?" }
  ];

  // Load and initialize sessions from localStorage
  useEffect(() => {
    // Play boot sound on load after short timeout to let browser context warm up
    const timer = setTimeout(() => {
      sfx.playBoot();
    }, 400);

    const savedSessions = localStorage.getItem("cdi_ai_sessions");
    const savedApiKey = localStorage.getItem("cdi_ai_local_key");
    const savedSound = localStorage.getItem("cdi_ai_sound");
    const savedVolume = localStorage.getItem("cdi_ai_volume");

    if (savedApiKey) setLocalApiKey(savedApiKey);
    if (savedSound) {
      const parsed = savedSound === "true";
      setSoundEnabled(parsed);
      sfx.setMute(!parsed);
    }
    if (savedVolume) {
      const vol = parseFloat(savedVolume);
      setSoundVolume(vol);
      sfx.setVolume(vol);
    }

    if (savedSessions) {
      try {
        const parsed = JSON.parse(savedSessions);
        if (parsed && parsed.length > 0) {
          setSessions(parsed);
          setActiveSessionId(parsed[0].id);
          return;
        }
      } catch (e) {
        console.error("Error parsing saved sessions", e);
      }
    }

    // Default welcome session
    const defaultSession: ChatSession = {
      id: "cdi-default",
      title: "Welcome to CDI AI",
      messages: [
        {
          id: "welcome-msg",
          role: "assistant",
          content: `⚡ **Welcome Cadet!** I am **CDI AI**, the supreme creative digital assistant representing the renowned **Club de Digitalisation et d'Innovation (CDI)** of ENCG Agadir! 

I bridge the gap between high-level Business Management and bleeding-edge Digital Engineering. Whether you want to know about our elite **CDI Hackathon**, query the roles inside our **Technical & Design poles**, or tackle a complex coding or business strategic challenge, I am built to assist with absolute expertise!

🟢 **Sound effects are active** to amplify our cyber digital dashboard experience.
✨ Click any suggestion pill below or enter your command into the terminal to synchronize!`,
          timestamp: new Date().toLocaleTimeString(),
          localDemo: false
        }
      ],
      createdAt: new Date().toISOString()
    };
    setSessions([defaultSession]);
    setActiveSessionId(defaultSession.id);
    localStorage.setItem("cdi_ai_sessions", JSON.stringify([defaultSession]));

    return () => clearTimeout(timer);
  }, []);

  // Save sessions to localStorage whenever they change
  const saveSessions = (updated: ChatSession[]) => {
    setSessions(updated);
    localStorage.setItem("cdi_ai_sessions", JSON.stringify(updated));
  };

  // Scroll to bottom of chat
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [sessions, isThinking]);

  // Handle typing sound
  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const text = e.target.value;
    setInputText(text);
    setCharacterCount(text.length);

    // Rate limit mechanical tick audio to make typing feedback extremely satisfying
    const now = Date.now();
    if (now - lastTickTime.current > 75) {
      sfx.playTick();
      lastTickTime.current = now;
    }
  };

  // Sound configuration events
  const toggleSound = () => {
    const newState = !soundEnabled;
    setSoundEnabled(newState);
    sfx.setMute(!newState);
    localStorage.setItem("cdi_ai_sound", String(newState));
    sfx.playGlitchClick();
  };

  const handleVolumeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const vol = parseFloat(e.target.value);
    setSoundVolume(vol);
    sfx.setVolume(vol);
    localStorage.setItem("cdi_ai_volume", String(vol));
    // play soft tick to demonstrate volume level
    const now = Date.now();
    if (now - lastTickTime.current > 150) {
      sfx.playTick();
      lastTickTime.current = now;
    }
  };

  // Save local API Key
  const saveLocalKey = (key: string) => {
    setLocalApiKey(key);
    localStorage.setItem("cdi_ai_local_key", key);
    sfx.playGlitchClick();
  };

  // Create a brand new chat session
  const createNewSession = () => {
    sfx.playGlitchClick();
    const newSession: ChatSession = {
      id: `session-${Date.now()}`,
      title: `Prompt Sequence #${sessions.length + 1}`,
      messages: [
        {
          id: `welcome-${Date.now()}`,
          role: "assistant",
          content: "⚡ **CDI AI System Re-booted.** Terminal is clear, active, and holding standing orders. What is your objective, Cadet?",
          timestamp: new Date().toLocaleTimeString()
        }
      ],
      createdAt: new Date().toISOString()
    };
    const updated = [newSession, ...sessions];
    saveSessions(updated);
    setActiveSessionId(newSession.id);
  };

  // Delete a session
  const deleteSession = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    sfx.playWarning();
    const filtered = sessions.filter(s => s.id !== id);
    if (filtered.length === 0) {
      const defaultSession: ChatSession = {
        id: "cdi-default",
        title: "Welcome to CDI AI",
        messages: [
          {
            id: "welcome-msg",
            role: "assistant",
            content: `⚡ **Welcome Cadet!** I am **CDI AI**, the supreme creative digital assistant representing the renowned **Club de Digitalisation et d'Innovation (CDI)** of ENCG Agadir!`,
            timestamp: new Date().toLocaleTimeString()
          }
        ],
        createdAt: new Date().toISOString()
      };
      saveSessions([defaultSession]);
      setActiveSessionId(defaultSession.id);
    } else {
      saveSessions(filtered);
      if (activeSessionId === id) {
        setActiveSessionId(filtered[0].id);
      }
    }
  };

  // Select active session
  const selectSession = (id: string) => {
    sfx.playTick();
    setActiveSessionId(id);
  };

  // Get active session
  const activeSession = sessions.find(s => s.id === activeSessionId) || sessions[0];

  // Send message
  const sendMessage = async (customText?: string) => {
    const content = (customText || inputText).trim();
    if (!content) return;

    if (!customText) {
      setInputText("");
      setCharacterCount(0);
    }

    sfx.playSend();

    // Create unique user message object
    const userMessage: Message = {
      id: `msg-${Date.now()}`,
      role: "user",
      content,
      timestamp: new Date().toLocaleTimeString()
    };

    // Update session state locally first
    const updatedMessages = [...(activeSession?.messages || []), userMessage];
    const updatedSession = {
      ...activeSession,
      title: activeSession.messages.length <= 1 ? (content.substring(0, 24) + "...") : activeSession.title,
      messages: updatedMessages
    };

    const updatedSessions = sessions.map(s => s.id === activeSessionId ? updatedSession : s);
    saveSessions(updatedSessions);
    setIsThinking(true);

    try {
      // Send message list to our backend Proxy `/api/chat`
      // We pass local API Key as authorization override if provided, 
      // otherwise server will leverage process.env.OPENROUTER_API_KEY
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          // Send key custom header if user provided Web Key
          ...(localApiKey ? { "Authorization": `Bearer ${localApiKey}` } : {})
        },
        body: JSON.stringify({
          messages: updatedMessages.map(m => ({ role: m.role, content: m.content })),
          useThinking: useThinkingMode
        })
      });

      if (!response.ok) {
        throw new Error(`HTTP error ${response.status}`);
      }

      const data = await response.json();
      sfx.playReceive();

      let replyContent = "";
      let reasoningContent = "";
      let demoMode = false;

      if (data.choices && data.choices[0] && data.choices[0].message) {
        replyContent = data.choices[0].message.content;
        demoMode = !!data.localDemo;
        
        // Extract reasoning if returned by OpenRouter schema
        if (data.choices[0].message.reasoning) {
          reasoningContent = data.choices[0].message.reasoning;
        } else if (data.reasoning) {
          // Fallback location for reasoning
          reasoningContent = data.reasoning;
        }
      } else {
        replyContent = "Error: Invalid response format from API gateway. Please check terminal configuration.";
      }

      const assistantMessage: Message = {
        id: `msg-resp-${Date.now()}`,
        role: "assistant",
        content: replyContent,
        timestamp: new Date().toLocaleTimeString(),
        reasoning: reasoningContent || undefined,
        localDemo: demoMode
      };

      const finalSession = {
        ...updatedSession,
        messages: [...updatedMessages, assistantMessage]
      };

      const finalSessions = sessions.map(s => s.id === activeSessionId ? finalSession : s);
      saveSessions(finalSessions);

    } catch (e: any) {
      console.error("Transmission Error:", e);
      sfx.playWarning();

      const errorMessage: Message = {
        id: `msg-err-${Date.now()}`,
        role: "assistant",
        content: `❌ **COMMUNICATION PROTOCOL OFFLINE**\n\nUnable to verify server link. Ensure you have network connectivity. If you want advanced Trinity thinking, check that your **\x60OPENROUTER_API_KEY\x60** is configured in your secrets.`,
        timestamp: new Date().toLocaleTimeString()
      };

      const finalSession = {
        ...updatedSession,
        messages: [...updatedMessages, errorMessage]
      };

      const finalSessions = sessions.map(s => s.id === activeSessionId ? finalSession : s);
      saveSessions(finalSessions);
    } finally {
      setIsThinking(false);
    }
  };

  // Helper interface to copy text to clipboard
  const copyToClipboard = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    sfx.playGlitchClick();
    setTimeout(() => setCopiedId(null), 2000);
  };

  // Rendering formatted text blocks with responsive visual markdown
  const renderMessageContent = (text: string, messageId: string) => {
    // Basic rich rendering for digital display, splitting on code block ticks ```
    const regex = /```([\s\S]*?)```/g;
    const parts = [];
    let lastIndex = 0;
    let match;

    while ((match = regex.exec(text)) !== null) {
      // Add text before code block
      if (match.index > lastIndex) {
        parts.push({
          type: "text",
          content: text.substring(lastIndex, match.index)
        });
      }
      
      // Separate language if exists
      const fullCode = match[1];
      const newlineIndex = fullCode.indexOf("\n");
      const language = newlineIndex !== -1 ? fullCode.substring(0, newlineIndex).trim() : "code";
      const codeContent = newlineIndex !== -1 ? fullCode.substring(newlineIndex + 1) : fullCode;

      parts.push({
        type: "code",
        language: language || "javascript",
        content: codeContent
      });

      lastIndex = regex.lastIndex;
    }

    if (lastIndex < text.length) {
      parts.push({
        type: "text",
        content: text.substring(lastIndex)
      });
    }

    return (
      <div className="space-y-3 font-sans text-sm md:text-base leading-relaxed text-zinc-100">
        {parts.map((part, index) => {
          if (part.type === "code") {
            const blockId = `${messageId}-code-${index}`;
            return (
              <div key={index} className="my-3 overflow-hidden rounded-md border border-emerald-920/60 bg-black">
                <div className="flex items-center justify-between border-b border-emerald-950 px-4 py-2 bg-zinc-950 font-mono text-xs text-emerald-400">
                  <div className="flex items-center gap-2">
                    <Code size={13} className="text-emerald-500" />
                    <span>{part.language.toUpperCase()}</span>
                  </div>
                  <button 
                    onClick={() => copyToClipboard(part.content, blockId)}
                    className="flex items-center gap-1.5 rounded bg-emerald-950/40 px-2 py-0.5 text-[11px] font-medium text-emerald-400 border border-emerald-800/40 hover:bg-emerald-900/40 transition-colors"
                  >
                    {copiedId === blockId ? (
                      <>
                        <Check size={11} className="text-emerald-400" />
                        <span>Copied!</span>
                      </>
                    ) : (
                      <>
                        <Copy size={11} />
                        <span>Copy Code</span>
                      </>
                    )}
                  </button>
                </div>
                <pre className="overflow-x-auto p-4 font-mono text-xs md:text-sm text-green-300 leading-normal scrollbar-thin">
                  <code>{part.content}</code>
                </pre>
              </div>
            );
          } else {
            // Apply line breaking and bold emphasis to mimic clean bullet points and structural headers
            return (
              <div key={index} className="whitespace-pre-line space-y-1">
                {part.content.split("\n").map((line, lineIdx) => {
                  let formattedLine: React.ReactNode = line;

                  // Replace Markdown style bold ** text ** with colored tags
                  if (line.includes("**")) {
                    const boldParts = line.split("**");
                    formattedLine = boldParts.map((bPart, bIdx) => {
                      if (bIdx % 2 !== 0) {
                        return <strong key={bIdx} className="font-semibold text-emerald-400 font-sans">{bPart}</strong>;
                      }
                      return bPart;
                    });
                  }

                  // Detect lists
                  if (line.trim().startsWith("-") || line.trim().startsWith("*")) {
                    return (
                      <div key={lineIdx} className="flex gap-2 pl-2 text-zinc-300">
                        <span className="text-emerald-500 mt-1">•</span>
                        <span>{line.trim().substring(1).trim()}</span>
                      </div>
                    );
                  }

                  // Detect numbers
                  const numMatch = line.trim().match(/^(\d+)\.\s(.*)/);
                  if (numMatch) {
                    return (
                      <div key={lineIdx} className="flex gap-2 pl-2 text-zinc-300">
                        <span className="text-emerald-400 font-medium font-mono text-xs mt-0.5">{numMatch[1]}.</span>
                        <span>{numMatch[2]}</span>
                      </div>
                    );
                  }

                  return <p key={lineIdx} className="inner-line">{formattedLine}</p>;
                })}
              </div>
            );
          }
        })}
      </div>
    );
  };

  return (
    <div id="cdi-root-layout" className="flex h-screen w-screen overflow-hidden bg-[#050505] text-white font-sans selection:bg-green-900 selection:text-white">
      
      {/* BACKGROUND MATRIX DRIFT ELEMENT */}
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(34,197,94,0.04),transparent_50%)] pointer-events-none" />
      <div className="absolute bottom-0 left-0 right-0 h-1 bg-gradient-to-r from-green-950 via-green-500 to-black pointer-events-none z-50 shadow-[0_0_15px_rgba(34,197,94,0.3)]" />

      {/* RE-USABLE MODAL: SETTINGS & API KEY */}
      <AnimatePresence>
        {isSettingsOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => { sfx.playGlitchClick(); setIsSettingsOpen(false); }}
              className="absolute inset-0 bg-black/80 backdrop-blur-md"
            />
            
            <motion.div 
              initial={{ scale: 0.95, y: 15, opacity: 0 }}
              animate={{ scale: 1, y: 0, opacity: 1 }}
              exit={{ scale: 0.95, y: 15, opacity: 0 }}
              className="relative w-full max-w-md overflow-hidden rounded-2xl border border-green-500/20 bg-[#0a0a0a] p-6 shadow-[0_0_50px_rgba(34,197,94,0.15)]"
            >
              <div className="flex items-center justify-between border-b border-green-900/20 pb-4">
                <div className="flex items-center gap-2">
                  <Settings className="text-green-500 animate-spin-slow" size={18} />
                  <h3 className="font-mono text-sm font-bold uppercase tracking-widest text-green-400 text-glow-green">System Configurations</h3>
                </div>
                <button 
                  onClick={() => { sfx.playGlitchClick(); setIsSettingsOpen(false); }}
                  className="rounded-lg border border-green-900/30 p-1 bg-[#111] hover:bg-green-900/20 text-gray-400 hover:text-green-400 transition-colors"
                >
                  <X size={15} />
                </button>
              </div>

              <div className="mt-4 space-y-4 font-mono text-xs">
                
                {/* Advanced thinking toggle */}
                <div className="rounded-xl border border-green-900/30 bg-black/40 p-4 flex items-center justify-between">
                  <div>
                    <span className="block text-green-400 font-semibold uppercase">TRINITY THINKING ENGINE</span>
                    <span className="text-[10px] text-gray-400">Stream chain-of-thought logs from Arcee Trinity-Large-Thinking model</span>
                  </div>
                  <button
                    onClick={() => {
                      sfx.playGlitchClick();
                      setUseThinkingMode(!useThinkingMode);
                    }}
                    className={`relative inline-flex h-5 w-10 items-center rounded-full transition-colors ${useThinkingMode ? 'bg-green-500' : 'bg-neutral-800'}`}
                  >
                    <span className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white transition-transform ${useThinkingMode ? 'translate-x-[22px]' : 'translate-x-[4px]'}`} />
                  </button>
                </div>

                {/* API KEY SECTION */}
                <div className="space-y-2">
                  <label className="block text-green-400 font-semibold uppercase">OpenRouter Web API Secret Key</label>
                  <p className="text-[10px] text-gray-400 leading-normal font-sans">
                    By default, the application runs on the server&apos;s configured secrets key. Overwrite locally if you wish to run on your own token.
                  </p>
                  <div className="relative">
                    <input 
                      type="password"
                      placeholder="sk-or-v1-..."
                      value={localApiKey}
                      onChange={(e) => saveLocalKey(e.target.value)}
                      className="w-full rounded-xl border border-green-900/30 bg-[#111] px-3 py-3 pl-9 text-xs text-green-400 font-mono focus:border-green-500/50 focus:outline-none transition-colors"
                    />
                    <Cpu className="absolute left-3 top-3.5 text-green-600" size={12} />
                  </div>
                  {localApiKey && (
                    <button 
                      onClick={() => saveLocalKey("")}
                      className="text-[10px] text-rose-400 underline hover:text-rose-300 block font-sans"
                    >
                      Clear custom key (reset to server configuration)
                    </button>
                  )}
                </div>

                {/* Sound effect volume controls */}
                <div className="space-y-2 pt-2 border-t border-green-900/25">
                  <div className="flex items-center justify-between">
                    <span className="text-green-400 font-semibold uppercase">Haptic Sound Synthesis</span>
                    <button 
                      onClick={toggleSound}
                      className="text-green-400 hover:text-green-300 text-[10px] flex items-center gap-1.5 bg-green-950/20 px-2.5 py-1 rounded-lg border border-green-900/30"
                    >
                      {soundEnabled ? <Volume2 size={12} /> : <VolumeX size={12} />}
                      <span>{soundEnabled ? "ACTIVE" : "MUTED"}</span>
                    </button>
                  </div>
                  <div className="flex items-center gap-4">
                    <input 
                      type="range"
                      min="0"
                      max="0.4"
                      step="0.01"
                      value={soundVolume}
                      onChange={handleVolumeChange}
                      className="w-full accent-green-500 bg-neutral-900 h-1 rounded-lg appearance-none cursor-pointer"
                    />
                    <span className="w-8 text-right font-mono text-[10px] text-gray-400">{Math.round(soundVolume * 250)}%</span>
                  </div>
                </div>

                {/* Demo diagnostics */}
                <div className="rounded-xl border border-green-950 bg-[#070e0a] p-3 text-[10px] leading-normal text-green-300 font-sans">
                  <div className="font-bold flex items-center gap-1 text-green-400 mb-1 font-mono">
                    <Info size={11} />
                    <span>SYSTEM RUNTIME DIAGNOSTIC</span>
                  </div>
                  <span>Active Model: <code className="bg-green-950/60 px-1 rounded text-white font-mono">arcee-ai/trinity-large-thinking:free</code></span>
                  <br/>
                  <span>Server URL: <code className="text-gray-400 font-mono">{window.location.host}</code></span>
                </div>

              </div>

              <div className="mt-6">
                <button 
                  onClick={() => { sfx.playGlitchClick(); setIsSettingsOpen(false); }}
                  className="w-full rounded-xl bg-green-500 hover:bg-green-400 active:bg-green-600 py-3 font-mono text-xs font-bold uppercase tracking-widest text-black shadow-[0_0_15px_rgba(34,197,94,0.3)] transition-all"
                >
                  Synchronize and Close
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* SIDEBAR: PERSISTENCE PANEL & CLUB INFO */}
      <aside className={`fixed inset-y-0 left-0 z-40 flex w-72 flex-col border-r border-green-900/30 bg-[#0a0a0a] transition-transform duration-300 ${isSidebarOpen ? "translate-x-0" : "-translate-x-full"} lg:relative lg:translate-x-0`}>
        
        {/* SIDEBAR HEADER */}
        <div className="p-6 border-b border-green-900/30 flex items-center justify-between bg-black/40">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-green-500 rounded-lg flex items-center justify-center shadow-[0_0_15px_rgba(34,197,94,0.4)] transition-all hover:scale-105 cursor-pointer">
              <span className="font-black text-black text-lg">CDI</span>
            </div>
            <div>
              <h1 className="font-bold text-base tracking-tight text-white uppercase text-glow-green">CDI AI</h1>
              <p className="text-[10px] text-green-400 uppercase tracking-widest font-semibold font-mono">Digital Innovation</p>
            </div>
          </div>
          <button 
            className="lg:hidden rounded-lg border border-green-900/40 p-1.5 hover:bg-green-950/40 text-gray-400 hover:text-green-400 transition-colors"
            onClick={() => { sfx.playGlitchClick(); setIsSidebarOpen(false); }}
          >
            <X size={15} />
          </button>
        </div>

        {/* SIDEBAR CONFIG CHIPS & NEW CHAT */}
        <div className="p-4 space-y-2">
          <button 
            onClick={createNewSession}
            className="w-full py-3 px-4 bg-green-500/10 border border-green-500/45 rounded-xl text-green-400 text-sm font-medium hover:bg-green-500/20 transition-all flex items-center justify-center gap-3 shadow-[inset_0_0_10px_rgba(34,197,94,0.05)] cursor-pointer"
          >
            <Plus size={16} />
            <span>New Consultation</span>
          </button>

          {/* Quick Config Row */}
          <div className="grid grid-cols-2 gap-2 pt-1">
            <button 
              onClick={toggleSound}
              className="flex items-center justify-center gap-1 px-2.5 py-1.5 rounded-lg bg-neutral-900/60 border border-green-900/20 text-[10px] font-mono text-gray-400 hover:text-green-400 transition-colors cursor-pointer"
            >
              {soundEnabled ? <Volume2 size={11} className="text-green-500 animate-pulse" /> : <VolumeX size={11} className="text-neutral-600" />}
              <span>{soundEnabled ? "SFX: ON" : "SFX: OFF"}</span>
            </button>
            <button 
              onClick={() => { sfx.playGlitchClick(); setIsSettingsOpen(true); }}
              className="flex items-center justify-center gap-1 px-2.5 py-1.5 rounded-lg bg-neutral-900/60 border border-green-900/20 text-[10px] font-mono text-gray-400 hover:text-green-400 transition-colors cursor-pointer"
            >
              <Settings size={11} className="text-green-500" />
              <span>Settings</span>
            </button>
          </div>
        </div>

        {/* HISTORIC SESSIONS LIST */}
        <div className="flex-1 overflow-y-auto px-4 py-2 space-y-2">
          <p className="text-[10px] text-gray-500 uppercase font-bold tracking-wider mb-2 ml-1">Recent Sessions</p>
          
          <div className="space-y-1">
            {sessions.map((session) => {
              const isActive = session.id === activeSessionId;
              return (
                <div
                  key={session.id}
                  onClick={() => selectSession(session.id)}
                  className={`group relative flex items-center justify-between p-3 rounded-lg transition-all cursor-pointer ${
                    isActive 
                      ? "bg-white/5 border-l-2 border-green-500 text-green-400" 
                      : "hover:bg-white/5 text-gray-400 hover:text-gray-200"
                  }`}
                >
                  <div className="flex items-center gap-2.5 overflow-hidden">
                    <MessageSquare size={13} className={isActive ? "text-green-400" : "text-gray-500 group-hover:text-green-500"} />
                    <div className="truncate">
                      <p className="text-sm font-medium leading-none truncate">{session.title}</p>
                      <p className="text-[10px] text-neutral-500 mt-1 font-mono">{session.createdAt.substring(11, 16)}</p>
                    </div>
                  </div>
                  <button
                    onClick={(e) => deleteSession(session.id, e)}
                    className="opacity-0 group-hover:opacity-100 p-1 hover:bg-red-500/10 rounded text-gray-500 hover:text-red-400 transition-all absolute right-2"
                  >
                    <Trash2 size={12} />
                  </button>
                </div>
              );
            })}
          </div>
        </div>

        {/* CLUB PROFILE BANNER AND REDIRECT */}
        <div className="p-4 border-t border-green-900/30 bg-black/40">
          <div className="p-3 bg-white/5 rounded-xl flex flex-col gap-2.5">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-full bg-gradient-to-br from-green-400 to-green-700 shadow-[0_0_10px_rgba(34,197,94,0.3)]"></div>
              <div className="text-xs">
                <p className="font-bold text-gray-200 uppercase">CDI Member</p>
                <p className="text-green-500 font-mono text-[10px]">v1.0.4-stable</p>
              </div>
            </div>
            
            <a 
              href="https://www.cdiencga.com/"
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => sfx.playGlitchClick()}
              className="flex items-center justify-between rounded-lg border border-green-800/40 hover:border-green-500 bg-green-500/5 px-3 py-1.5 font-mono text-[9px] uppercase tracking-wider text-green-400 hover:bg-green-500/10 transition-all"
            >
              <span>CDIENCGA.COM 🌐</span>
              <ExternalLink size={10} />
            </a>
          </div>
        </div>

      </aside>

      {/* MAIN CONTAINER */}
      <main className="flex-1 flex flex-col relative bg-[#050505] overflow-hidden">

        {/* HEADER */}
        <header className="h-16 px-6 border-b border-green-900/30 flex items-center justify-between bg-black/80 backdrop-blur-md z-20">
          <div className="flex items-center gap-4">
            <button 
              onClick={() => { sfx.playGlitchClick(); setIsSidebarOpen(true); }}
              className="lg:hidden rounded-lg border border-green-900/40 p-1.5 hover:bg-green-950/45 text-gray-400 hover:text-green-400 transition-colors mr-1 cursor-pointer"
            >
              <Menu size={18} />
            </button>
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse shadow-[0_0_8px_rgba(34,197,94,0.1)]"></div>
              <span className="text-xs sm:text-sm font-medium text-gray-300">CDI AI Interface Online</span>
            </div>
          </div>
          
          <div className="flex items-center gap-4 sm:gap-6 text-xs sm:text-sm text-gray-400 font-mono">
            <span className="hover:text-green-400 cursor-pointer transition-colors" onClick={() => { sfx.playTick(); sendMessage("Tell me about ENCG Agadir!"); }}>ENCG AGADIR</span>
            <span className="hidden sm:inline hover:text-green-400 cursor-pointer transition-colors" onClick={() => sfx.playGlitchClick() }>DOCUMENTATION</span>
            
            <div 
              onClick={() => { sfx.playGlitchClick(); setIsSettingsOpen(true); }}
              className="w-8 h-8 rounded-lg bg-white/5 flex items-center justify-center border border-white/10 hover:border-green-500/50 hover:bg-neutral-900 transition-all cursor-pointer"
            >
              <Settings size={14} className="text-gray-300 hover:text-green-400" />
            </div>
          </div>
        </header>

        {/* CHAT AREA */}
        <div className="flex-1 p-4 sm:p-8 overflow-y-auto flex flex-col space-y-6 scrollbar-thin">
          
          <AnimatePresence>
            {activeSession && activeSession.messages && activeSession.messages.map((msg) => {
              const isUser = msg.role === "user";
              return (
                <motion.div
                  key={msg.id}
                  initial={{ opacity: 0, y: 15 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.3 }}
                  className={`flex gap-4 max-w-3xl ${isUser ? "ml-auto flex-row-reverse" : "justify-start"}`}
                >
                  {/* Avatar Sphere */}
                  {isUser ? (
                    <div className="w-8 h-8 rounded bg-neutral-700 flex-shrink-0 flex items-center justify-center text-xs font-bold text-white uppercase select-none">
                      U
                    </div>
                  ) : (
                    <div className="w-8 h-8 rounded bg-green-600 flex-shrink-0 flex items-center justify-center text-xs font-bold text-black select-none">
                      AI
                    </div>
                  )}

                  <div className="space-y-2 flex-1 min-w-0">
                    
                    {/* Timestamp & Flags Indicator */}
                    <div className="flex items-center gap-2 font-mono text-[9px] text-gray-500">
                      <span>{isUser ? "CADET TERMINAL" : "CDI CORE SIGNAL"}</span>
                      <span>•</span>
                      <span>{msg.timestamp}</span>
                      {msg.localDemo && (
                        <>
                          <span>•</span>
                          <span className="text-yellow-500 font-bold bg-yellow-950/20 px-1 rounded">LOCAL OFFLINE DEMO</span>
                        </>
                      )}
                    </div>

                    {/* TRINITY THINKING REASONING BLOCK */}
                    {msg.reasoning && (
                      <div className="space-y-2">
                        <div className="flex items-center gap-2 text-[10px] text-green-500/70 font-mono">
                          <span className="w-3 h-3 border-2 border-green-500 border-t-transparent rounded-full animate-spin"></span>
                          THINKING: Processing Trinity-Large-Thinking logs...
                        </div>
                        <div className="bg-white/5 border border-white/5 p-3 rounded-xl border-dashed">
                          <p className="text-[11px] text-gray-500 italic whitespace-pre-line font-mono">
                            {msg.reasoning}
                          </p>
                        </div>
                      </div>
                    )}

                    {/* Chat Bubble Body */}
                    <div className={`p-4 rounded-2xl shadow-xl border ${
                      isUser 
                        ? "bg-green-600/10 border-green-600/30 rounded-tr-none text-gray-100" 
                        : "bg-white/5 border-white/10 rounded-tl-none text-gray-200"
                    }`}>
                      {renderMessageContent(msg.content, msg.id)}
                    </div>

                    {/* Interactive suggestions tags directly embedded for AI intro */}
                    {!isUser && activeSession.messages.length === 1 && (
                      <div className="flex flex-wrap gap-2 pt-2">
                        {suggestions.map((sug, i) => (
                          <span 
                            key={i}
                            onClick={() => {
                              sfx.playTick();
                              sendMessage(sug.prompt);
                            }}
                            className="px-3 py-1 bg-green-500/10 border border-green-500/30 hover:border-green-500/60 hover:bg-green-500/20 rounded-full text-[10px] text-green-400 uppercase font-bold tracking-wide transition-all cursor-pointer"
                          >
                            {sug.label.replace("🚀 ", "").replace("💻 ", "").replace("🎨 ", "").replace("📈 ", "")}
                          </span>
                        ))}
                      </div>
                    )}

                  </div>
                </motion.div>
              );
            })}
          </AnimatePresence>

          {/* ACTIVE THINKING / SPIN STATE */}
          {isThinking && (
            <motion.div 
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="flex gap-4 max-w-3xl"
            >
              <div className="w-8 h-8 rounded bg-green-600 flex-shrink-0 flex items-center justify-center text-xs font-bold text-black animate-pulse">
                AI
              </div>

              <div className="space-y-3 flex-1">
                <div className="flex items-center gap-2 text-xs text-green-500/70 font-mono">
                  <span className="w-3 h-3 border-2 border-green-500 border-t-transparent rounded-full animate-spin"></span>
                  THINKING: Compiling deep parameters & reasoning matrices...
                </div>
                <div className="bg-white/5 border border-white/5 p-3 rounded-xl border-dashed">
                  <p className="text-[11px] text-gray-500 italic font-mono">
                    CDI AI is formulating responses via OpenRouter Arcee-AI thinking stack...
                  </p>
                </div>
              </div>
            </motion.div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* FEEDBOTTOM SUGGESTIONS GRID FOR EMPTY CHATS */}
        {activeSession?.messages?.length <= 1 && (
          <div className="px-4 sm:px-8 max-w-4xl mx-auto w-full mb-2">
            <div className="flex items-center gap-2 text-[10px] text-gray-500 uppercase font-bold tracking-wider mb-2 font-mono">
              <Compass size={12} className="text-green-500" />
              <span>Diagnostic Suggestion Nodes</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {suggestions.map((sug, i) => (
                <button
                  key={i}
                  onClick={() => {
                    sfx.playTick();
                    sendMessage(sug.prompt);
                  }}
                  className="flex items-center justify-between text-left rounded-xl border border-white/10 bg-[#111] hover:border-green-500/50 p-3.5 text-xs text-gray-300 hover:text-green-400 group transition-all duration-300 cursor-pointer"
                >
                  <span className="font-mono pr-2">{sug.label}</span>
                  <ChevronRight size={13} className="text-gray-600 group-hover:text-green-400 transition-transform group-hover:translate-x-0.5" />
                </button>
              ))}
            </div>
          </div>
        )}

        {/* INPUT CONTROL */}
        <div className="p-4 sm:p-8 bg-gradient-to-t from-black via-black to-transparent">
          <div className="max-w-4xl mx-auto relative group">
            
            {/* Input Background Glow Field */}
            <div className="absolute inset-0 bg-green-500/20 blur-xl opacity-0 group-focus-within:opacity-100 transition-opacity duration-300"></div>
            
            <form 
              onSubmit={(e) => {
                e.preventDefault();
                sendMessage();
              }}
              className="relative bg-[#111] border border-white/10 rounded-2xl flex items-center px-4 py-3 group-focus-within:border-green-500/50 transition-all font-sans"
            >
              <button 
                type="button"
                onClick={() => { sfx.playTick(); setIsSettingsOpen(true); }}
                className="p-2 text-gray-500 hover:text-green-500 transition-colors"
                title="System settings"
              >
                <Terminal size={18} />
              </button>
              
              <input 
                type="text" 
                placeholder="Message CDI AI..."
                value={inputText}
                onChange={handleInputChange}
                className="flex-1 bg-transparent border-none outline-none px-4 text-sm text-white placeholder-gray-600 focus:outline-none"
              />

              <div className="flex items-center gap-3">
                <span className="hidden sm:inline text-[9px] text-gray-600 font-mono tracking-wider">EXECUTE SHIFT + ENTER</span>
                
                <button 
                  type="submit"
                  disabled={!inputText.trim() || isThinking}
                  className="bg-green-500 text-black px-4 py-2.5 rounded-xl text-xs font-bold hover:bg-green-400 disabled:bg-neutral-800 disabled:text-neutral-500 hover:scale-[1.02] active:scale-[0.98] transition-all disabled:scale-100 shadow-[0_0_15px_rgba(34,197,94,0.3)] disabled:shadow-none cursor-pointer"
                >
                  SEND
                </button>
              </div>
            </form>

            <p className="text-center mt-3 text-[10px] text-gray-600 tracking-wide font-mono uppercase">
              POWERED BY <span className="text-gray-400 font-bold">OPENROUTER ARCEE-AI</span> | © {new Date().getFullYear()} CREATIVE DIGITAL INNOVATION
            </p>

            {/* Local Key notification banner */}
            {!localApiKey && (
              <div className="mt-2.5 flex items-center justify-between text-[9px] font-mono rounded-lg bg-green-950/20 border border-green-950/40 px-3 py-2 text-green-400">
                <div className="flex items-center gap-1.5">
                  <span className="h-1 w-1 rounded-full bg-green-400 animate-ping" />
                  <span>Interactive local key pending. System default API route is authorized.</span>
                </div>
                <button 
                  onClick={() => { sfx.playGlitchClick(); setIsSettingsOpen(true); }}
                  className="underline text-green-500 hover:text-green-300 ml-2"
                >
                  Override Core Key
                </button>
              </div>
            )}

          </div>
        </div>

      </main>

    </div>
  );
}
