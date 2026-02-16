import React, { useState, useRef, useEffect } from "react";
import {
  Calendar,
  Clock,
  ChevronRight,
  ChevronLeft,
  X,
  Check,
} from "lucide-react";
import { toPersianNumber } from "../utils/helpers";
import * as jalaali from "jalaali-js";
import "./PersianDateTimePicker.css";

interface PersianDateTimePickerProps {
  onDateTimeChange: (start: Date | null, end: Date | null) => void;
  startDate: Date | null;
  endDate: Date | null;
}

const persianMonths = [
  "فروردین",
  "اردیبهشت",
  "خرداد",
  "تیر",
  "مرداد",
  "شهریور",
  "مهر",
  "آبان",
  "آذر",
  "دی",
  "بهمن",
  "اسفند",
];

const persianWeekDays = ["ش", "ی", "د", "س", "چ", "پ", "ج"];

const quickRanges = [
  { label: "۱ ساعت اخیر", hours: 1 },
  { label: "۶ ساعت اخیر", hours: 6 },
  { label: "۱۲ ساعت اخیر", hours: 12 },
  { label: "۲۴ ساعت اخیر", hours: 24 },
  { label: "۴۸ ساعت اخیر", hours: 48 },
  { label: "۱ هفته اخیر", hours: 168 },
];

function gregorianToJalaali(date: Date) {
  return jalaali.toJalaali(
    date.getFullYear(),
    date.getMonth() + 1,
    date.getDate()
  );
}

function jalaaliToGregorian(jy: number, jm: number, jd: number) {
  const g = jalaali.toGregorian(jy, jm, jd);
  return new Date(g.gy, g.gm - 1, g.gd);
}

function getJalaaliMonthDays(jy: number, jm: number) {
  return jalaali.jalaaliMonthLength(jy, jm);
}

function getFirstDayOfMonth(jy: number, jm: number) {
  const g = jalaali.toGregorian(jy, jm, 1);
  const date = new Date(g.gy, g.gm - 1, g.gd);
  // شنبه = 0 در تقویم فارسی
  let day = date.getDay();
  // تبدیل به فرمت فارسی (شنبه = 0)
  day = (day + 1) % 7;
  return day;
}

