import React, { useState, useEffect, useRef } from "react";
import html2canvas from "html2canvas";
import { FFmpeg } from "@ffmpeg/ffmpeg";
import { fetchFile } from "@ffmpeg/util";
import {
  Play,
  Pause,
  SkipBack,
  SkipForward,
  ChevronsLeft,
  ChevronsRight,
  ArrowLeft,
  ArrowRight,
  Video,
  Square,
  Download,
  Loader,
} from "lucide-react";
import { toPersianNumber } from "../utils/helpers";
import "./TimeMachine.css";

interface TimeMachineProps {
  onTimeChange: (hoursAgo: number) => void;
  maxHours?: number;
  newsTimestamps?: Date[];
}

type PlaybackSpeed = 0.5 | 1 | 2 | 4 | 8;
type RecordingState =
  | "idle"
  | "recording"
  | "processing"
  | "converting"
  | "ready";

export default function TimeMachine({
  onTimeChange,
  maxHours = 72,
}: TimeMachineProps) {
  const [currentHour, setCurrentHour] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [playbackSpeed, setPlaybackSpeed] = useState<PlaybackSpeed>(1);
  const [playDirection, setPlayDirection] = useState<"forward" | "backward">(
    "backward"
  );
  const [showSpeedMenu, setShowSpeedMenu] = useState(false);
  const [recordingState, setRecordingState] = useState<RecordingState>("idle");
  const [recordingProgress, setRecordingProgress] = useState(0);
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [conversionProgress, setConversionProgress] = useState(0);
  const [ffmpegLoaded, setFfmpegLoaded] = useState(false);

  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const canvasStreamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const recordingIntervalRef = useRef<ReturnType<typeof setInterval> | null>(
    null
  );
  const ffmpegRef = useRef<FFmpeg | null>(null);

  // Load FFmpeg on mount
  useEffect(() => {
    const loadFFmpeg = async () => {
      const ffmpeg = new FFmpeg();
      ffmpeg.on("progress", ({ progress }) => {
        setConversionProgress(Math.round(progress * 100));
      });
      await ffmpeg.load();
      ffmpegRef.current = ffmpeg;
      setFfmpegLoaded(true);
    };
    loadFFmpeg();
  }, []);

  useEffect(() => {
    onTimeChange(currentHour);
  }, [currentHour, onTimeChange]);

  // Playback logic
  useEffect(() => {
    if (isPlaying) {
      const interval = 1000 / playbackSpeed;
      intervalRef.current = setInterval(() => {
        setCurrentHour((prev) => {
          if (playDirection === "backward") {
            if (prev >= maxHours) {
              setIsPlaying(false);
              return maxHours;
            }
            return prev + 1;
          } else {
            if (prev <= 0) {
              setIsPlaying(false);
              return 0;
            }
            return prev - 1;
          }
        });
      }, interval);
    }
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [isPlaying, playbackSpeed, playDirection, maxHours]);

  const stepBackward = () =>
    setCurrentHour((prev) => Math.min(prev + 1, maxHours));
  const stepForward = () => setCurrentHour((prev) => Math.max(prev - 1, 0));
  const jumpToStart = () => {
    setCurrentHour(maxHours);
    setIsPlaying(false);
  };
  const jumpToEnd = () => {
    setCurrentHour(0);
    setIsPlaying(false);
  };

  const togglePlay = () => {
    if (!isPlaying) {
      if (playDirection === "backward" && currentHour >= maxHours)
        setCurrentHour(0);
      else if (playDirection === "forward" && currentHour <= 0)
        setCurrentHour(maxHours);
    }
    setIsPlaying(!isPlaying);
  };

  const toggleDirection = () => {
    setPlayDirection((prev) => (prev === "forward" ? "backward" : "forward"));
  };

  const formatTime = (hours: number): string => {
    const now = new Date();
    const targetTime = new Date(now.getTime() - hours * 60 * 60 * 1000);
    return targetTime.toLocaleString("fa-IR", {
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const formatDuration = (hours: number): string => {
    if (hours === 0) return "الان";
    if (hours < 24) return `${toPersianNumber(hours)} ساعت پیش`;
    const days = Math.floor(hours / 24);
    const remainingHours = hours % 24;
    if (remainingHours === 0) return `${toPersianNumber(days)} روز پیش`;
    return `${toPersianNumber(days)} روز و ${toPersianNumber(
      remainingHours
    )} ساعت پیش`;
  };

  const speeds: PlaybackSpeed[] = [0.5, 1, 2, 4, 8];

  // Recording functions
  const startRecording = async () => {
    try {
      setRecordingState("recording");
      setRecordingProgress(0);
      chunksRef.current = [];

      const mapElement = document.querySelector(
        ".map-container"
      ) as HTMLElement;
      if (!mapElement) {
        setRecordingState("idle");
        return;
      }

      const canvas = document.createElement("canvas");
      canvas.width = 1280;
      canvas.height = 720;
      const ctx = canvas.getContext("2d")!;

      const stream = canvas.captureStream(30);
      canvasStreamRef.current = stream;

      const mediaRecorder = new MediaRecorder(stream, {
        mimeType: "video/webm;codecs=vp9",
        videoBitsPerSecond: 5000000,
      });
      mediaRecorderRef.current = mediaRecorder;

      mediaRecorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };

      mediaRecorder.onstop = async () => {
        const webmBlob = new Blob(chunksRef.current, { type: "video/webm" });

        if (ffmpegRef.current && ffmpegLoaded) {
          try {
            setRecordingState("converting");
            setConversionProgress(0);

            const ffmpeg = ffmpegRef.current;
            await ffmpeg.writeFile("input.webm", await fetchFile(webmBlob));
            await ffmpeg.exec([
              "-i",
              "input.webm",
              "-c:v",
              "libx264",
              "-preset",
              "fast",
              "-crf",
              "22",
              "output.mp4",
            ]);
            const data = await ffmpeg.readFile("output.mp4");

            const mp4Blob = new Blob([data as BlobPart], { type: "video/mp4" });
            setVideoUrl(URL.createObjectURL(mp4Blob));
            setRecordingState("ready");
          } catch {
            setVideoUrl(URL.createObjectURL(webmBlob));
            setRecordingState("ready");
          }
        } else {
          setVideoUrl(URL.createObjectURL(webmBlob));
          setRecordingState("ready");
        }
      };

      mediaRecorder.start(100);

      let hour = maxHours;
      setCurrentHour(hour);

      const recordFrame = async () => {
        try {
          const capturedCanvas = await html2canvas(mapElement, {
            useCORS: true,
            allowTaint: true,
            scale: 1,
            logging: false,
            backgroundColor: "#1a1a2e",
          });
          ctx.drawImage(capturedCanvas, 0, 0, canvas.width, canvas.height);
        } catch {}
      };

      recordingIntervalRef.current = setInterval(async () => {
        if (hour <= 0) {
          stopRecording();
          return;
        }
        hour -= 1;
        setCurrentHour(hour);
        setRecordingProgress(((maxHours - hour) / maxHours) * 100);
        await recordFrame();
      }, 100);

      await recordFrame();
    } catch {
      setRecordingState("idle");
    }
  };

  const stopRecording = () => {
    if (recordingIntervalRef.current) {
      clearInterval(recordingIntervalRef.current);
      recordingIntervalRef.current = null;
    }
    if (
      mediaRecorderRef.current &&
      mediaRecorderRef.current.state !== "inactive"
    ) {
      setRecordingState("processing");
      mediaRecorderRef.current.stop();
    }
    if (canvasStreamRef.current) {
      canvasStreamRef.current.getTracks().forEach((track) => track.stop());
      canvasStreamRef.current = null;
    }
  };

  const downloadVideo = () => {
    if (videoUrl) {
      const a = document.createElement("a");
      a.href = videoUrl;
      a.download = `news-timelapse-${new Date()
        .toISOString()
        .slice(0, 10)}.mp4`;
      a.click();
    }
  };

  const resetRecording = () => {
    if (videoUrl) URL.revokeObjectURL(videoUrl);
    setVideoUrl(null);
    setRecordingState("idle");
    setRecordingProgress(0);
  };

  return (
    <div className="time-machine">
      {/* Header */}
      <div className="tm-header">
        <div className="tm-time-display">
          <div className="tm-time-info">
            <span className="tm-current-time">{formatTime(currentHour)}</span>
            <span className="tm-duration">{formatDuration(currentHour)}</span>
          </div>
        </div>
      </div>

      {/* Timeline */}
      <div className="tm-timeline">
        <input
          type="range"
          min="0"
          max={maxHours}
          value={maxHours - currentHour}
          onChange={(e) => setCurrentHour(maxHours - Number(e.target.value))}
          className="tm-slider"
        />
        <div className="tm-markers">
          <span>{toPersianNumber(maxHours)} ساعت پیش</span>
          <span>{toPersianNumber(maxHours / 2)} ساعت</span>
          <span>الان</span>
        </div>
      </div>

      {/* Controls */}
      <div className="tm-controls">
        <button onClick={jumpToEnd} className="tm-btn" title="پرش به الان">
          <SkipBack size={16} />
        </button>
        <button onClick={stepForward} className="tm-btn" title="یک ساعت جلو">
          <ChevronsLeft size={16} />
        </button>
        <button
          onClick={togglePlay}
          className="tm-btn tm-btn-play"
          title={isPlaying ? "توقف" : "پخش"}
        >
          {isPlaying ? <Pause size={18} /> : <Play size={18} />}
        </button>
        <button onClick={stepBackward} className="tm-btn" title="یک ساعت عقب">
          <ChevronsRight size={16} />
        </button>
        <button onClick={jumpToStart} className="tm-btn" title="پرش به ابتدا">
          <SkipForward size={16} />
        </button>

        <div className="tm-separator" />

        <button
          onClick={toggleDirection}
          className="tm-btn tm-btn-direction"
          title={`جهت: ${playDirection === "backward" ? "به گذشته" : "به حال"}`}
        >
          {playDirection === "backward" ? (
            <ArrowLeft size={16} />
          ) : (
            <ArrowRight size={16} />
          )}
        </button>

        {/* Speed */}
        <div className="tm-speed-container">
          <button
            onClick={() => setShowSpeedMenu(!showSpeedMenu)}
            className="tm-btn tm-btn-speed"
          >
            {toPersianNumber(playbackSpeed)}x
          </button>
          {showSpeedMenu && (
            <div className="tm-speed-menu">
              {speeds.map((speed) => (
                <button
                  key={speed}
                  onClick={() => {
                    setPlaybackSpeed(speed);
                    setShowSpeedMenu(false);
                  }}
                  className={`tm-speed-option ${
                    speed === playbackSpeed ? "active" : ""
                  }`}
                >
                  {toPersianNumber(speed)}x
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="tm-separator" />

        {/* Recording */}
        {recordingState === "idle" && (
          <button
            onClick={startRecording}
            className="tm-btn tm-btn-record"
            title="ضبط ویدیو"
          >
            <Video size={16} />
          </button>
        )}
        {recordingState === "recording" && (
          <>
            <button
              onClick={stopRecording}
              className="tm-btn tm-btn-stop"
              title="توقف ضبط"
            >
              <Square size={14} />
            </button>
            <span className="tm-recording-indicator">
              <span className="tm-recording-dot" />
              {toPersianNumber(Math.round(recordingProgress))}%
            </span>
          </>
        )}
        {recordingState === "processing" && (
          <span className="tm-processing">
            <Loader size={14} className="spinning" />
            پردازش...
          </span>
        )}
        {recordingState === "converting" && (
          <span className="tm-processing">
            <Loader size={14} className="spinning" />
            تبدیل به MP4... {toPersianNumber(conversionProgress)}%
          </span>
        )}
        {recordingState === "ready" && (
          <>
            <button
              onClick={downloadVideo}
              className="tm-btn tm-btn-download"
              title="دانلود ویدیو"
            >
              <Download size={16} />
            </button>
            <button
              onClick={resetRecording}
              className="tm-btn"
              title="ضبط جدید"
            >
              <Video size={16} />
            </button>
          </>
        )}
      </div>

      {/* Progress */}
      <div className="tm-progress">
        <div
          className="tm-progress-bar"
          style={{ width: `${(currentHour / maxHours) * 100}%` }}
        />
      </div>
    </div>
  );
}
