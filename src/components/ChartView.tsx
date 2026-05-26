import { useState, useMemo } from "react";
import { 
  BarChart, Bar, 
  LineChart, Line, 
  AreaChart, Area, 
  PieChart, Pie, 
  RadarChart, Radar, PolarGrid, PolarAngleAxis, PolarRadiusAxis,
  ScatterChart, Scatter,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, Cell,
  ReferenceLine
} from "recharts";
import { 
  BarChart3, 
  TrendingUp, 
  AreaChart as AreaIcon, 
  PieChart as PieIcon, 
  Radio, 
  ScatterChart as ScatterIcon,
  Table, 
  Code2, 
  Download, 
  Calculator, 
  Palette, 
  Filter, 
  X,
  Sparkles,
  Plus,
  Trash2,
  Tag
} from "lucide-react";
import { ChartInfo } from "../types";

interface ChartViewProps {
  chart: ChartInfo;
  onClose?: () => void;
  onAddAnnotation?: (text: string, dataPointLabel?: string) => void;
  onDeleteAnnotation?: (annotationId: string) => void;
}

// Creative Color Themes
const COLOR_THEMES = {
  emerald: {
    name: "Slate Emerald",
    colors: ["#059669", "#10b981", "#34d399", "#6ee7b7", "#a7f3d0"],
    accent: "#047857",
    bg: "bg-emerald-50 text-emerald-800",
  },
  neon: {
    name: "Neon Cyan",
    colors: ["#06b6d4", "#3b82f6", "#6366f1", "#8b5cf6", "#a78bfa"],
    accent: "#0891b2",
    bg: "bg-cyan-50 text-cyan-800",
  },
  amber: {
    name: "Warm Amber",
    colors: ["#d97706", "#f59e0b", "#fbbf24", "#fcd34d", "#fef3c7"],
    accent: "#b45309",
    bg: "bg-amber-50 text-amber-800",
  },
  rose: {
    name: "Twilight Rose",
    colors: ["#db2777", "#ec4899", "#f43f5e", "#f472b6", "#fbcfe8"],
    accent: "#be185d",
    bg: "bg-pink-50 text-pink-800",
  },
};

type ThemeKey = keyof typeof COLOR_THEMES;