export default function PersianDateTimePicker({
  onDateTimeChange,
  startDate,
  endDate,
}: PersianDateTimePickerProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<"quick" | "calendar">("quick");
  const [selectingStart, setSelectingStart] = useState(true);
  const [selectedQuickRange, setSelectedQuickRange] = useState<number | null>(
    null
  );

  const today = new Date();
  const todayJalaali = gregorianToJalaali(today);

  const [currentMonth, setCurrentMonth] = useState(todayJalaali.jm);
  const [currentYear, setCurrentYear] = useState(todayJalaali.jy);

  const [tempStartDate, setTempStartDate] = useState<Date | null>(startDate);
  const [tempEndDate, setTempEndDate] = useState<Date | null>(endDate);

  const [startHour, setStartHour] = useState(0);
  const [startMinute, setStartMinute] = useState(0);
  const [endHour, setEndHour] = useState(23);
  const [endMinute, setEndMinute] = useState(59);

  const dropdownRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const [dropdownStyle, setDropdownStyle] = useState<React.CSSProperties>({});

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  useEffect(() => {
    if (isOpen && triggerRef.current) {
      const rect = triggerRef.current.getBoundingClientRect();
      const dropdownWidth = 320;
      const dropdownHeight = 500;

      let top = rect.bottom + 8;
      // dropdown از سمت راست دکمه شروع بشه (برای RTL)
      let left = rect.right - dropdownWidth;

      // اگه از پایین صفحه بیرون میزنه، بالا نشون بده
      if (top + dropdownHeight > window.innerHeight) {
        top = rect.top - dropdownHeight - 8;
      }

      // اگه از سمت چپ بیرون میزنه
      if (left < 16) {
        left = 16;
      }

      setDropdownStyle({
        top: `${top}px`,
        left: `${left}px`,
      });
    }
  }, [isOpen]);

  const handleQuickRange = (hours: number) => {
    const end = new Date();
    const start = new Date(end.getTime() - hours * 60 * 60 * 1000);
    setSelectedQuickRange(hours);
    onDateTimeChange(start, end);
    setIsOpen(false);
  };

  const handlePrevMonth = () => {
    if (currentMonth === 1) {
      setCurrentMonth(12);
      setCurrentYear(currentYear - 1);
    } else {
      setCurrentMonth(currentMonth - 1);
    }
  };

  const handleNextMonth = () => {
    if (currentMonth === 12) {
      setCurrentMonth(1);
      setCurrentYear(currentYear + 1);
    } else {
      setCurrentMonth(currentMonth + 1);
    }
  };

  const handleDayClick = (day: number) => {
    const selectedDate = jalaaliToGregorian(currentYear, currentMonth, day);

    if (selectingStart) {
      selectedDate.setHours(startHour, startMinute, 0, 0);
      setTempStartDate(selectedDate);
      setTempEndDate(null);
      setSelectingStart(false);
    } else {
      selectedDate.setHours(endHour, endMinute, 59, 999);
      if (tempStartDate && selectedDate < tempStartDate) {
        setTempEndDate(tempStartDate);
        setTempStartDate(selectedDate);
      } else {
        setTempEndDate(selectedDate);
      }
      setSelectingStart(true);
    }
    setSelectedQuickRange(null);
  };

  const handleApply = () => {
    if (tempStartDate) {
      tempStartDate.setHours(startHour, startMinute, 0, 0);
    }
    if (tempEndDate) {
      tempEndDate.setHours(endHour, endMinute, 59, 999);
    }
    onDateTimeChange(tempStartDate, tempEndDate);
    setIsOpen(false);
  };

  const handleClear = () => {
    setTempStartDate(null);
    setTempEndDate(null);
    setSelectedQuickRange(null);
    onDateTimeChange(null, null);
    setIsOpen(false);
  };

  const renderCalendar = () => {
    const daysInMonth = getJalaaliMonthDays(currentYear, currentMonth);
    const firstDay = getFirstDayOfMonth(currentYear, currentMonth);
    const days = [];

    // روزهای خالی قبل از شروع ماه
    for (let i = 0; i < firstDay; i++) {
      days.push(<div key={`empty-${i}`} className="calendar-day empty" />);
    }

    // روزهای ماه
    for (let day = 1; day <= daysInMonth; day++) {
      const date = jalaaliToGregorian(currentYear, currentMonth, day);
      const isToday =
        todayJalaali.jy === currentYear &&
        todayJalaali.jm === currentMonth &&
        todayJalaali.jd === day;

      const isSelected =
        (tempStartDate &&
          date.toDateString() === tempStartDate.toDateString()) ||
        (tempEndDate && date.toDateString() === tempEndDate.toDateString());

      const isInRange =
        tempStartDate &&
        tempEndDate &&
        date > tempStartDate &&
        date < tempEndDate;

      days.push(
        <button
          key={day}
          className={`calendar-day ${isToday ? "today" : ""} ${
            isSelected ? "selected" : ""
          } ${isInRange ? "in-range" : ""}`}
          onClick={() => handleDayClick(day)}
        >
          {toPersianNumber(day)}
        </button>
      );
    }

    return days;
  };

  const formatDisplayDate = () => {
    if (selectedQuickRange) {
      const range = quickRanges.find((r) => r.hours === selectedQuickRange);
      return range?.label || "";
    }
    if (!startDate && !endDate) return "انتخاب بازه زمانی";

    let result = "";
    if (startDate) {
      const sj = gregorianToJalaali(startDate);
      result += `${toPersianNumber(sj.jd)} ${persianMonths[sj.jm - 1]}`;
      result += ` ${toPersianNumber(
        startDate.getHours().toString().padStart(2, "0")
      )}:${toPersianNumber(
        startDate.getMinutes().toString().padStart(2, "0")
      )}`;
    }
    if (endDate) {
      const ej = gregorianToJalaali(endDate);
      result += ` تا ${toPersianNumber(ej.jd)} ${persianMonths[ej.jm - 1]}`;
      result += ` ${toPersianNumber(
        endDate.getHours().toString().padStart(2, "0")
      )}:${toPersianNumber(endDate.getMinutes().toString().padStart(2, "0"))}`;
    }
    return result;
  };

  return (
    <div className="persian-datetime-picker" ref={dropdownRef}>
      <button
        ref={triggerRef}
        className={`datetime-trigger ${isOpen ? "open" : ""} ${
          startDate || endDate ? "has-value" : ""
        }`}
        onClick={() => setIsOpen(!isOpen)}
      >
        <Calendar size={16} />
        <span className="trigger-text">{formatDisplayDate()}</span>
        {(startDate || endDate) && (
          <button
            className="clear-btn"
            onClick={(e) => {
              e.stopPropagation();
              handleClear();
            }}
          >
            <X size={14} />
          </button>
        )}
      </button>

      {isOpen && (
        <div className="datetime-dropdown" style={dropdownStyle}>
          <div className="datetime-tabs">
            <button
              className={`tab-btn ${activeTab === "quick" ? "active" : ""}`}
              onClick={() => setActiveTab("quick")}
            >
              <Clock size={14} />
              انتخاب سریع
            </button>
            <button
              className={`tab-btn ${activeTab === "calendar" ? "active" : ""}`}
              onClick={() => setActiveTab("calendar")}
            >
              <Calendar size={14} />
              تقویم
            </button>
          </div>

          {activeTab === "quick" && (
            <div className="quick-ranges">
              {quickRanges.map((range) => (
                <button
                  key={range.hours}
                  className={`quick-range-btn ${
                    selectedQuickRange === range.hours ? "active" : ""
                  }`}
                  onClick={() => handleQuickRange(range.hours)}
                >
                  {range.label}
                </button>
              ))}
            </div>
          )}

          {activeTab === "calendar" && (
            <div className="calendar-container">
              <div className="calendar-header">
                <button className="nav-btn" onClick={handleNextMonth}>
                  <ChevronRight size={18} />
                </button>
                <span className="month-year">
                  {persianMonths[currentMonth - 1]}{" "}
                  {toPersianNumber(currentYear)}
                </span>
                <button className="nav-btn" onClick={handlePrevMonth}>
                  <ChevronLeft size={18} />
                </button>
              </div>

              <div className="calendar-weekdays">
                {persianWeekDays.map((day) => (
                  <div key={day} className="weekday">
                    {day}
                  </div>
                ))}
              </div>

              <div className="calendar-days">{renderCalendar()}</div>

              <div className="time-selection">
                <div className="time-group">
                  <label>تا ساعت:</label>
                  <div className="time-picker-row">
                    <div className="time-spinner">
                      <button
                        className="spinner-btn"
                        onClick={() => setEndHour((h) => (h + 1) % 24)}
                      >
                        +
                      </button>
                      <span className="spinner-value">
                        {toPersianNumber(endHour.toString().padStart(2, "0"))}
                      </span>
                      <button
                        className="spinner-btn"
                        onClick={() => setEndHour((h) => (h - 1 + 24) % 24)}
                      >
                        -
                      </button>
                    </div>
                    <span className="time-separator">:</span>
                    <div className="time-spinner">
                      <button
                        className="spinner-btn"
                        onClick={() =>
                          setEndMinute((m) => {
                            const mins = [0, 15, 30, 45];
                            const idx = mins.indexOf(m);
                            return mins[(idx + 1) % 4];
                          })
                        }
                      >
                        +
                      </button>
                      <span className="spinner-value">
                        {toPersianNumber(endMinute.toString().padStart(2, "0"))}
                      </span>
                      <button
                        className="spinner-btn"
                        onClick={() =>
                          setEndMinute((m) => {
                            const mins = [0, 15, 30, 45];
                            const idx = mins.indexOf(m);
                            return mins[(idx - 1 + 4) % 4];
                          })
                        }
                      >
                        -
                      </button>
                    </div>
                  </div>
                </div>
                <div className="time-group">
                  <label>از ساعت:</label>
                  <div className="time-picker-row">
                    <div className="time-spinner">
                      <button
                        className="spinner-btn"
                        onClick={() => setStartHour((h) => (h + 1) % 24)}
                      >
                        +
                      </button>
                      <span className="spinner-value">
                        {toPersianNumber(startHour.toString().padStart(2, "0"))}
                      </span>
                      <button
                        className="spinner-btn"
                        onClick={() => setStartHour((h) => (h - 1 + 24) % 24)}
                      >
                        -
                      </button>
                    </div>
                    <span className="time-separator">:</span>
                    <div className="time-spinner">
                      <button
                        className="spinner-btn"
                        onClick={() =>
                          setStartMinute((m) => {
                            const mins = [0, 15, 30, 45];
                            const idx = mins.indexOf(m);
                            return mins[(idx + 1) % 4];
                          })
                        }
                      >
                        +
                      </button>
                      <span className="spinner-value">
                        {toPersianNumber(
                          startMinute.toString().padStart(2, "0")
                        )}
                      </span>
                      <button
                        className="spinner-btn"
                        onClick={() =>
                          setStartMinute((m) => {
                            const mins = [0, 15, 30, 45];
                            const idx = mins.indexOf(m);
                            return mins[(idx - 1 + 4) % 4];
                          })
                        }
                      >
                        -
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              <div className="calendar-actions">
                <button className="action-btn cancel" onClick={handleClear}>
                  پاک کردن
                </button>
                <button className="action-btn apply" onClick={handleApply}>
                  <Check size={14} />
                  اعمال
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
