import React from "react";
import "./FilterChip.css";

interface FilterChipProps {
  label: string;
  active?: boolean;
  color?: string;
  icon?: React.ReactNode;
  onClick?: () => void;
  disabled?: boolean;
  size?: "sm" | "md";
  className?: string;
}

const FilterChip: React.FC<FilterChipProps> = ({
  label,
  active = false,
  color,
  icon,
  onClick,
  disabled = false,
  size = "md",
  className = "",
}) => {
  const classes = [
    "filter-chip",
    `filter-chip-${size}`,
    active && "filter-chip-active",
    disabled && "filter-chip-disabled",
    className,
  ]
    .filter(Boolean)
    .join(" ");

  const style = color
    ? ({
        "--chip-color": color,
        ...(active && { backgroundColor: color, borderColor: color }),
      } as React.CSSProperties)
    : undefined;

  return (
    <button
      type="button"
      className={classes}
      style={style}
      onClick={onClick}
      disabled={disabled}
    >
      {icon && <span className="filter-chip-icon">{icon}</span>}
      <span className="filter-chip-label">{label}</span>
    </button>
  );
};

export default FilterChip;
