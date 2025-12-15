import React, { useState, useEffect, useRef } from 'react';

interface TimeSliderProps {
  onTimeChange: (hoursAgo: number) => void;
  maxHours?: number;
}

export default function TimeSlider({ onTimeChange, maxHours = 72 }: TimeSliderProps) {
  const [currentHour, setCurrentHour] = useState(0);

  useEffect(() => {
    onTimeChange(currentHour);
  }, [currentHour, onTimeChange]);

  const handleSliderChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setCurrentHour(Number(e.target.value));
  };

  const formatLabel = (hours: number) => {
    if (hours === 0) return 'الان';
    return `پنجره زمانی: ${hours} ساعت گذشته`;
  };

  return (
    <div className="time-slider-overlay">
      <div className="time-slider-box">
        <span className="time-slider-label">{formatLabel(currentHour)}</span>
        <div className="time-slider-track">
          <input
            type="range"
            min="0"
            max={maxHours}
            value={currentHour}
            onChange={handleSliderChange}
            className="time-range-input"
          />
        </div>
        <span className="time-slider-now">الان</span>
      </div>
    </div>
  );
}
