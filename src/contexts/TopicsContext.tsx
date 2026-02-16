import React, { createContext, useContext, useState, useEffect } from "react";
import { getUserTopics } from "../services/topicsApi";
import { DefaultNewsTopics } from "../types/news";

// Local type definition
interface UserTopic {
  id: string;
  name: string;
  label: string;
  color?: string;
  created_at?: string;
  createdAt?: Date;
}

interface TopicsContextType {
  allTopics: string[];
  customTopics: UserTopic[];
  topicLabels: Record<string, string>;
  topicColors: Record<string, string>;
  reloadTopics: () => Promise<void>;
}

const TopicsContext = createContext<TopicsContextType | undefined>(undefined);

export const TopicsProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [customTopics, setCustomTopics] = useState<UserTopic[]>([]);
  const [allTopics, setAllTopics] = useState<string[]>(DefaultNewsTopics);
  const [topicLabels, setTopicLabels] = useState<Record<string, string>>({
    politics: "سیاسی",
    economy: "اقتصادی",
    sports: "ورزشی",
    technology: "فناوری",
    health: "سلامت",
    environment: "محیط زیست",
    culture: "فرهنگی",
    accident: "حوادث",
    social: "اجتماعی",
  });
  const [topicColors, setTopicColors] = useState<Record<string, string>>({});

  const loadTopics = async () => {
    try {
      const topicsResponse = await getUserTopics();

      // Convert response to UserTopic format
      const topics: UserTopic[] = topicsResponse.map((t) => ({
        id: t.id,
        name: t.name,
        label: t.label,
        color: t.color,
        createdAt: new Date(t.created_at),
      }));

      setCustomTopics(topics);

      // Merge default and custom topics
      const customTopicNames = topics.map((t) => t.name);
      setAllTopics([...DefaultNewsTopics, ...customTopicNames]);

      // Update labels
      const newLabels = { ...topicLabels };
      const newColors: Record<string, string> = {};
      topics.forEach((topic) => {
        newLabels[topic.name] = topic.label;
        if (topic.color) {
          newColors[topic.name] = topic.color;
        }
      });
      setTopicLabels(newLabels);
      setTopicColors(newColors);
    } catch (error) {
      console.error("Error loading topics:", error);
    }
  };

  useEffect(() => {
    loadTopics();
  }, []);

  return (
    <TopicsContext.Provider
      value={{
        allTopics,
        customTopics,
        topicLabels,
        topicColors,
        reloadTopics: loadTopics,
      }}
    >
      {children}
    </TopicsContext.Provider>
  );
};

export const useTopics = () => {
  const context = useContext(TopicsContext);
  if (!context) {
    throw new Error("useTopics must be used within TopicsProvider");
  }
  return context;
};
