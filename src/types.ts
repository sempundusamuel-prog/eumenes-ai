export interface ChartAnnotation {
  id: string;
  text: string;
  timestamp: string;
  dataPointLabel?: string; // e.g. "Apple" or "2024" matching the xKey value
}

export interface ChartInfo {
  type: 'line' | 'bar' | 'area' | 'pie' | 'radar' | 'scatter';
  title: string;
  xKey: string;
  yKeys: string[];
  data: Array<Record<string, any>>;
  description?: string;
  annotations?: ChartAnnotation[];
}

export interface GroundingSource {
  title: string;
  uri: string;
}

export interface Message {
  id: string;
  role: 'user' | 'model';
  text: string;
  timestamp: string;
  chart?: ChartInfo;
  sources?: GroundingSource[];
  isThinking?: boolean;
}

export interface ChatSession {
  id: string;
  title: string;
  messages: Message[];
  createdAt: string;
}

export interface CustomDataset {
  name: string;
  headers: string[];
  rows: Array<Record<string, any>>;
}
