import { ChartInfo } from "../types";

/**
 * Extracts any ```json-chart blocks from a text response and parses them safely.
 * Returns the text with the block removed, and the parsed ChartInfo, if any.
 */
export function parseChartFromResponse(rawText: string): {
  cleanText: string;
  chart?: ChartInfo;
} {
  const chartPattern = /```json-chart([\s\S]*?)```/i;
  const match = rawText.match(chartPattern);

  if (!match) {
    return { cleanText: rawText };
  }

  const jsonString = match[1].trim();
  const cleanText = rawText.replace(chartPattern, "").trim();

  try {
    const parsed = JSON.parse(jsonString);
    if (parsed && typeof parsed === "object" && parsed.title && parsed.data && Array.isArray(parsed.data)) {
      // Validate or fallback types
      const chart: ChartInfo = {
        type: (parsed.type || "bar").toLowerCase() as ChartInfo["type"],
        title: parsed.title,
        xKey: parsed.xKey || "name",
        yKeys: parsed.yKeys || [],
        data: parsed.data,
        description: parsed.description,
      };
      
      // Ensure yKeys is at least calculated if empty
      if (chart.yKeys.length === 0 && chart.data.length > 0) {
        const firstRow = chart.data[0];
        const numericKeys = Object.keys(firstRow).filter(
          (k) => k !== chart.xKey && typeof firstRow[k] === "number"
        );
        chart.yKeys = numericKeys.length > 0 ? numericKeys : [Object.keys(firstRow)[1]];
      }

      return { cleanText, chart };
    }
  } catch (error) {
    console.warn("Failed to parse visual chart block JSON:", error);
  }

  // If parsing failed, return text with the block removed to keep layout clean
  // but we can put the original rawText or raw block if needed.
  return { cleanText: rawText.replace(/```json-chart/g, "```json") };
}

/**
 * Parses pasted CSV contents into a custom table structure
 */
export function parseCSV(csvText: string): { headers: string[]; rows: any[] } {
  const lines = csvText.split(/\r?\n/).filter((line) => line.trim().length > 0);
  if (lines.length === 0) return { headers: [], rows: [] };

  // Advanced parsing supporting quotes
  const parseLine = (line: string) => {
    const result: string[] = [];
    let current = "";
    let inQuotes = false;
    for (let i = 0; i < line.length; i++) {
      const char = line[i];
      if (char === '"' || char === "'") {
        inQuotes = !inQuotes;
      } else if (char === "," && !inQuotes) {
        result.push(current.trim());
        current = "";
      } else {
        current += char;
      }
    }
    result.push(current.trim());
    return result;
  };

  const headers = parseLine(lines[0]);
  const rows = lines.slice(1).map((line) => {
    const fields = parseLine(line);
    const rowObj: Record<string, any> = {};
    headers.forEach((header, index) => {
      const value = fields[index] || "";
      // Try convert to float
      const parsedNum = parseFloat(value.replace(/[\$,%]/g, ""));
      if (!isNaN(parsedNum) && value.match(/^-?[0-9,.]+$/)) {
        rowObj[header] = parsedNum;
      } else {
        rowObj[header] = value;
      }
    });
    return rowObj;
  });

  return { headers, rows };
}
