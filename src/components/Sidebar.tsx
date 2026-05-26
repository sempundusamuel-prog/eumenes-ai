import React, { useRef, useState } from "react";
import { 
  Plus, 
  MessageSquare, 
  Trash2, 
  Settings, 
  Database, 
  FileSpreadsheet, 
  Upload, 
  X, 
  Check, 
  TrendingUp, 
  Grid 
} from "lucide-react";
import { ChatSession, CustomDataset } from "../types";
import { parseCSV } from "../lib/chartParser";
import { motion, AnimatePresence } from "motion/react";

interface SidebarProps {
  sessions: ChatSession[];
  activeSessionId: string | null;
  onSelectSession: (id: string) => void;
  onNewSession: () => void;
  onDeleteSession: (id: string) => void;
  onUploadDataset: (dataset: CustomDataset) => void;
  activeDataset: CustomDataset | null;
  onClearDataset: () => void;
  userEmail?: string;
}

export default function Sidebar({
  sessions,
  activeSessionId,
  onSelectSession,
  onNewSession,
  onDeleteSession,
  onUploadDataset,
  activeDataset,
  onClearDataset,
  userEmail,
}: SidebarProps) {
  const [showUploader, setShowUploader] = useState(false);
  const [pastedCSV, setPastedCSV] = useState("");
  const [fileName, setFileName] = useState("");
  const [uploadError, setUploadError] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setFileName(file.name);
    const reader = new FileReader();
    reader.onload = (event) => {
      const text = event.target?.result as string;
      processRawCSV(file.name, text);
    };
    reader.onerror = () => {
      setUploadError("Unable to read this file.");
    };
    reader.readAsText(file);
  };

  const processRawCSV = (name: string, text: string) => {
    try {
      if (!text.trim()) {
        setUploadError("The dataset is empty.");
        return;
      }
      const { headers, rows } = parseCSV(text);
      if (headers.length === 0 || rows.length === 0) {
        setUploadError("Failed to detect valid columns and rows.");
        return;
      }
      onUploadDataset({
        name,
        headers,
        rows,
      });
      setPastedCSV("");
      setFileName("");
      setShowUploader(false);
      setUploadError("");
    } catch (err) {
      setUploadError("Failed to parse this data standard.");
    }
  };

  const submitPastedCSV = () => {
    if (!pastedCSV.trim()) {
      setUploadError("Please paste some comma-separated values first.");
      return;
    }
    processRawCSV("Pasted Dataset", pastedCSV);
  };

  return (
    <aside className="w-80 h-full border-r border-[#e2e8f0] bg-[#f8fafc] flex flex-col shrink-0 select-none">
      {/* Brand Header */}
      <div className="p-4 border-b border-[#e2e8f0] flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="p-1.5 rounded-lg bg-emerald-600 text-white flex items-center justify-center shadow-sm">
            <TrendingUp size={20} className="stroke-[2.5]" />
          </div>
          <div>
            <h1 className="font-sans font-semibold tracking-tight text-gray-900 text-sm">ChartGPT</h1>
            <p className="text-[10px] font-mono text-gray-500 font-medium">CONVERSATIONAL ANALYST</p>
          </div>
        </div>
      </div>

      {/* Primary Actions */}
      <div className="p-3 space-y-2 flex-col">
        <button
          id="new-chat-btn"
          onClick={onNewSession}
          className="w-full flex items-center justify-center gap-2 py-2 px-3 text-sm font-medium text-white bg-gray-900 rounded-lg shadow-sm hover:bg-gray-800 active:scale-[0.98] transition"
        >
          <Plus size={16} />
          <span>New Chat Session</span>
        </button>

        <button
          id="toggle-upload-btn"
          onClick={() => setShowUploader(true)}
          className="w-full flex items-center justify-center gap-2 py-2 px-3 text-sm font-medium text-gray-700 bg-white border border-gray-200 rounded-lg shadow-xs hover:bg-gray-50 active:scale-[0.98] transition"
        >
          <FileSpreadsheet size={16} className="text-emerald-600" />
          <span>Load CSV/JSON Data</span>
        </button>
      </div>

      {/* Custom Dataset Badge */}
      <AnimatePresence>
        {activeDataset && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            className="mx-3 p-3 bg-emerald-50 border border-emerald-100 rounded-lg flex items-start gap-2.5 shadow-2xs relative"
          >
            <div className="p-1.5 bg-emerald-100 text-emerald-800 rounded-md">
              <Database size={15} />
            </div>
            <div className="flex-1 min-w-0 pr-4">
              <span className="block text-xs font-semibold text-emerald-900 truncate">
                {activeDataset.name}
              </span>
              <span className="block text-[10px] font-mono text-emerald-700 mt-0.5">
                {activeDataset.rows.length} rows loaded | {activeDataset.headers.length} headers
              </span>
            </div>
            <button
              onClick={onClearDataset}
              className="absolute top-2 right-2 text-emerald-400 hover:text-emerald-600 p-0.5 rounded-md transition"
              title="Clear Active Dataset"
            >
              <X size={14} />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Chat History Section */}
      <div className="flex-1 overflow-y-auto px-3 py-4 space-y-1.5 min-h-0">
        <div className="flex items-center justify-between px-2 mb-2">
          <span className="text-xs font-mono font-semibold tracking-wider text-gray-400">CHATS</span>
          <span className="text-[10px] bg-gray-100 text-gray-500 font-mono font-medium px-1.5 py-0.5 rounded">
            {sessions.length}
          </span>
        </div>

        {sessions.length === 0 ? (
          <div className="p-6 text-center text-xs text-gray-400 font-sans italic">
            No active histories
          </div>
        ) : (
          sessions.map((session) => {
            const isActive = session.id === activeSessionId;
            return (
              <div
                key={session.id}
                className={`group relative flex items-center justify-between rounded-lg px-3 py-2 text-sm transition ${
                  isActive
                    ? "bg-[#e2e8f0] text-gray-900 font-medium shadow-2xs"
                    : "text-gray-600 hover:bg-[#f1f5f9] hover:text-gray-900"
                }`}
              >
                <button
                  id={`session-select-${session.id}`}
                  onClick={() => onSelectSession(session.id)}
                  className="flex-1 flex items-center gap-2.5 text-left truncate cursor-pointer z-10"
                >
                  <MessageSquare size={15} className={isActive ? "text-gray-900" : "text-gray-400"} />
                  <span className="truncate pr-4">{session.title}</span>
                </button>

                <button
                  id={`session-delete-${session.id}`}
                  onClick={(e) => {
                    e.stopPropagation();
                    onDeleteSession(session.id);
                  }}
                  className="absolute right-2 opacity-0 group-hover:opacity-100 text-gray-400 hover:text-red-600 p-1 rounded-md transition"
                  title="Delete session"
                >
                  <Trash2 size={13} />
                </button>
              </div>
            );
          })
        )}
      </div>

      {/* Dataset Sandbox Modal */}
      <AnimatePresence>
        {showUploader && (
          <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ scale: 0.96, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.96, opacity: 0 }}
              className="bg-white rounded-xl shadow-xl w-full max-w-lg overflow-hidden border border-gray-100"
            >
              <div className="p-4 border-b border-gray-100 flex items-center justify-between bg-gray-50">
                <div className="flex items-center gap-2">
                  <Database size={18} className="text-emerald-600" />
                  <span className="font-sans font-semibold text-gray-900 text-sm">Data Visualizer Sandbox</span>
                </div>
                <button
                  onClick={() => {
                    setShowUploader(false);
                    setUploadError("");
                  }}
                  className="text-gray-400 hover:text-gray-600 p-1 rounded-md"
                >
                  <X size={18} />
                </button>
              </div>

              <div className="p-4 space-y-4">
                {uploadError && (
                  <div className="p-2.5 bg-red-50 border border-red-100 rounded-lg text-xs text-red-700 font-medium">
                    {uploadError}
                  </div>
                )}

                {/* File Drop Area */}
                <div className="border-2 border-dashed border-gray-200 rounded-xl p-5 text-center bg-gray-50/50 hover:bg-gray-50 transition relative">
                  <input
                    type="file"
                    ref={fileInputRef}
                    onChange={handleFileUpload}
                    accept=".csv,.json,.txt"
                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                  />
                  <div className="flex flex-col items-center gap-2">
                    <div className="p-2 bg-emerald-100 text-emerald-800 rounded-full">
                      <Upload size={18} />
                    </div>
                    <span className="text-xs text-gray-700 font-medium">
                      {fileName ? fileName : "Drag & drop or browse raw CSV file"}
                    </span>
                    <span className="text-[10px] text-gray-400 font-mono">
                      Accepts .csv, .json, or raw text datasets
                    </span>
                  </div>
                </div>

                <div className="relative flex py-1 items-center">
                  <div className="flex-grow border-t border-gray-100"></div>
                  <span className="flex-shrink mx-3 text-[10px] font-mono font-medium text-gray-400">OR PASTE RAW CSV</span>
                  <div className="flex-grow border-t border-gray-100"></div>
                </div>

                {/* Paste Area */}
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-gray-500 font-sans">CSV Text Editor</label>
                  <textarea
                    rows={6}
                    value={pastedCSV}
                    onChange={(e) => setPastedCSV(e.target.value)}
                    placeholder="year,sales,profit&#10;2021,45000,12000&#10;2022,54000,16500&#10;2023,68000,21000&#10;2024,84000,31200"
                    className="w-full text-xs font-mono p-3 border border-gray-200 rounded-lg focus:outline-hidden focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 shadow-3xs"
                  ></textarea>
                </div>
              </div>

              <div className="p-4 bg-gray-50 border-t border-gray-100 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    setShowUploader(false);
                    setUploadError("");
                  }}
                  className="px-4 py-2 text-xs font-medium text-gray-500 hover:text-gray-700 transition"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={submitPastedCSV}
                  className="flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg shadow-sm transition"
                >
                  <Check size={14} />
                  <span>Parse & Analyze</span>
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Profile/About Footer */}
      <div className="p-3 border-t border-[#e2e8f0] bg-white text-xs space-y-2">
        <div className="flex items-center gap-2.5 px-1 py-1">
          <div className="w-8 h-8 rounded-full bg-emerald-100 text-emerald-800 flex items-center justify-center font-bold text-xs ring-2 ring-white shadow-2xs">
            {userEmail ? userEmail[0].toUpperCase() : "U"}
          </div>
          <div className="min-w-0 flex-1">
            <span className="block text-xs font-semibold text-gray-900 truncate">
              {userEmail ? userEmail.split("@")[0] : "Active Workspace User"}
            </span>
            <span className="block text-[10px] text-gray-400 font-mono truncate">
              {userEmail || "anonymous_session"}
            </span>
          </div>
        </div>
      </div>
    </aside>
  );
}
