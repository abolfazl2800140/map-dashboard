export type Sentiment = "positive" | "negative" | "neutral";

export type NewsSource =
  | "twitter"
  | "telegram"
  | "instagram"
  | "facebook"
  | "news_agency"
  | "rss"
  | "website"
  | "web";

export type NewsTopic =
  | "politics"
  | "economy"
  | "sports"
  | "technology"
  | "health"
  | "environment"
  | "culture"
  | "accident"
  | "social";

export type NewsStatus = "pending" | "processing" | "analyzed" | "failed";

export type AlertSeverity = "critical" | "high" | "medium" | "low";

export type AlertType =
  | "political"
  | "national_security"
  | "military"
  | "economic"
  | "social"
  | "cyber"
  | "environmental"
  | "health"
  | "terrorism";

export type ChatMode = "internal" | "web_search" | "news_link";

export type VerificationStatus =
  | "pending"
  | "analyzing"
  | "completed"
  | "failed";

export interface Location {
  lat: number;
  lng: number;
  name: string;
  city: string;
  country: string;
}

export interface NewsItem {
  id: string;
  title: string;
  description: string;
  content?: string;
  source: NewsSource;
  channel: string;
  originalId?: string;
  sentiment: Sentiment;
  topic: NewsTopic;
  imageUrl?: string;
  sourceUrl?: string; // لینک منبع خبر
  location?: Location;
  publishedAt: Date;
  crawledAt: Date;
  engagementScore: number;
  keywords: string[];
  metadata?: Record<string, any>;
  isVerified: boolean;
  matchReason?: string;
  status: NewsStatus;
  analysisAttempts: number;
  lastError?: string;
  analyzedAt?: Date;
}

export interface Rule {
  id: string;
  name: string;
  description?: string;
  keywords: string[];
  sources: NewsSource[];
  topics: NewsTopic[];
  sentimentFilter: Sentiment[];
  locationFilter?: {
    type: "polygon" | "Polygon";
    coordinates: number[][][];
  };
  isActive: boolean;
  alertThreshold: number;
  createdBy: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface Alert {
  id: string;
  title: string;
  description?: string;
  severity: AlertSeverity;
  alertType: AlertType;
  ruleId?: string;
  relatedNewsIds: string[];
  location?: Location;
  isActive: boolean;
  acknowledgedBy?: string;
  acknowledgedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

export interface ChatSession {
  id: string;
  userId: string;
  mode: ChatMode;
  title?: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface ChatMessage {
  id: string;
  sessionId: string;
  role: "user" | "assistant";
  content: string;
  mode: ChatMode;
  sources?: string[];
  metadata?: Record<string, any>;
  createdAt: Date;
}

export interface VerificationStep {
  id: string;
  title: string;
  description: string;
  status: "pending" | "running" | "completed" | "failed";
  result?: string;
  timestamp?: Date;
}

export interface NewsVerification {
  id: string;
  newsUrl: string;
  newsTitle?: string;
  status: VerificationStatus;
  progress: number;
  finalScore?: number;
  verdict?: "true" | "false" | "partially_true" | "unverifiable";
  summary?: string;
  sources?: string[];
  steps: VerificationStep[];
  requestedBy: string;
  createdAt: Date;
  completedAt?: Date;
}

export interface CrawlSource {
  id: string;
  name: string;
  type: "telegram" | "rss" | "twitter" | "website" | "web";
  url?: string;
  channelId?: string;
  isActive: boolean;
  lastCrawledAt?: Date;
  crawlIntervalMinutes: number;
  metadata?: Record<string, any>;
  createdAt: Date;
  updatedAt: Date;
}

export interface User {
  id: string;
  name: string;
  email: string;
  avatar?: string;
  role: string;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface UserPreferences {
  id: string;
  userId: string;
  alertTypes: AlertType[];
  topics: NewsTopic[];
  regions: string[];
  notificationSettings: Record<string, any>;
  createdAt: Date;
  updatedAt: Date;
}

// API Request/Response types
export interface NewsFilters {
  sentiment?: Sentiment[];
  source?: NewsSource[];
  topic?: NewsTopic[];
  status?: NewsStatus[];
  searchQuery?: string;
  dateRange?: {
    start: Date;
    end: Date;
  };
  bounds?: {
    north: number;
    south: number;
    east: number;
    west: number;
  };
  limit?: number;
  offset?: number;
}

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
  pagination?: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

export interface ReportData {
  alertsByType: Record<AlertType, number>;
  alertsBySeverity: Record<AlertSeverity, number>;
  sentimentTrend: {
    date: string;
    positive: number;
    negative: number;
    neutral: number;
  }[];
  topLocations: { name: string; count: number }[];
  sourceDistribution: Record<NewsSource, number>;
  topicDistribution: Record<NewsTopic, number>;
}
