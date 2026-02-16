export type Sentiment = "positive" | "negative" | "neutral";

export type NewsSource =
  | "twitter"
  | "telegram"
  | "instagram"
  | "facebook"
  | "news_agency"
  | "rss";

export type NewsTopic =
  | "politics"
  | "economy"
  | "sports"
  | "technology"
  | "health"
  | "environment"
  | "culture"
  | "accident"
  | "social"
  | string; // Allow custom topics

// Default system topics
export const DefaultNewsTopics: string[] = [
  "politics",
  "economy",
  "sports",
  "technology",
  "health",
  "environment",
  "culture",
  "accident",
  "social",
];

// Re-export types as values for runtime use
export const Sentiments: Sentiment[] = ["positive", "negative", "neutral"];
export const NewsSources: NewsSource[] = [
  "twitter",
  "telegram",
  "instagram",
  "facebook",
  "news_agency",
  "rss",
];
// NewsTopics is now dynamic and loaded from user preferences
export const NewsTopics: NewsTopic[] = DefaultNewsTopics;

// User custom topic
export interface UserTopic {
  id: string;
  name: string;
  label: string;
  color?: string;
  createdAt: Date;
}

export interface NewsItem {
  id: string;
  title: string;
  description: string;
  source: NewsSource;
  channel: string; // e.g. @test, @news_channel
  sentiment: Sentiment;
  topic: NewsTopic;
  image: string;
  location: {
    lat: number;
    lng: number;
    name: string;
    city: string;

    country: string;
  };
  timestamp: Date;
  engagement: number;
  matchReason?: string; // دلیل تطابق با قانون
  url?: string; // لینک منبع خبر
}

export interface FilterState {
  sentiment: Sentiment[];
  source: NewsSource[];
  topic: NewsTopic[];
  searchQuery: string;
  showHeatmap: boolean;
  showCluster: boolean;
  dateRange: {
    start: Date | null;
    end: Date | null;
  };
}

export interface MapBounds {
  north: number;
  south: number;
  east: number;
  west: number;
}

// User Tags
export type UserTag =
  | "important"
  | "follow_up"
  | "verified"
  | "needs_review"
  | "archived";

export const UserTags: UserTag[] = [
  "important",
  "follow_up",
  "verified",
  "needs_review",
  "archived",
];

// User edits for a news item
export interface UserNewsEdit {
  newsId: string;
  sentiment?: Sentiment;
  topic?: NewsTopic;
  tags?: UserTag[];
  keywords?: string[];
  location?: {
    city: string;
    country: string;
  };
  editedAt: Date;
}

// ==================== هشدارهای خبری ====================

export type AlertSeverity = "critical" | "high" | "medium" | "low";

export type AlertType =
  | "political" // سیاسی
  | "national_security" // امنیت ملی
  | "military" // نظامی
  | "economic" // اقتصادی
  | "social" // اجتماعی
  | "cyber" // سایبری
  | "environmental" // زیست‌محیطی
  | "health" // بهداشتی
  | "terrorism"; // تروریستی

export const AlertSeverities: AlertSeverity[] = [
  "critical",
  "high",
  "medium",
  "low",
];
export const AlertTypes: AlertType[] = [
  "political",
  "national_security",
  "military",
  "economic",
  "social",
  "cyber",
  "environmental",
  "health",
  "terrorism",
];

export interface NewsAlert {
  id: string;
  title: string;
  description: string;
  severity: AlertSeverity;
  type: AlertType;
  relatedNewsIds: string[];
  location?: {
    lat: number;
    lng: number;
    name: string;
    city: string;
    country: string;
  };
  createdAt: Date;
  updatedAt: Date;
  isActive: boolean;
}

// ==================== چت‌بات ====================

export type ChatMode = "internal" | "web_search" | "news_link";

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: Date;
  mode: ChatMode;
  sources?: string[];
}

export interface ChatSession {
  id: string;
  mode: ChatMode;
  messages: ChatMessage[];
  createdAt: Date;
  title?: string;
}

// ==================== صحت‌سنجی اخبار ====================

export type VerificationStatus =
  | "pending"
  | "analyzing"
  | "completed"
  | "failed";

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
  progress: number; // 0-100
  steps: VerificationStep[];
  finalScore?: number; // 0-100 درصد صحت
  verdict?: "true" | "false" | "partially_true" | "unverifiable";
  summary?: string;
  sources?: string[];
  createdAt: Date;
  completedAt?: Date;
}

// ==================== گزارش‌گیری ====================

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

// ==================== پروفایل کاربر ====================

export type SourceCategory = "internal" | "external";

export interface UserSource {
  id: string;
  name: string;
  url?: string;
  category: SourceCategory;
  isActive: boolean;
  addedAt: Date;
}

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  avatar?: string;
  sources: UserSource[];
  preferences: {
    alertTypes: AlertType[];
    topics: NewsTopic[];
    regions: string[];
  };
  stats: {
    totalNewsViewed: number;
    alertsReceived: number;
    verificationsRequested: number;
    lastActive: Date;
  };
}
