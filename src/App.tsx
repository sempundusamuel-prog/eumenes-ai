import React, { useState, useEffect } from "react";
import { ChatSession, Message, ChartInfo, CustomDataset } from "./types";
import Sidebar from "./components/Sidebar";
import ChatView from "./components/ChatView";
import ChartView from "./components/ChartView";
import { parseChartFromResponse } from "./lib/chartParser";
import { Plus, BarChart3, TrendingUp, AlertCircle, X } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";

const LOCAL_STORAGE_KEY = "chartgpt_session_histories";

export default function App() {
  const [sessions, setSessions] = useState<ChatSession[]>([]);
  const [activeSessionId, setActiveSessionId] = useState<string | null>(null);
  const [activeDataset, setActiveDataset] = useState<CustomDataset | null>(null);
  const [activeChart, setActiveChart] = useState<ChartInfo | null>(null);
  const [inputValue, setInputValue] = useState("");
  const [isThinking, setIsThinking] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);

  // Load chat histories on boot
  useEffect(() => {
    const raw = localStorage.getItem(LOCAL_STORAGE_KEY);
    if (raw) {
      try {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) {
          setSessions(parsed);
          setActiveSessionId(parsed[0].id);
          return;
        }
      } catch (err) {
        console.warn("Stale local storage data, resetting.", err);
      }
    }

    // Default Fallback Initial Chat
    const initialSession: ChatSession = {
      id: "initial_convo_slug",
      title: "Quarterly Revenue Visuals",
      createdAt: new Date().toISOString(),
      messages: [
        {
          id: "welcome_msg",
          role: "model",
          text: "Hi there! I am **ChartGPT**, your conversational visual data analyst.\n\nI can analyze spreadsheets, lists, projections, or standard user requests, and turn them directly into beautiful interactive charts and tables.\n\nYou can use my suggested templates below to see me in action, or upload a custom CSV/JSON file to summarize stats instantly!",
          timestamp: new Date().toISOString(),
          chart: {
            type: "bar",
            title: "Tech Sector Quarterly Revenue",
            xKey: "company",
            yKeys: ["revenue", "profit"],
            data: [
              { company: "Apple", revenue: 90.7, profit: 24.1 },
              { company: "Microsoft", revenue: 61.9, profit: 21.9 },
              { company: "Google", revenue: 80.5, profit: 23.6 },
              { company: "Meta", revenue: 36.4, profit: 12.3 },
            ],
            description: "A summary chart of major tech company revenues and profits in billions."
          }
        }
      ]
    };

    setSessions([initialSession]);
    setActiveSessionId(initialSession.id);
  }, []);

  // Save chat histories when updated
  const saveSessionsToCache = (updatedSessions: ChatSession[]) => {
    setSessions(updatedSessions);
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(updatedSessions));
  };

  const getActiveSession = (): ChatSession | undefined => {
    return sessions.find((s) => s.id === activeSessionId);
  };

  // Select Conversational Session
  const handleSelectSession = (id: string) => {
    setActiveSessionId(id);
    setApiError(null);
    // Find if active session has an existing chart to pre-load
    const session = sessions.find((s) => s.id === id);
    if (session) {
      // Find the last model message containing a chart object
      const lastChartMsg = [...session.messages]
        .reverse()
        .find((m) => m.role === "model" && m.chart);
      if (lastChartMsg && lastChartMsg.chart) {
        setActiveChart(lastChartMsg.chart);
      } else {
        setActiveChart(null);
      }
    }
  };

  // Clear Session histories
  const handleDeleteSession = (id: string) => {
    const updated = sessions.filter((s) => s.id !== id);
    saveSessionsToCache(updated);

    if (activeSessionId === id) {
      if (updated.length > 0) {
        setActiveSessionId(updated[0].id);
      } else {
        setActiveSessionId(null);
        setActiveChart(null);
      }
    }
  };

  // Add standard new session
  const handleNewSession = () => {
    const freshSession: ChatSession = {
      id: `session_${Date.now()}`,
      title: "New AI Analysis",
      createdAt: new Date().toISOString(),
      messages: [
        {
          id: `greet_${Date.now()}`,
          role: "model",
          text: "What statistics or data ideas can I draw for you today? Ask me to write comparative lists or analyze numeric aggregates.",
          timestamp: new Date().toISOString(),
        }
      ]
    };

    const updated = [freshSession, ...sessions];
    saveSessionsToCache(updated);
    setActiveSessionId(freshSession.id);
    setActiveChart(null);
    setApiError(null);
  };

  // File Uploader Handler
  const handleUploadDataset = async (dataset: CustomDataset) => {
    setActiveDataset(dataset);
    setApiError(null);

    // Create a new convo specifically for this analytical file
    const fileSession: ChatSession = {
      id: `dataset_convo_${Date.now()}`,
      title: `Dataset: ${dataset.name}`,
      createdAt: new Date().toISOString(),
      messages: [
        {
          id: `user_init_${Date.now()}`,
          role: "user",
          text: `Loaded dataset: "${dataset.name}" with columns: [${dataset.headers.join(", ")}]`,
          timestamp: new Date().toISOString(),
        },
        {
          id: `thinking_${Date.now()}`,
          role: "model",
          text: "Analyzing structure and sample fields...",
          timestamp: new Date().toISOString(),
          isThinking: true,
        }
      ]
    };

    // Prepend to sessions
    const updated = [fileSession, ...sessions];
    saveSessionsToCache(updated);
    setActiveSessionId(fileSession.id);
    setIsThinking(true);

    try {
      // Query specific CSV analysis endpoint on Express backend
      const res = await fetch("/api/analyze-dataset", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          filename: dataset.name,
          sampleData: dataset.rows.slice(0, 8), // Provide up to first 8 rows as representative context
          fileStructure: {
            headers: dataset.headers,
            rowCount: dataset.rows.length,
          }
        }),
      });

      if (!res.ok) {
        throw new Error("Analysis failed. Please verify API configuration permissions.");
      }

      const data = await res.json();
      const parsedOutput = parseChartFromResponse(data.text);

      const responseMessage: Message = {
        id: `ai_file_res_${Date.now()}`,
        role: "model",
        text: parsedOutput.cleanText,
        timestamp: new Date().toISOString(),
        chart: parsedOutput.chart,
      };

      // Switchen from placeholder to real message
      const finalizedMessages = [fileSession.messages[0], responseMessage];
      const nextSessions = updated.map((s) => {
        if (s.id === fileSession.id) {
          return { ...s, messages: finalizedMessages };
        }
        return s;
      });

      saveSessionsToCache(nextSessions);
      if (parsedOutput.chart) {
        setActiveChart(parsedOutput.chart);
      }
    } catch (err: any) {
      console.error(err);
      setApiError("Express analytical sandbox was unable to analyze this file structure.");
    } finally {
      setIsThinking(false);
    }
  };

  const handleClearDataset = () => {
    setActiveDataset(null);
  };

  // Send Conversational Prompt
  const handleSendMessage = async (e?: React.FormEvent, directText?: string) => {
    if (e) e.preventDefault();

    const textToSend = directText || inputValue;
    if (!textToSend.trim() || isThinking) return;

    setApiError(null);
    setInputValue("");

    let currentSessionId = activeSessionId;
    let nextSessions = [...sessions];

    // If there is no active session, create one
    if (!currentSessionId) {
      const freshId = `session_${Date.now()}`;
      const freshSession: ChatSession = {
        id: freshId,
        title: textToSend.substring(0, 24) + "...",
        createdAt: new Date().toISOString(),
        messages: [],
      };
      nextSessions = [freshSession, ...nextSessions];
      currentSessionId = freshId;
      setActiveSessionId(freshId);
    }

    const matchedSession = nextSessions.find((s) => s.id === currentSessionId);
    if (!matchedSession) return;

    // Add User Message
    const userMsg: Message = {
      id: `user_msg_${Date.now()}`,
      role: "user",
      text: textToSend,
      timestamp: new Date().toISOString(),
    };

    matchedSession.messages = [...matchedSession.messages, userMsg];

    // Rename chat from user's first query if it was named "New AI Analysis"
    if (matchedSession.title === "New AI Analysis" || matchedSession.title.length < 5) {
      matchedSession.title = textToSend.substring(0, 28) + (textToSend.length > 28 ? "..." : "");
    }

    saveSessionsToCache(nextSessions);
    setIsThinking(true);

    try {
      // Dispatches request to the full-stack server chat endpoint
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: matchedSession.messages.map((m) => ({
            role: m.role,
            text: m.text,
          })),
        }),
      });

      if (!response.ok) {
        throw new Error("Failed to receive feedback from backend. Verify secrets setup.");
      }

      const data = await response.json();
      const parsedOutput = parseChartFromResponse(data.text);

      const aiMsg: Message = {
        id: `ai_msg_${Date.now()}`,
        role: "model",
        text: parsedOutput.cleanText,
        timestamp: new Date().toISOString(),
        chart: parsedOutput.chart,
        sources: data.sources || [],
      };

      matchedSession.messages = [...matchedSession.messages, aiMsg];
      saveSessionsToCache(nextSessions);

      // Auto load the chart in visualization workbook if visual data was parsed
      if (parsedOutput.chart) {
        setActiveChart(parsedOutput.chart);
      }
    } catch (err: any) {
      console.error(err);
      setApiError("Unable to produce response. Please check that GEMINI_API_KEY is configured in the Secrets workspace.");
    } finally {
      setIsThinking(false);
    }
  };

  const handleSelectSuggestion = (promptText: string) => {
    handleSendMessage(undefined, promptText);
  };

  const handleSelectChart = (chart: ChartInfo) => {
    setActiveChart(chart);
    setApiError(null);
  };

  // Add Annotation directly to the actively displayed chart
  const handleAddAnnotation = (text: string, dataPointLabel?: string) => {
    if (!activeChart) return;

    const newAnnotation = {
      id: `annotation_${Date.now()}`,
      text,
      timestamp: new Date().toISOString(),
      dataPointLabel,
    };

    const updatedChart: ChartInfo = {
      ...activeChart,
      annotations: [...(activeChart.annotations || []), newAnnotation],
    };

    setActiveChart(updatedChart);

    // Sync back to historical messages inside active session
    if (activeSessionId) {
      const updatedSessions = sessions.map((session) => {
        if (session.id === activeSessionId) {
          const updatedMessages = session.messages.map((m) => {
            if (m.role === "model" && m.chart && m.chart.title === activeChart.title) {
              return {
                ...m,
                chart: {
                  ...m.chart,
                  annotations: [...(m.chart.annotations || []), newAnnotation],
                },
              };
            }
            return m;
          });
          return {
            ...session,
            messages: updatedMessages,
          };
        }
        return session;
      });
      setSessions(updatedSessions);
      saveSessionsToCache(updatedSessions);
    }
  };

  // Delete Annotation from the actively displayed chart
  const handleDeleteAnnotation = (annotationId: string) => {
    if (!activeChart) return;

    const updatedChart: ChartInfo = {
      ...activeChart,
      annotations: (activeChart.annotations || []).filter((ann) => ann.id !== annotationId),
    };

    setActiveChart(updatedChart);

    // Sync back to historical messages inside active session
    if (activeSessionId) {
      const updatedSessions = sessions.map((session) => {
        if (session.id === activeSessionId) {
          const updatedMessages = session.messages.map((m) => {
            if (m.role === "model" && m.chart && m.chart.title === activeChart.title) {
              return {
                ...m,
                chart: {
                  ...m.chart,
                  annotations: (m.chart.annotations || []).filter((ann) => ann.id !== annotationId),
                },
              };
            }
            return m;
          });
          return {
            ...session,
            messages: updatedMessages,
          };
        }
        return session;
      });
      setSessions(updatedSessions);
      saveSessionsToCache(updatedSessions);
    }
  };

  // Add Annotation to a specific message's chart directly within threads
  const handleAddAnnotationToMessage = (messageId: string, text: string, dataPointLabel?: string) => {
    const newAnnotation = {
      id: `annotation_${Date.now()}`,
      text,
      timestamp: new Date().toISOString(),
      dataPointLabel,
    };

    const updatedSessions = sessions.map((session) => {
      if (session.id === activeSessionId) {
        const updatedMessages = session.messages.map((m) => {
          if (m.id === messageId && m.chart) {
            const updatedChart = {
              ...m.chart,
              annotations: [...(m.chart.annotations || []), newAnnotation],
            };
            // Also update activeChart if this is the currently loaded activeChart
            if (activeChart && activeChart.title === m.chart.title) {
              setActiveChart(updatedChart);
            }
            return {
              ...m,
              chart: updatedChart,
            };
          }
          return m;
        });
        return {
          ...session,
          messages: updatedMessages,
        };
      }
      return session;
    });

    setSessions(updatedSessions);
    saveSessionsToCache(updatedSessions);
  };

  // Delete Annotation from a specific message's chart directly within threads
  const handleDeleteAnnotationFromMessage = (messageId: string, annotationId: string) => {
    const updatedSessions = sessions.map((session) => {
      if (session.id === activeSessionId) {
        const updatedMessages = session.messages.map((m) => {
          if (m.id === messageId && m.chart) {
            const updatedChart = {
              ...m.chart,
              annotations: (m.chart.annotations || []).filter((ann) => ann.id !== annotationId),
            };
            // Also update activeChart if this is the currently loaded activeChart
            if (activeChart && activeChart.title === m.chart.title) {
              setActiveChart(updatedChart);
            }
            return {
              ...m,
              chart: updatedChart,
            };
          }
          return m;
        });
        return {
          ...session,
          messages: updatedMessages,
        };
      }
      return session;
    });

    setSessions(updatedSessions);
    saveSessionsToCache(updatedSessions);
  };

  const activeSession = getActiveSession();

  return (
    <div className="flex h-screen bg-[#f1f5f9] font-sans antialiased overflow-hidden">
      {/* Sidebar Panel */}
      <Sidebar
        sessions={sessions}
        activeSessionId={activeSessionId}
        onSelectSession={handleSelectSession}
        onNewSession={handleNewSession}
        onDeleteSession={handleDeleteSession}
        onUploadDataset={handleUploadDataset}
        activeDataset={activeDataset}
        onClearDataset={handleClearDataset}
        userEmail="godzillagoz06@gmail.com"
      />

      {/* Main Workspace Frame */}
      <main className="flex-grow flex h-full relative overflow-hidden bg-white min-w-0">
        <div className="flex flex-1 h-full min-w-0">
          
          {/* Conversational Feed section */}
          <div className={`flex flex-col h-full border-r border-[#f1f5f9] transition-all duration-300 min-w-0 ${
            activeChart ? "w-full md:w-[48%]" : "w-full"
          }`}>
            {/* Global Error Banner */}
            {apiError && (
              <div className="m-3 p-3 bg-red-50 border border-red-100 rounded-xl flex items-start gap-2.5 animate-bounce-once select-none">
                <AlertCircle size={16} className="text-red-700 shrink-0 mt-0.5" />
                <div className="flex-1 text-xs">
                  <span className="block font-bold text-red-900 leading-tight">Interaction Error</span>
                  <span className="block text-red-700 mt-0.5 leading-normal">{apiError}</span>
                </div>
                <button
                  onClick={() => setApiError(null)}
                  className="text-red-400 hover:text-red-600 rounded-md p-0.5"
                >
                  <X size={14} />
                </button>
              </div>
            )}

             <ChatView
              messages={activeSession ? activeSession.messages : []}
              inputValue={inputValue}
              onInputChange={setInputValue}
              onSubmit={handleSendMessage}
              onSelectSuggestion={handleSelectSuggestion}
              onSelectChart={handleSelectChart}
              isThinking={isThinking}
              activeDatasetName={activeDataset?.name}
              onAddAnnotationToMessage={handleAddAnnotationToMessage}
              onDeleteAnnotationFromMessage={handleDeleteAnnotationFromMessage}
            />
          </div>

          {/* Visual Workspace Data Canvas Dashboard */}
          <AnimatePresence>
            {activeChart && (
              <motion.div
                initial={{ width: 0, opacity: 0 }}
                animate={{ width: "52%", opacity: 1 }}
                exit={{ width: 0, opacity: 0 }}
                transition={{ duration: 0.25, ease: "easeOut" }}
                className="hidden md:flex flex-col h-full bg-[#f8fafc] border-l border-gray-100 p-4 shrink-0 overflow-hidden"
              >
                <ChartView
                  chart={activeChart}
                  onClose={() => setActiveChart(null)}
                  onAddAnnotation={handleAddAnnotation}
                  onDeleteAnnotation={handleDeleteAnnotation}
                />
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </main>

      {/* Mobile Drawer Trigger/Fallback view */}
      {activeChart && (
        <div className="md:hidden fixed bottom-18 right-4 z-40">
          <button
            onClick={() => {
              // Standard toggle dialog
              alert(`Chart visualization is active: "${activeChart.title}". For the ultimate side-by-side experience, please view on desktop or split screen!`);
            }}
            className="p-3 bg-emerald-600 border border-emerald-500 text-white rounded-full shadow-lg flex items-center justify-center animate-pulse"
            title="Active Visualization Available"
          >
            <BarChart3 size={20} />
          </button>
        </div>
      )}
    </div>
  );
}
