const API_URL = "http://localhost:3001/api/news/stats/reports";

export interface ReportsData {
  sentimentStats: Array<{ sentiment: string; count: number }>;
  sourceStats: Array<{ source: string; count: number }>;
  topicStats: Array<{ topic: string; count: number }>;
  locationStats: Array<{ city: string; count: number }>;
  sentimentTrend: Array<{
    date: string;
    positive: number;
    negative: number;
    neutral: number;
  }>;
  weeklyActivity: Array<{ day: string; news: number; alerts: number }>;
  alertsByType: Array<{ type: string; count: number }>;
  alertsBySeverity: Array<{ severity: string; count: number }>;
}

export async function fetchReportsData(
  timeRange: "7d" | "30d" | "90d" | "all" = "7d",
): Promise<ReportsData> {
  try {
    const response = await fetch(`${API_URL}?timeRange=${timeRange}`);

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const result = await response.json();
    return result.data;
  } catch (error) {
    console.error("Error fetching reports data:", error);
    throw error;
  }
}
