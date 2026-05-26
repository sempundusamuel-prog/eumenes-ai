import React, { useState, useRef, useEffect } from "react";
import { 
  Send, 
  Sparkles, 
  Terminal, 
  HelpCircle, 
  BookOpen, 
  Layers, 
  FileCode, 
  TrendingUp, 
  ExternalLink,
  ChevronRight,
  Calculator,
  Grid,
  Tag,
  Trash2
} from "lucide-react";
import { Message, ChartInfo } from "../types";
import { motion, AnimatePresence } from "motion/react";

interface ChatViewProps {
  messages: Message[];
  inputValue: string;
  onInputChange: (val: string) => void;
  onSubmit: (e: React.FormEvent) => void;
  onSelectSuggestion: (prompt: string) => void;
  onSelectChart: (chart: ChartInfo) => void;
  isThinking: boolean;
  activeDatasetName?: string;
  onAddAnnotationToMessage?: (messageId: string, text: string, dataPointLabel?: string) => void;
  onDeleteAnnotationFromMessage?: (messageId: string, annotationId: string) => void;
}

// Preset Analytical Suggestions
const SUGGESTIONS = [
  {
    label: "Company Quarterly Profits",
    prompt: "Generate a bar chart showing tech company quarterly profits: Apple ($32B), Microsoft ($28B), Google ($25B), Amazon ($15B), Nvidia ($18B) for Q1.",
    icon: Calculator,
    color: "text-emerald-600 bg-emerald-50",
  },
  {
    label: "Global Market Projections",
    prompt: "Create an area chart representing projected global EV sales from 2024 to 2030, showing steady exponential growth.",
    icon: TrendingUp,
    color: "text-indigo-600 bg-indigo-50",
  },
  {
    label: "Home Expense Allocation",
    prompt: "Let's draw a pie chart of a standard $5,000 monthly household budget allocation, detailing categories like Rent, Groceries, Utilities, Savings, and Leisure.",
    icon: Layers,
    color: "text-amber-600 bg-amber-50",
  },
];

