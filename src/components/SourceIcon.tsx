import React from "react";
import {
  Send,
  Twitter,
  Instagram,
  Facebook,
  Newspaper,
  Rss,
} from "lucide-react";
import type { NewsSource } from "../types/news";

interface SourceIconProps {
  source: NewsSource;
  size?: number;
  className?: string;
}

const SourceIcon: React.FC<SourceIconProps> = ({
  source,
  size = 16,
  className = "",
}) => {
  const iconProps = { size, className };

  switch (source) {
    case "telegram":
      return <Send {...iconProps} />;
    case "twitter":
      return <Twitter {...iconProps} />;
    case "instagram":
      return <Instagram {...iconProps} />;
    case "facebook":
      return <Facebook {...iconProps} />;
    case "news_agency":
      return <Newspaper {...iconProps} />;
    case "rss":
      return <Rss {...iconProps} />;
    default:
      return <Newspaper {...iconProps} />;
  }
};

export default SourceIcon;
