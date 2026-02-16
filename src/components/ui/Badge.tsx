import React from "react";
import "./Badge.css";

export type BadgeVariant =
  | "default"
  | "primary"
  | "success"
  | "warning"
  | "danger"
  | "info";
export type BadgeSize = "sm" | "md" | "lg";

interface BadgeProps {
  variant?: BadgeVariant;
  size?: BadgeSize;
  color?: string;
  icon?: React.ReactNode;
  dot?: boolean;
  pulse?: boolean;
  className?: string;
  children: React.ReactNode;
}

const Badge: React.FC<BadgeProps> = ({
  variant = "default",
  size = "md",
  color,
  icon,
  dot = false,
  pulse = false,
  className = "",
  children,
}) => {
  const classes = [
    "badge",
    `badge-${variant}`,
    `badge-${size}`,
    dot && "badge-dot",
    pulse && "badge-pulse",
    className,
  ]
    .filter(Boolean)
    .join(" ");

  const style = color ? { backgroundColor: color } : undefined;

  return (
    <span className={classes} style={style}>
      {dot && <span className="badge-dot-indicator" />}
      {icon && <span className="badge-icon">{icon}</span>}
      <span className="badge-text">{children}</span>
    </span>
  );
};

export default Badge;
