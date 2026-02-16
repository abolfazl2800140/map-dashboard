import type { NewsItem, Sentiment } from "../types/news";

// Direct connection to our backend
const API_URL = "http://localhost:3001/api/news";
const PLACEHOLDER_IMAGE = "https://picsum.photos/seed/news/400/300";

export interface FetchNewsParams {
  limit?: number;
  offset?: number;
  sentiment?: string[];
  source?: string[];
  topic?: string[];
  search?: string;
}

export interface FetchNewsResult {
  news: NewsItem[];
  total: number;
  hasMore: boolean;
}

export async function fetchNews(
  params: FetchNewsParams = {},
): Promise<FetchNewsResult> {
  try {
    // Build query string
    const queryParams = new URLSearchParams();

    if (params.limit) queryParams.append("limit", params.limit.toString());
    if (params.offset) queryParams.append("offset", params.offset.toString());
    if (params.sentiment?.length)
      queryParams.append("sentiment", params.sentiment.join(","));
    if (params.source?.length)
      queryParams.append("source", params.source.join(","));
    if (params.topic?.length)
      queryParams.append("topic", params.topic.join(","));
    if (params.search) queryParams.append("search", params.search);

    const url = `${API_URL}?${queryParams.toString()}`;
    console.log("Fetching news from:", url);

    const response = await fetch(url);
    console.log("Response status:", response.status);

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const result = await response.json();
    console.log("Received result:", result);

    // Backend returns {success: true, data: [...], pagination: {...}}
    const data = result.data || result;
    const pagination = result.pagination || {};

    console.log("Received data:", data.length, "items");
    console.log("Pagination:", pagination);

    // Backend data is already in the correct format, just map it to our NewsItem type
    const mappedData = data.map((item: any) => ({
      id: item.id,
      title: item.title,
      description: item.description || "",
      source: item.source,
      channel: item.channel,
      sentiment: item.sentiment as Sentiment,
      topic: item.topic,
      image: item.imageUrl || PLACEHOLDER_IMAGE,
      url: item.sourceUrl, // لینک منبع خبر
      location: item.location || {
        lat: 35.6892,
        lng: 51.389,
        name: "تهران",
        city: "تهران",
        country: "Iran",
      },
      timestamp: new Date(item.publishedAt),
      engagement: item.engagementScore || 0,
    }));

    console.log("Mapped data:", mappedData.length, "items");

    return {
      news: mappedData,
      total: pagination.total || mappedData.length,
      hasMore:
        (params.offset || 0) + mappedData.length < (pagination.total || 0),
    };
  } catch (error) {
    console.error("Fetch error:", error);
    throw error;
  }
}
