/** The report's charts by the names its Markdown gives them (`chartFence` in ../fountain/reportMarkdown), for the PDF. */

import type { ScriptReport } from "../fountain/report";
import type { ChartMaker } from "./chart";
import { historyChart } from "./historyChart";
import { pacingChart } from "./pacingChart";
import { relationshipChart } from "./relationshipChart";

export function reportCharts(report: ScriptReport): Record<string, ChartMaker> {
  const charts: Record<string, ChartMaker> = {};
  const { pacing, relationships, history, scenes } = report;
  if (history) charts.history = (width, type) => historyChart(history, width, type);
  if (pacing) charts.pacing = (width, type) => pacingChart(pacing, scenes, width, type);
  if (relationships) charts.relationships = (width, type) => relationshipChart(relationships, scenes, width, type);
  return charts;
}