export default function ChatView({
  messages,
  inputValue,
  onInputChange,
  onSubmit,
  onSelectSuggestion,
  onSelectChart,
  isThinking,
  activeDatasetName,
  onAddAnnotationToMessage,
  onDeleteAnnotationFromMessage,
}: ChatViewProps) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [replyingToMessageId, setReplyingToMessageId] = useState<string | null>(null);
  const [inlineAnnText, setInlineAnnText] = useState("");
  const [inlineAnnPoint, setInlineAnnPoint] = useState("");

  // Auto scroll to bottom
  useEffect(() => {
    scrollRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isThinking]);

  // High-fidelity manual parser for Markdown basics to ensure speed & zero warnings on React 19
  const renderMessageContent = (text: string) => {
    if (!text) return null;

    // Split text by code blocks
    const segments = text.split(/(```[\s\S]*?```)/g);

    return segments.map((seg, i) => {
      if (seg.startsWith("```")) {
        // Extract language and code
        const firstLineBreak = seg.indexOf("\n");
        const language = seg.slice(3, firstLineBreak).trim() || "code";
        const code = seg.slice(firstLineBreak, -3).trim();

        // Let's ignore our specialized json-chart tag since we visualize it directly as an attached interactable object!
        if (language === "json-chart") {
          return null;
        }

        return (
          <div key={i} className="my-2 bg-gray-950 text-gray-200 rounded-lg overflow-hidden border border-gray-800 font-mono text-xs">
            <div className="bg-gray-900 px-4 py-1.5 flex items-center justify-between text-[11px] text-gray-400 font-semibold border-b border-gray-950">
              <span className="uppercase">{language}</span>
              <button
                onClick={() => navigator.clipboard.writeText(code)}
                className="hover:text-white transition"
              >
                Copy
              </button>
            </div>
            <pre className="p-3.5 overflow-x-auto select-text leading-relaxed">
              <code>{code}</code>
            </pre>
          </div>
        );
      }

      // Format markdown paragraph blocks (bold, list, line breaks)
      const lines = seg.split("\n");
      return (
        <React.Fragment key={i}>
          {lines.map((line, lineIdx) => {
            const trimmed = line.trim();
            if (!trimmed) return <div key={lineIdx} className="h-2" />;

            // Bullet List Render
            if (trimmed.startsWith("- ") || trimmed.startsWith("* ")) {
              const cleanedText = parseInlineMarkdown(trimmed.substring(2));
              return (
                <ul key={lineIdx} className="list-disc pl-6 my-1 font-sans text-gray-700 font-normal leading-relaxed text-sm">
                  <li>{cleanedText}</li>
                </ul>
              );
            }

            // Ordered List Render
            if (/^\d+\.\s/.test(trimmed)) {
              const cleanedText = parseInlineMarkdown(trimmed.replace(/^\d+\.\s/, ""));
              return (
                <ol key={lineIdx} className="list-decimal pl-6 my-1 font-sans text-gray-700 font-normal leading-relaxed text-sm">
                  <li>{cleanedText}</li>
                </ol>
              );
            }

            // Headers Render
            if (trimmed.startsWith("### ")) {
              return (
                <h4 key={lineIdx} className="text-sm font-bold text-gray-900 mt-3 mb-1 font-sans">
                  {parseInlineMarkdown(trimmed.substring(4))}
                </h4>
              );
            }
            if (trimmed.startsWith("## ")) {
              return (
                <h3 key={lineIdx} className="text-base font-bold text-gray-900 mt-4 mb-1.5 font-sans leading-snug">
                  {parseInlineMarkdown(trimmed.substring(3))}
                </h3>
              );
            }

            // Regular Line Render
            return (
              <p key={lineIdx} className="my-1.5 font-sans text-gray-700 font-normal leading-relaxed text-sm">
                {parseInlineMarkdown(trimmed)}
              </p>
            );
          })}
        </React.Fragment>
      );
    });
  };

  // Helper to parse bold (**text**) and clean inline links
  const parseInlineMarkdown = (line: string) => {
    // Bold replacement
    const boldRegex = /\*\*(.*?)\*\*/g;
    const parts = [];
    let lastIndex = 0;
    let match;

    while ((match = boldRegex.exec(line)) !== null) {
      if (match.index > lastIndex) {
        parts.push(line.substring(lastIndex, match.index));
      }
      parts.push(
        <strong key={match.index} className="font-semibold text-gray-900">
          {match[1]}
        </strong>
      );
      lastIndex = boldRegex.lastIndex;
    }

    if (lastIndex < line.length) {
      parts.push(line.substring(lastIndex));
    }

    return parts.length > 0 ? parts : line;
  };

  return (
    <div id="chat-viewport" className="flex-1 flex flex-col h-full bg-white relative min-w-0">
      {/* Scrollable chat track */}
      <div className="flex-1 overflow-y-auto px-4 py-6 space-y-6">
        {messages.length === 0 ? (
          <div className="max-w-2xl mx-auto py-10 space-y-8 flex flex-col justify-center h-full">
            {/* Ambient greeting */}
            <div className="text-center space-y-3">
              <div className="mx-auto w-12 h-12 rounded-2xl bg-gradient-to-tr from-emerald-500 to-indigo-600 text-white flex items-center justify-center shadow-md">
                <Sparkles size={24} className="stroke-[2.2]" />
              </div>
              <h1 className="font-sans font-bold tracking-tight text-2xl text-gray-900">
                Welcome to ChartGPT Workbench
              </h1>
              <p className="text-sm text-gray-500 max-w-lg mx-auto leading-relaxed">
                Connect datasets or enter statistical prompts. I will parse inputs instantly to render interactive dashboards and beautiful charts.
              </p>
            </div>

            {/* Suggestions list */}
            <div className="space-y-3">
              <span className="block text-xs font-mono font-semibold text-gray-400 uppercase tracking-wider text-center">
                Suggested Prompts
              </span>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {SUGGESTIONS.map((s, index) => {
                  const IconComponent = s.icon;
                  return (
                    <button
                      key={index}
                      id={`preset-prompt-${index}`}
                      onClick={() => onSelectSuggestion(s.prompt)}
                      className="group p-4 bg-gray-50 hover:bg-white hover:shadow-md border border-gray-100 hover:border-indigo-100 rounded-xl text-left transition duration-200 cursor-pointer flex flex-col justify-between h-32"
                    >
                      <div className="flex items-center justify-between w-full">
                        <div className={`p-2 rounded-lg ${s.color}`}>
                          <IconComponent size={16} />
                        </div>
                        <ChevronRight size={14} className="text-gray-400 group-hover:translate-x-1 transition duration-150" />
                      </div>
                      <span className="block text-xs font-semibold text-gray-800 line-clamp-2 mt-auto">
                        {s.label}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        ) : (
          <div className="max-w-3xl mx-auto space-y-6">
            {messages.map((msg) => {
              const isUser = msg.role === "user";
              return (
                <div
                  key={msg.id}
                  className={`flex gap-4 ${isUser ? "justify-end" : "justify-start"}`}
                >
                  {/* System Avatar */}
                  {!isUser && (
                    <div className="w-8 h-8 rounded-full bg-indigo-50 text-indigo-700 flex items-center justify-center font-bold text-xs shrink-0 shadow-3xs border border-indigo-100 uppercase font-mono">
                      C
                    </div>
                  )}

                  {/* Message Bubble */}
                  <div
                    className={`max-w-[85%] rounded-2xl p-4 shadow-3xs ${
                      isUser
                        ? "bg-slate-900 text-white font-medium text-sm leading-relaxed rounded-tr-none text-left"
                        : "bg-gray-50 border border-gray-100 text-gray-900 rounded-tl-none leading-relaxed text-sm select-text text-left"
                    }`}
                  >
                    {!isUser && msg.isThinking ? (
                      <div className="flex items-center gap-2 py-1.5 px-1.5">
                        <span className="w-1.5 h-1.5 bg-indigo-600 rounded-full animate-bounce" />
                        <span className="w-1.5 h-1.5 bg-indigo-600 rounded-full animate-bounce [animation-delay:0.2s]" />
                        <span className="w-1.5 h-1.5 bg-indigo-600 rounded-full animate-bounce [animation-delay:0.4s]" />
                        <span className="text-xs text-indigo-700 font-semibold font-mono tracking-wider ml-1">
                          Analyzing dataset inputs...
                        </span>
                      </div>
                    ) : (
                      <>
                        <div className="space-y-2 select-text">
                          {isUser ? msg.text : renderMessageContent(msg.text)}
                        </div>

                        {/* Inline Chart Preview Button */}
                        {!isUser && msg.chart && (
                          <div className="space-y-2 mt-4">
                            <div className="p-3 bg-white border border-gray-100 rounded-xl shadow-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 animate-fade-in select-none">
                              <div className="flex items-center gap-2.5 flex-1 min-w-0">
                                <div className="p-2 rounded-lg bg-emerald-50 text-emerald-800 shrink-0">
                                  <TrendingUp size={16} />
                                </div>
                                <div className="min-w-0">
                                  <span className="block text-xs font-semibold text-gray-900 truncate">
                                    {msg.chart.title}
                                  </span>
                                  <span className="block text-[10px] font-mono text-gray-500">
                                    Includes {msg.chart.data.length} records.
                                  </span>
                                </div>
                              </div>
                              <button
                                onClick={() => msg.chart && onSelectChart(msg.chart)}
                                className="w-full sm:w-auto flex items-center justify-center gap-1 bg-emerald-600 text-white text-[11px] font-semibold px-3 py-1.5 rounded-lg hover:bg-emerald-700 transition shadow-sm active:scale-[0.98] cursor-pointer shrink-0"
                              >
                                <span>Explore Visualizer</span>
                                <ChevronRight size={12} />
                              </button>
                            </div>

                            {/* Inline Annotation Panel inside Chat Message */}
                            <div className="p-3 bg-white/70 border border-gray-100 rounded-xl space-y-2.5">
                              <div className="flex items-center justify-between">
                                <div className="flex items-center gap-1 text-[11px] font-semibold text-gray-700">
                                  <Tag size={12} className="text-indigo-600" />
                                  <span>Chart Annotations ({msg.chart.annotations?.length || 0})</span>
                                </div>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setReplyingToMessageId(replyingToMessageId === msg.id ? null : msg.id);
                                  }}
                                  className="text-[10px] font-bold text-indigo-600 hover:text-indigo-800 transition cursor-pointer"
                                >
                                  {replyingToMessageId === msg.id ? "Close" : "+ Add Note"}
                                </button>
                              </div>

                              {/* Target chart annotations list rendering */}
                              {msg.chart.annotations && msg.chart.annotations.length > 0 && (
                                <div className="space-y-1.5 max-h-[140px] overflow-y-auto pt-2 border-t border-gray-100/60 pr-1">
                                  {msg.chart.annotations.map((ann) => (
                                    <div key={ann.id} className="flex items-start justify-between gap-2 p-2 bg-white rounded-lg border border-gray-100/60 shadow-4xs">
                                      <div className="min-w-0 flex-1 space-y-0.5">
                                        <div className="flex items-center gap-1">
                                          {ann.dataPointLabel ? (
                                            <span className="text-[8px] font-mono font-black uppercase tracking-wider bg-indigo-50 text-indigo-700 px-1 py-0.5 rounded-sm">
                                              Pinned: {ann.dataPointLabel}
                                            </span>
                                          ) : (
                                            <span className="text-[8px] font-mono font-black uppercase tracking-wider bg-slate-200 text-slate-700 px-1 py-0.5 rounded-sm">
                                              Global
                                            </span>
                                          )}
                                        </div>
                                        <p className="text-xs text-gray-700 font-medium break-all font-sans leading-relaxed">{ann.text}</p>
                                      </div>
                                      {onDeleteAnnotationFromMessage && (
                                        <button
                                          type="button"
                                          onClick={() => onDeleteAnnotationFromMessage(msg.id, ann.id)}
                                          className="text-gray-400 hover:text-red-600 hover:bg-red-50 p-1 rounded-md transition"
                                        >
                                          <Trash2 size={11} />
                                        </button>
                                      )}
                                    </div>
                                  ))}
                                </div>
                              )}

                              {/* Adding Annotations Form directly inside message box */}
                              {replyingToMessageId === msg.id && onAddAnnotationToMessage && (
                                <div className="space-y-2 pt-2 border-t border-gray-100/60">
                                  <div className="flex flex-col sm:flex-row gap-1.5">
                                    <input
                                      type="text"
                                      placeholder="Comment or indicator note..."
                                      value={inlineAnnText}
                                      onChange={(e) => setInlineAnnText(e.target.value)}
                                      className="flex-1 text-xs px-2 py-1.5 border border-gray-200 rounded-md bg-white text-gray-800"
                                      onKeyDown={(e) => {
                                        if (e.key === "Enter" && inlineAnnText.trim()) {
                                          e.preventDefault();
                                          onAddAnnotationToMessage(msg.id, inlineAnnText.trim(), inlineAnnPoint || undefined);
                                          setInlineAnnText("");
                                          setInlineAnnPoint("");
                                        }
                                      }}
                                    />
                                    <select
                                      value={inlineAnnPoint}
                                      onChange={(e) => setInlineAnnPoint(e.target.value)}
                                      className="text-[11px] p-1.5 border border-gray-200 rounded-md bg-white text-gray-700 font-semibold"
                                    >
                                      <option value="">Global Note</option>
                                      {msg.chart.data.map((row, idx) => {
                                        const v = String(row[msg.chart!.xKey]);
                                        return <option key={idx} value={v}>{v}</option>;
                                      })}
                                    </select>
                                  </div>
                                  <div className="flex justify-end pr-0.5">
                                    <button
                                      type="button"
                                      onClick={() => {
                                        if (inlineAnnText.trim()) {
                                          onAddAnnotationToMessage(msg.id, inlineAnnText.trim(), inlineAnnPoint || undefined);
                                          setInlineAnnText("");
                                          setInlineAnnPoint("");
                                        }
                                      }}
                                      disabled={!inlineAnnText.trim()}
                                      className="bg-indigo-600 hover:bg-indigo-700 text-white text-[10px] font-bold px-3 py-1.5 rounded-md transition disabled:opacity-45"
                                    >
                                      Attach Note
                                    </button>
                                  </div>
                                </div>
                              )}
                            </div>
                          </div>
                        )}

                        {/* Grounding Metadata Links */}
                        {!isUser && msg.sources && msg.sources.length > 0 && (
                          <div className="mt-3.5 pt-3 border-t border-gray-100 space-y-1 select-none">
                            <span className="block text-[10px] font-mono text-gray-400 uppercase tracking-wider font-semibold">
                              Web Citations
                            </span>
                            <div className="flex flex-wrap gap-2">
                              {msg.sources.map((src, i) => (
                                <a
                                  key={i}
                                  href={src.uri}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1 text-[10px] font-semibold text-indigo-600 bg-indigo-50 border border-indigo-100 rounded-md px-2 py-0.5 hover:bg-indigo-100 transition max-w-[180px] truncate"
                                >
                                  <span>{src.title}</span>
                                  <ExternalLink size={8} />
                                </a>
                              ))}
                            </div>
                          </div>
                        )}
                      </>
                    )}
                  </div>

                  {/* User Avatar */}
                  {isUser && (
                    <div className="w-8 h-8 rounded-full bg-slate-900 text-white flex items-center justify-center font-bold text-xs shrink-0 font-sans uppercase">
                      Me
                    </div>
                  )}
                </div>
              );
            })}

            {/* Global floating stream loader */}
            {isThinking && messages.length > 0 && 
              messages[messages.length - 1].role === "user" && (
                <div className="flex gap-4">
                  <div className="w-8 h-8 rounded-full bg-indigo-50 text-indigo-700 flex items-center justify-center font-bold text-xs shrink-0 shadow-3xs border border-indigo-100">
                    C
                  </div>
                  <div className="bg-gray-50 border border-gray-100 rounded-2xl p-4 max-w-[85%] text-left">
                    <div className="flex items-center gap-2 py-1.5 px-1.5">
                      <span className="w-1.5 h-1.5 bg-indigo-600 rounded-full animate-bounce" />
                      <span className="w-1.5 h-1.5 bg-indigo-600 rounded-full animate-bounce [animation-delay:0.2s]" />
                      <span className="w-1.5 h-1.5 bg-indigo-600 rounded-full animate-bounce [animation-delay:0.4s]" />
                      <span className="text-xs text-indigo-700 font-semibold font-mono tracking-wider ml-1">
                        Formulating charts and summaries...
                      </span>
                    </div>
                  </div>
                </div>
              )}

            <div ref={scrollRef} />
          </div>
        )}
      </div>

      {/* Input Composer Panel */}
      <div className="p-4 border-t border-gray-100 bg-white shadow-2xs">
        <form onSubmit={onSubmit} className="max-w-3xl mx-auto space-y-2.5">
          {activeDatasetName && (
            <div className="flex items-center justify-between bg-emerald-50 border border-emerald-100 rounded-lg px-3 py-1.5 max-w-sm animate-fade-in">
              <div className="flex items-center gap-1.5">
                <Grid size={13} className="text-emerald-700" />
                <span className="text-[11px] font-semibold text-emerald-800">
                  Attached CSV Data: {activeDatasetName}
                </span>
              </div>
            </div>
          )}

          <div className="relative flex items-center border border-gray-200 focus-within:border-indigo-500 focus-within:ring-1 focus-within:ring-indigo-500 rounded-xl bg-white shadow-3xs overflow-hidden transition">
            <textarea
              rows={1}
              value={inputValue}
              onChange={(e) => onInputChange(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  onSubmit(e);
                }
              }}
              placeholder={
                activeDatasetName 
                  ? "Analyze this loaded CSV dataset (e.g., 'visualize total columns', 'render metric averages as bar chart')..."
                  : "Type standard prompts or statistics ideas (e.g. 'draw EV sales trends area chart 2024-2030')..."
              }
              className="flex-1 text-sm text-gray-800 p-4 pr-12 outline-hidden border-0 py-3.5 bg-transparent resize-none leading-relaxed placeholder-gray-400 font-sans"
            ></textarea>
            
            <button
              type="submit"
              disabled={!inputValue.trim() || isThinking}
              id="chat-send-btn"
              className="absolute right-3.5 p-2 rounded-lg bg-gray-900 border border-gray-800 text-white hover:bg-gray-800 active:scale-[0.98] disabled:bg-gray-50 disabled:border-gray-100 disabled:text-gray-300 transition shrink-0 cursor-pointer shadow-sm"
              title="Send Message"
            >
              <Send size={15} />
            </button>
          </div>
          
          <div className="flex items-center justify-between text-[10px] font-mono text-gray-400 px-1">
            <span>Shift + Enter for new lines</span>
            <span>Backed by gemini-3.5-flash</span>
          </div>
        </form>
      </div>
    </div>
  );
}
