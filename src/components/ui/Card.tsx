import React from "react";
import "./Card.css";

export type CardVariant = "default" | "elevated" | "outlined" | "filled";

interface CardProps {
  variant?: CardVariant;
  hoverable?: boolean;
  clickable?: boolean;
  padding?: "none" | "sm" | "md" | "lg";
  className?: string;
  onClick?: () => void;
  children: React.ReactNode;
}

interface CardImageProps {
  src: string;
  alt: string;
  height?: number | string;
  overlay?: React.ReactNode;
  className?: string;
}

interface CardContentProps {
  className?: string;
  children: React.ReactNode;
}

interface CardHeaderProps {
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
  className?: string;
}

interface CardFooterProps {
  className?: string;
  children: React.ReactNode;
}

// Main Card Component
const Card: React.FC<CardProps> & {
  Image: React.FC<CardImageProps>;
  Content: React.FC<CardContentProps>;
  Header: React.FC<CardHeaderProps>;
  Footer: React.FC<CardFooterProps>;
} = ({
  variant = "default",
  hoverable = false,
  clickable = false,
  padding = "none",
  className = "",
  onClick,
  children,
}) => {
  const classes = [
    "card",
    `card-${variant}`,
    `card-padding-${padding}`,
    hoverable && "card-hoverable",
    clickable && "card-clickable",
    className,
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <div
      className={classes}
      onClick={clickable ? onClick : undefined}
      role={clickable ? "button" : undefined}
      tabIndex={clickable ? 0 : undefined}
    >
      {children}
    </div>
  );
};

// Card Image
const CardImage: React.FC<CardImageProps> = ({
  src,
  alt,
  height = 160,
  overlay,
  className = "",
}) => (
  <div className={`card-image-container ${className}`} style={{ height }}>
    <img src={src} alt={alt} className="card-image" loading="lazy" />
    {overlay && <div className="card-image-overlay">{overlay}</div>}
  </div>
);

// Card Content
const CardContent: React.FC<CardContentProps> = ({
  className = "",
  children,
}) => <div className={`card-content ${className}`}>{children}</div>;

// Card Header
const CardHeader: React.FC<CardHeaderProps> = ({
  title,
  subtitle,
  action,
  className = "",
}) => (
  <div className={`card-header ${className}`}>
    <div className="card-header-text">
      <h3 className="card-title">{title}</h3>
      {subtitle && <p className="card-subtitle">{subtitle}</p>}
    </div>
    {action && <div className="card-header-action">{action}</div>}
  </div>
);

// Card Footer
const CardFooter: React.FC<CardFooterProps> = ({
  className = "",
  children,
}) => <div className={`card-footer ${className}`}>{children}</div>;

// Attach sub-components
Card.Image = CardImage;
Card.Content = CardContent;
Card.Header = CardHeader;
Card.Footer = CardFooter;

export default Card;