export default function ChartView({ 
  chart, 
  onClose,
  onAddAnnotation,
  onDeleteAnnotation
}: ChartViewProps) {
  const [chartType, setChartType] = useState<ChartInfo["type"]>(chart.type);
  const [activeTab, setActiveTab] = useState<"visualization" | "grid" | "raw">("visualization");
  const [activeTheme, setActiveTheme] = useState<ThemeKey>("neon");
  const [searchFilter, setSearchFilter] = useState("");
  const [selectedYKey, setSelectedYKey] = useState<string>(chart.yKeys[0] || "");
  const [newAnnotationText, setNewAnnotationText] = useState("");
  const [newAnnotationPoint, setNewAnnotationPoint] = useState("");

  const submitAnnotation = () => {
    if (!newAnnotationText.trim() || !onAddAnnotation) return;
    onAddAnnotation(newAnnotationText.trim(), newAnnotationPoint || undefined);
    setNewAnnotationText("");
  };

  const themeColors = COLOR_THEMES[activeTheme].colors;

  // Search Filter Handler
  const filteredData = useMemo(() => {
    if (!searchFilter.trim()) return chart.data;
    const q = searchFilter.toLowerCase();
    return chart.data.filter((row) => {
      return Object.values(row).some((val) => 
        String(val).toLowerCase().includes(q)
      );
    });
  }, [chart.data, searchFilter]);

  // Aggregate Calculator
  const statistics = useMemo(() => {
    if (!filteredData || filteredData.length === 0 || !selectedYKey) {
      return { min: 0, max: 0, avg: 0, count: 0 };
    }
    const values = filteredData
      .map((row) => parseFloat(row[selectedYKey]))
      .filter((v) => !isNaN(v));

    if (values.length === 0) return { min: 0, max: 0, avg: 0, count: 0 };

    const min = Math.min(...values);
    const max = Math.max(...values);
    const sum = values.reduce((acc, curr) => acc + curr, 0);
    const avg = sum / values.length;

    return {
      min: Math.round(min * 100) / 100,
      max: Math.round(max * 100) / 100,
      avg: Math.round(avg * 100) / 100,
      count: values.length,
    };
  }, [filteredData, selectedYKey]);

  // Export Data to CSV Helper
  const exportToCSV = () => {
    if (chart.data.length === 0) return;
    const headers = Object.keys(chart.data[0]);
    const csvContent = [
      headers.join(","),
      ...chart.data.map((row) => 
        headers.map((h) => `"${String(row[h]).replace(/"/g, '""')}"`).join(",")
      )
    ].join("\n");

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", `${chart.title.toLowerCase().replace(/\s+/g, "_")}_data.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const renderActiveChart = () => {
    if (filteredData.length === 0) {
      return (
        <div className="flex flex-col items-center justify-center h-72 text-gray-400 italic text-xs">
          No filtered data coordinates to render
        </div>
      );
    }

    // Pie chart needs distinct data format where each slice gets a distinct color
    if (chartType === "pie") {
      const pieData = filteredData.map((row) => ({
        name: String(row[chart.xKey]),
        value: Number(row[selectedYKey]) || 0,
      }));

      return (
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Tooltip 
              contentStyle={{ background: "#0f172a", border: "1px solid #334155", borderRadius: "8px", color: "#f8fafc" }}
            />
            <Legend verticalAlign="bottom" height={36} />
            <Pie
              data={pieData}
              dataKey="value"
              nameKey="name"
              cx="50%"
              cy="50%"
              outerRadius={100}
              label={({ name, percent }) => `${name} (${(percent * 100).toFixed(0)}%)`}
            >
              {pieData.map((entry, index) => (
                <Cell key={`cell-${index}`} fill={themeColors[index % themeColors.length]} />
              ))}
            </Pie>
          </PieChart>
        </ResponsiveContainer>
      );
    }

    if (chartType === "radar") {
      return (
        <ResponsiveContainer width="100%" height="100%">
          <RadarChart cx="50%" cy="50%" outerRadius="75%" data={filteredData}>
            <PolarGrid stroke="#e2e8f0" />
            <PolarAngleAxis dataKey={chart.xKey} tick={{ fill: "#64748b", fontSize: 11 }} />
            <PolarRadiusAxis tick={{ fill: "#64748b", fontSize: 10 }} />
            {chart.yKeys.map((yKey, index) => (
              <Radar
                key={yKey}
                name={yKey}
                dataKey={yKey}
                stroke={themeColors[index % themeColors.length]}
                fill={themeColors[index % themeColors.length]}
                fillOpacity={0.3}
              />
            ))}
            <Tooltip 
              contentStyle={{ background: "#0f172a", border: "1px solid #334155", borderRadius: "8px", color: "#f8fafc" }}
            />
            <Legend />
          </RadarChart>
        </ResponsiveContainer>
      );
    }

    if (chartType === "scatter") {
      return (
        <ResponsiveContainer width="100%" height="100%">
          <ScatterChart margin={{ top: 20, right: 20, bottom: 20, left: 20 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
            <XAxis dataKey={chart.xKey} name={chart.xKey} stroke="#94a3b8" fontSize={11} />
            <YAxis stroke="#94a3b8" fontSize={11} />
            <Tooltip cursor={{ strokeDasharray: "3 3" }} />
            <Legend />
            {chart.yKeys.map((yKey, index) => (
              <Scatter
                key={yKey}
                name={yKey}
                data={filteredData}
                fill={themeColors[index % themeColors.length]}
              />
            ))}
          </ScatterChart>
        </ResponsiveContainer>
      );
    }

    if (chartType === "area") {
      return (
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={filteredData} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
            <defs>
              {chart.yKeys.map((yKey, index) => (
                <linearGradient key={`grad-${yKey}`} id={`color-${yKey}`} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor={themeColors[index % themeColors.length]} stopOpacity={0.25} />
                  <stop offset="95%" stopColor={themeColors[index % themeColors.length]} stopOpacity={0.0} />
                </linearGradient>
              ))}
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
            <XAxis dataKey={chart.xKey} stroke="#94a3b8" fontSize={11} tickLine={false} />
            <YAxis stroke="#94a3b8" fontSize={11} tickLine={false} />
            <Tooltip 
              contentStyle={{ background: "#0f172a", border: "1px solid #334155", borderRadius: "8px", color: "#f8fafc" }}
            />
            <Legend />
            {chart.yKeys.map((yKey, index) => (
              <Area
                key={yKey}
                type="monotone"
                dataKey={yKey}
                stroke={themeColors[index % themeColors.length]}
                strokeWidth={2}
                fillOpacity={1}
                fill={`url(#color-${yKey})`}
              />
            ))}
            {chart.annotations?.map((ann) => {
              if (ann.dataPointLabel) {
                return (
                  <ReferenceLine
                    key={ann.id}
                    x={ann.dataPointLabel}
                    stroke="#8b5cf6"
                    strokeDasharray="3 3"
                    label={{
                      value: `📍 ${ann.text.substring(0, 16)}${ann.text.length > 16 ? "..." : ""}`,
                      fill: COLOR_THEMES[activeTheme].accent,
                      fontSize: 10,
                      position: "top",
                      fontWeight: "bold",
                    }}
                  />
                );
              }
              return null;
            })}
          </AreaChart>
        </ResponsiveContainer>
      );
    }

    if (chartType === "line") {
      return (
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={filteredData} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
            <XAxis dataKey={chart.xKey} stroke="#94a3b8" fontSize={11} tickLine={false} />
            <YAxis stroke="#94a3b8" fontSize={11} tickLine={false} />
            <Tooltip 
              contentStyle={{ background: "#0f172a", border: "1px solid #334155", borderRadius: "8px", color: "#f8fafc" }}
            />
            <Legend />
            {chart.yKeys.map((yKey, index) => (
              <Line
                key={yKey}
                type="monotone"
                dataKey={yKey}
                stroke={themeColors[index % themeColors.length]}
                strokeWidth={2.5}
                activeDot={{ r: 6 }}
                dot={{ strokeWidth: 1, r: 3 }}
              />
            ))}
            {chart.annotations?.map((ann) => {
              if (ann.dataPointLabel) {
                return (
                  <ReferenceLine
                    key={ann.id}
                    x={ann.dataPointLabel}
                    stroke="#8b5cf6"
                    strokeDasharray="3 3"
                    label={{
                      value: `📍 ${ann.text.substring(0, 16)}${ann.text.length > 16 ? "..." : ""}`,
                      fill: COLOR_THEMES[activeTheme].accent,
                      fontSize: 10,
                      position: "top",
                      fontWeight: "bold",
                    }}
                  />
                );
              }
              return null;
            })}
          </LineChart>
        </ResponsiveContainer>
      );
    }

    // Default: Bar
    return (
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={filteredData} margin={{ top: 10, right: 10, left: -10, bottom: 5 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
          <XAxis dataKey={chart.xKey} stroke="#94a3b8" fontSize={11} tickLine={false} />
          <YAxis stroke="#94a3b8" fontSize={11} tickLine={false} />
          <Tooltip 
            contentStyle={{ background: "#0f172a", border: "1px solid #334155", borderRadius: "8px", color: "#f8fafc" }}
          />
          <Legend />
          {chart.yKeys.map((yKey, index) => (
            <Bar
              key={yKey}
              dataKey={yKey}
              fill={themeColors[index % themeColors.length]}
              radius={[4, 4, 0, 0]}
              maxBarSize={50}
            />
          ))}
          {chart.annotations?.map((ann) => {
            if (ann.dataPointLabel) {
              return (
                <ReferenceLine
                  key={ann.id}
                  x={ann.dataPointLabel}
                  stroke="#8b5cf6"
                  strokeDasharray="3 3"
                  label={{
                    value: `📍 ${ann.text.substring(0, 16)}${ann.text.length > 16 ? "..." : ""}`,
                    fill: COLOR_THEMES[activeTheme].accent,
                    fontSize: 10,
                    position: "top",
                    fontWeight: "bold",
                  }}
                />
              );
            }
            return null;
          })}
        </BarChart>
      </ResponsiveContainer>
    );
  };

  return (
    <div id="canvas-card" className="h-full flex flex-col bg-white rounded-xl shadow-xs border border-gray-100 overflow-hidden">
      {/* Visualizer Header */}
      <div className="p-4 bg-gray-50 border-b border-gray-100 flex items-center justify-between">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="p-1.5 rounded-lg bg-indigo-50 text-indigo-700">
            <Sparkles size={16} />
          </div>
          <div className="min-w-0">
            <h2 className="font-sans font-semibold text-gray-900 text-sm truncate">{chart.title}</h2>
            <p className="text-[10px] text-gray-500 font-mono tracking-wider truncate uppercase">
              {chartType} Chart | Primary dimension: {chart.xKey}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {onClose && (
            <button
              onClick={onClose}
              className="text-gray-400 hover:text-gray-600 p-1 rounded-md transition"
              title="Close Workspace Panel"
            >
              <X size={16} />
            </button>
          )}
        </div>
      </div>

      {/* Control Strip & Tab Switcher */}
      <div className="p-3 border-b border-gray-100 bg-white flex flex-col sm:flex-row gap-3 items-start sm:items-center justify-between">
        <div className="flex items-center gap-1.5 p-1 bg-gray-100 rounded-lg">
          <button
            onClick={() => setActiveTab("visualization")}
            className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md transition ${
              activeTab === "visualization"
                ? "bg-white text-gray-900 shadow-3xs"
                : "text-gray-500 hover:text-gray-700"
            }`}
          >
            <BarChart3 size={13} />
            <span>Visualization</span>
          </button>
          <button
            onClick={() => setActiveTab("grid")}
            className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md transition ${
              activeTab === "grid"
                ? "bg-white text-gray-900 shadow-3xs"
                : "text-gray-500 hover:text-gray-700"
            }`}
          >
            <Table size={13} />
            <span>Data Grid</span>
          </button>
          <button
            onClick={() => setActiveTab("raw")}
            className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md transition ${
              activeTab === "raw"
                ? "bg-white text-gray-900 shadow-3xs"
                : "text-gray-500 hover:text-gray-700"
            }`}
          >
            <Code2 size={13} />
            <span>Raw JSON</span>
          </button>
        </div>

        {/* Global Toolbar */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Chart Type Changer */}
          {activeTab === "visualization" && (
            <div className="flex items-center gap-1 p-0.5 bg-gray-50 border border-gray-100 rounded-lg">
              <button
                onClick={() => setChartType("bar")}
                className={`p-1.5 rounded-md transition ${chartType === "bar" ? "bg-white text-indigo-700 shadow-3xs" : "text-gray-400 hover:text-gray-600"}`}
                title="Bar Chart"
              >
                <BarChart3 size={14} />
              </button>
              <button
                onClick={() => setChartType("line")}
                className={`p-1.5 rounded-md transition ${chartType === "line" ? "bg-white text-indigo-700 shadow-3xs" : "text-gray-400 hover:text-gray-600"}`}
                title="Line Chart"
              >
                <TrendingUp size={14} />
              </button>
              <button
                onClick={() => setChartType("area")}
                className={`p-1.5 rounded-md transition ${chartType === "area" ? "bg-white text-indigo-700 shadow-3xs" : "text-gray-400 hover:text-gray-600"}`}
                title="Area Chart"
              >
                <AreaIcon size={14} />
              </button>
              <button
                onClick={() => setChartType("pie")}
                className={`p-1.5 rounded-md transition ${chartType === "pie" ? "bg-white text-indigo-700 shadow-3xs" : "text-gray-400 hover:text-gray-600"}`}
                title="Pie Chart"
              >
                <PieIcon size={14} />
              </button>
              <button
                onClick={() => setChartType("radar")}
                className={`p-1.5 rounded-md transition ${chartType === "radar" ? "bg-white text-indigo-700 shadow-3xs" : "text-gray-400 hover:text-gray-600"}`}
                title="Radar Chart"
              >
                <Radio size={14} />
              </button>
              <button
                onClick={() => setChartType("scatter")}
                className={`p-1.5 rounded-md transition ${chartType === "scatter" ? "bg-white text-indigo-700 shadow-3xs" : "text-gray-400 hover:text-gray-600"}`}
                title="Scatter Chart"
              >
                <ScatterIcon size={14} />
              </button>
            </div>
          )}

          {/* Theme Palette Chooser */}
          {activeTab === "visualization" && (
            <div className="flex items-center gap-1">
              <button
                onClick={() => {
                  const themes: ThemeKey[] = ["emerald", "neon", "amber", "rose"];
                  const nextIndex = (themes.indexOf(activeTheme) + 1) % themes.length;
                  setActiveTheme(themes[nextIndex]);
                }}
                className="flex items-center gap-1.5 px-2.5 py-1.5 text-xs text-gray-600 bg-gray-50 border border-gray-100 rounded-md shadow-3xs hover:bg-gray-100 transition animate-pulse-once"
                title="Cycle Palette"
              >
                <Palette size={13} className="text-indigo-600" />
                <span className="font-medium hidden sm:inline">{COLOR_THEMES[activeTheme].name}</span>
              </button>
            </div>
          )}

          {/* Export Button */}
          <button
            onClick={exportToCSV}
            className="flex items-center gap-1.5 px-2.5 py-1.5 text-xs text-gray-600 bg-gray-50 border border-gray-100 rounded-md shadow-3xs hover:bg-gray-100 active:scale-[0.98] transition"
            title="Download CSV"
          >
            <Download size={13} />
            <span className="font-semibold hidden sm:inline">Export CSV</span>
          </button>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="flex-1 overflow-hidden flex flex-col bg-[#fdfdfd] min-h-0">
        {activeTab === "visualization" && (
          <div className="flex-1 flex flex-col p-4 overflow-y-auto">
            {/* Quick Filter Bar */}
            <div className="mb-3 flex flex-wrap gap-2 items-center justify-between">
              <div className="flex items-center gap-1.5 bg-white border border-gray-100 rounded-lg px-2.5 py-1 w-full max-w-xs shadow-3xs focus-within:ring-1 focus-within:ring-indigo-500 focus-within:border-indigo-500">
                <Filter size={13} className="text-gray-400" />
                <input
                  type="text"
                  placeholder="Filter data points..."
                  value={searchFilter}
                  onChange={(e) => setSearchFilter(e.target.value)}
                  className="w-full text-xs font-sans outline-hidden border-0 bg-transparent text-gray-700 focus:ring-0"
                />
                {searchFilter && (
                  <button onClick={() => setSearchFilter("")} className="text-gray-400 hover:text-gray-600">
                    <X size={12} />
                  </button>
                )}
              </div>

              {chart.yKeys.length > 1 && (
                <div className="flex items-center gap-2">
                  <span className="text-xs text-gray-400 font-sans">Active slice metric:</span>
                  <select
                    value={selectedYKey}
                    onChange={(e) => setSelectedYKey(e.target.value)}
                    className="text-xs font-semibold text-gray-700 p-1 px-2 border border-gray-100 bg-white rounded-md shadow-3xs"
                  >
                    {chart.yKeys.map((k) => (
                      <option key={k} value={k}>
                        {k}
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>

            {/* Render Recharts Wrapper */}
            <div className="h-[320px] shrink-0 p-2 bg-white border border-gray-50 rounded-xl shadow-4xs">
              {renderActiveChart()}
            </div>

            {/* Statistics Workbench Card */}
            <div className="mt-4 p-3 shrink-0 bg-[#f8fafc] border border-gray-100 rounded-xl grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="flex items-center gap-2">
                <div className="p-1.5 rounded-lg bg-indigo-50 text-indigo-700">
                  <Calculator size={14} />
                </div>
                <div>
                  <span className="block text-[10px] text-gray-400 font-mono tracking-wider uppercase">AVG VALUE</span>
                  <span className="block text-xs font-bold text-gray-800 font-mono">{statistics.avg}</span>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <div className="p-1.5 rounded-lg bg-emerald-50 text-emerald-700">
                  <Calculator size={14} />
                </div>
                <div>
                  <span className="block text-[10px] text-gray-400 font-mono tracking-wider uppercase">PEAK VALUE</span>
                  <span className="block text-xs font-bold text-gray-800 font-mono">{statistics.max}</span>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <div className="p-1.5 rounded-lg bg-red-50 text-red-700">
                  <Calculator size={14} />
                </div>
                <div>
                  <span className="block text-[10px] text-gray-400 font-mono tracking-wider uppercase">LOW VALUE</span>
                  <span className="block text-xs font-bold text-gray-800 font-mono">{statistics.min}</span>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <div className="p-1.5 rounded-lg bg-orange-50 text-orange-700">
                  <Calculator size={14} />
                </div>
                <div>
                  <span className="block text-[10px] text-gray-400 font-mono tracking-wider uppercase">TOTAL RECORDS</span>
                  <span className="block text-xs font-bold text-gray-800 font-mono">{statistics.count}</span>
                </div>
              </div>
            </div>

            {chart.description && (
              <p className="mt-2.5 text-xs text-gray-500 font-sans italic bg-slate-50 p-2.5 border-l-2 border-slate-300 rounded-r-lg shrink-0">
                <strong>Insight Analyst context:</strong> {chart.description}
              </p>
            )}

            {/* Custom Interactive Annotations Section */}
            <div className="mt-4 p-4 bg-white border border-gray-100 rounded-xl shadow-4xs shrink-0">
              <div className="flex items-center justify-between mb-3 pb-2 border-b border-gray-50">
                <div className="flex items-center gap-1.5 text-gray-800">
                  <Tag size={14} className="text-indigo-600" />
                  <span className="font-sans font-semibold text-xs uppercase tracking-wider">Custom Text Annotations</span>
                </div>
                <span className="text-[10px] font-mono bg-indigo-50 text-indigo-700 px-2 py-0.5 rounded-full font-bold">
                  {(chart.annotations || []).length} Saved
                </span>
              </div>

              {/* Add Annotation Form */}
              {onAddAnnotation && (
                <div className="mb-4 space-y-2 bg-slate-50/70 p-3 rounded-lg border border-slate-100">
                  <div className="flex flex-col sm:flex-row gap-2">
                    <input
                      type="text"
                      placeholder="Comment or note to attach..."
                      value={newAnnotationText}
                      onChange={(e) => setNewAnnotationText(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" && newAnnotationText.trim()) {
                          submitAnnotation();
                        }
                      }}
                      className="flex-grow text-xs font-sans p-2 border border-slate-200 rounded-md focus:outline-hidden focus:border-indigo-500 bg-white text-gray-800"
                    />
                    
                    {/* Data point alignment */}
                    <select
                      value={newAnnotationPoint}
                      onChange={(e) => setNewAnnotationPoint(e.target.value)}
                      className="text-xs font-semibold text-slate-700 p-2 border border-slate-200 rounded-md bg-white min-w-[130px]"
                    >
                      <option value="">Global Note</option>
                      {chart.data.map((row, idx) => {
                        const val = String(row[chart.xKey]);
                        return <option key={idx} value={val}>{val}</option>;
                      })}
                    </select>
                  </div>

                  <div className="flex items-center justify-end">
                    <button
                      onClick={submitAnnotation}
                      disabled={!newAnnotationText.trim()}
                      className="flex items-center gap-1.5 bg-indigo-600 text-white text-[11px] font-bold px-3 py-1.5 rounded-md hover:bg-indigo-700 disabled:opacity-40 transition cursor-pointer"
                    >
                      <Plus size={13} />
                      <span>Attach Annotation</span>
                    </button>
                  </div>
                </div>
              )}

              {/* Annotation entries */}
              {(!chart.annotations || chart.annotations.length === 0) ? (
                <p className="text-center py-4 text-xs font-sans text-gray-400 italic">
                  No custom text annotations added to this chart. Write a note above!
                </p>
              ) : (
                <div className="space-y-2 max-h-[220px] overflow-y-auto">
                  {chart.annotations.map((ann) => (
                    <div
                      key={ann.id}
                      className="flex items-start justify-between p-2.5 bg-slate-50 border border-slate-100 rounded-lg hover:border-slate-200 transition"
                    >
                      <div className="space-y-1 min-w-0 flex-1 pr-3">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          {ann.dataPointLabel ? (
                            <span className="text-[9px] font-mono font-bold uppercase py-0.5 px-1.5 bg-indigo-50 text-indigo-700 border border-indigo-100 rounded-md">
                              Pinned: {ann.dataPointLabel}
                            </span>
                          ) : (
                            <span className="text-[9px] font-mono font-bold uppercase py-0.5 px-1.5 bg-slate-200 text-slate-700 rounded-md">
                              Global Note
                            </span>
                          )}
                          <span className="text-[10px] font-mono text-gray-400">
                            {new Date(ann.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </span>
                        </div>
                        <p className="text-xs text-gray-700 font-sans leading-relaxed break-words font-medium">{ann.text}</p>
                      </div>

                      {onDeleteAnnotation && (
                        <button
                          onClick={() => onDeleteAnnotation(ann.id)}
                          className="text-gray-400 hover:text-red-600 hover:bg-red-50 p-1.5 rounded-lg transition"
                          title="Delete note"
                        >
                          <Trash2 size={13} />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {activeTab === "grid" && (
          <div className="flex-1 flex flex-col p-4 overflow-hidden min-h-0">
            <div className="flex-1 overflow-auto border border-gray-100 rounded-xl bg-white shadow-3xs max-h-[460px]">
              <table className="min-w-full divide-y divide-gray-100 text-left text-xs text-gray-700 font-sans">
                <thead className="bg-gray-50 text-gray-500 uppercase font-mono text-[9px] tracking-wider sticky top-0">
                  <tr>
                    {chart.data.length > 0 && 
                      Object.keys(chart.data[0]).map((header) => (
                        <th key={header} className="px-4 py-3 font-semibold">
                          {header}
                        </th>
                      ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50 bg-white">
                  {filteredData.map((row, index) => (
                    <tr key={index} className="hover:bg-gray-50/50 transition">
                      {Object.keys(row).map((key) => {
                        const val = row[key];
                        return (
                          <td key={key} className="px-4 py-2.5 truncate max-w-[140px]">
                            {typeof val === "number" ? (
                              <span className="font-mono text-xs">{val}</span>
                            ) : (
                              String(val)
                            )}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="mt-2.5 flex items-center justify-between text-[10px] font-mono text-gray-400">
              <span>Showing {filteredData.length} rows</span>
              <span>Total rows: {chart.data.length}</span>
            </div>
          </div>
        )}

        {activeTab === "raw" && (
          <div className="flex-1 p-4 overflow-hidden flex flex-col min-h-0">
            <div className="flex-1 overflow-auto p-3.5 bg-gray-950 font-mono text-xs text-emerald-400 rounded-xl shadow-inner max-h-[440px]">
              <pre>{JSON.stringify(chart, null, 2)}</pre>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
