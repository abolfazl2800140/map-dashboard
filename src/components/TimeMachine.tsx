import React, { useState, useEffect, useRef } from 'react';
import html2canvas from 'html2canvas';
import { FFmpeg } from '@ffmpeg/ffmpeg';
import { fetchFile } from '@ffmpeg/util';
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
  Loader
} from 'lucide-react';

interface TimeMachineProps {
  onTimeChange: (hoursAgo: number) => void;
  maxHours?: number;
  newsTimestamps?: Date[];
}

type PlaybackSpeed = 0.5 | 1 | 2 | 4 | 8;
type RecordingState = 'idle' | 'recording' | 'processing' | 'converting' | 'ready';

export default function TimeMachine({ 
  onTimeChange, 
  maxHours = 72
}: TimeMachineProps) {
  const [currentHour, setCurrentHour] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [playbackSpeed, setPlaybackSpeed] = useState<PlaybackSpeed>(1);
  const [playDirection, setPlayDirection] = useState<'forward' | 'backward'>('backward');
  const [showSpeedMenu, setShowSpeedMenu] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [recordingState, setRecordingState] = useState<RecordingState>('idle');
  const [recordingProgress, setRecordingProgress] = useState(0);
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const sliderRef = useRef<HTMLDivElement>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const canvasStreamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const recordingIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const ffmpegRef = useRef<FFmpeg | null>(null);
  const [ffmpegLoaded, setFfmpegLoaded] = useState(false);
  const [conversionProgress, setConversionProgress] = useState(0);



  // Load FFmpeg on mount
  useEffect(() => {
    const loadFFmpeg = async () => {
      const ffmpeg = new FFmpeg();
      ffmpeg.on('progress', ({ progress }) => {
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
        setCurrentHour(prev => {
          if (playDirection === 'backward') {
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

  const handleSliderChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setCurrentHour(Number(e.target.value));
  };

  const handleSliderMouseDown = () => setIsDragging(true);
  const handleSliderMouseUp = () => setIsDragging(false);

  const stepBackward = () => {
    setCurrentHour(prev => Math.min(prev + 1, maxHours));
  };

  const stepForward = () => {
    setCurrentHour(prev => Math.max(prev - 1, 0));
  };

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
      if (playDirection === 'backward' && currentHour >= maxHours) {
        setCurrentHour(0);
      } else if (playDirection === 'forward' && currentHour <= 0) {
        setCurrentHour(maxHours);
      }
    }
    setIsPlaying(!isPlaying);
  };

  const toggleDirection = () => {
    setPlayDirection(prev => prev === 'forward' ? 'backward' : 'forward');
  };

  const formatTime = (hours: number): string => {
    const now = new Date();
    const targetTime = new Date(now.getTime() - hours * 60 * 60 * 1000);
    return targetTime.toLocaleString('fa-IR', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const formatDuration = (hours: number): string => {
    if (hours === 0) return 'الان';
    if (hours < 24) return `${hours} ساعت پیش`;
    const days = Math.floor(hours / 24);
    const remainingHours = hours % 24;
    if (remainingHours === 0) return `${days} روز پیش`;
    return `${days} روز و ${remainingHours} ساعت پیش`;
  };

  const speeds: PlaybackSpeed[] = [0.5, 1, 2, 4, 8];

  // شروع ضبط ویدیو
  const startRecording = async () => {
    try {
      setRecordingState('recording');
      setRecordingProgress(0);
      chunksRef.current = [];
      
      // پیدا کردن المان نقشه
      const mapElement = document.querySelector('.map-container') as HTMLElement;
      if (!mapElement) {
        console.error('Map container not found');
        setRecordingState('idle');
        return;
      }

      // ایجاد canvas برای ضبط
      const canvas = document.createElement('canvas');
      canvas.width = 1280;
      canvas.height = 720;
      const ctx = canvas.getContext('2d')!;

      // ایجاد stream از canvas
      const stream = canvas.captureStream(30);
      canvasStreamRef.current = stream;

      // تنظیم MediaRecorder
      const mediaRecorder = new MediaRecorder(stream, {
        mimeType: 'video/webm;codecs=vp9',
        videoBitsPerSecond: 5000000
      });
      mediaRecorderRef.current = mediaRecorder;

      mediaRecorder.ondataavailable = (e) => {
        if (e.data.size > 0) {
          chunksRef.current.push(e.data);
        }
      };

      mediaRecorder.onstop = async () => {
        const webmBlob = new Blob(chunksRef.current, { type: 'video/webm' });
        
        // Convert WebM to MP4 using FFmpeg
        if (ffmpegRef.current && ffmpegLoaded) {
          try {
            setRecordingState('converting');
            setConversionProgress(0);
            
            const ffmpeg = ffmpegRef.current;
            await ffmpeg.writeFile('input.webm', await fetchFile(webmBlob));
            await ffmpeg.exec(['-i', 'input.webm', '-c:v', 'libx264', '-preset', 'fast', '-crf', '22', 'output.mp4']);
            const data = await ffmpeg.readFile('output.mp4');
            
            const mp4Blob = new Blob([data], { type: 'video/mp4' });
            const url = URL.createObjectURL(mp4Blob);
            setVideoUrl(url);
            setRecordingState('ready');
          } catch (err) {
            console.error('FFmpeg conversion error:', err);
            // Fallback to WebM if conversion fails
            const url = URL.createObjectURL(webmBlob);
            setVideoUrl(url);
            setRecordingState('ready');
          }
        } else {
          // Fallback to WebM if FFmpeg not loaded
          const url = URL.createObjectURL(webmBlob);
          setVideoUrl(url);
          setRecordingState('ready');
        }
      };

      mediaRecorder.start(100);

      // شروع از 72 ساعت پیش
      let hour = maxHours;
      setCurrentHour(hour);

      // ضبط فریم‌ها
      const recordFrame = async () => {
        try {
          const capturedCanvas = await html2canvas(mapElement, {
            useCORS: true,
            allowTaint: true,
            scale: 1,
            logging: false,
            backgroundColor: '#1a1a2e'
          });
          
          ctx.drawImage(capturedCanvas, 0, 0, canvas.width, canvas.height);
        } catch (err) {
          console.error('Frame capture error:', err);
        }
      };

      // اجرای ضبط با سرعت 8x
      recordingIntervalRef.current = setInterval(async () => {
        if (hour <= 0) {
          stopRecording();
          return;
        }
        
        hour -= 1;
        setCurrentHour(hour);
        setRecordingProgress(((maxHours - hour) / maxHours) * 100);
        
        await recordFrame();
      }, 100); // هر 100ms یک ساعت = سرعت بالا

      // اولین فریم
      await recordFrame();

    } catch (err) {
      console.error('Recording error:', err);
      setRecordingState('idle');
    }
  };

  // توقف ضبط
  const stopRecording = () => {
    if (recordingIntervalRef.current) {
      clearInterval(recordingIntervalRef.current);
      recordingIntervalRef.current = null;
    }
    
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      setRecordingState('processing');
      mediaRecorderRef.current.stop();
    }
    
    if (canvasStreamRef.current) {
      canvasStreamRef.current.getTracks().forEach(track => track.stop());
      canvasStreamRef.current = null;
    }
  };

  // دانلود ویدیو
  const downloadVideo = () => {
    if (videoUrl) {
      const a = document.createElement('a');
      a.href = videoUrl;
      a.download = `news-timelapse-${new Date().toISOString().slice(0, 10)}.mp4`;
      a.click();
    }
  };

  // ریست ضبط
  const resetRecording = () => {
    if (videoUrl) {
      URL.revokeObjectURL(videoUrl);
    }
    setVideoUrl(null);
    setRecordingState('idle');
    setRecordingProgress(0);
  };

  return (
    <div style={styles.container}>
      {/* Header with time display */}
      <div style={styles.header}>
        <div style={styles.timeDisplay}>
          <div style={styles.timeInfo}>
            <span style={styles.currentTime}>{formatTime(currentHour)}</span>
            <span style={styles.duration}>{formatDuration(currentHour)}</span>
          </div>
        </div>
      </div>

      {/* Timeline visualization */}
      <div style={styles.timelineContainer} ref={sliderRef}>
        <input
          type="range"
          min="0"
          max={maxHours}
          value={maxHours - currentHour}
          onChange={(e) => setCurrentHour(maxHours - Number(e.target.value))}
          onMouseDown={handleSliderMouseDown}
          onMouseUp={handleSliderMouseUp}
          onTouchStart={handleSliderMouseDown}
          onTouchEnd={handleSliderMouseUp}
          style={styles.slider}
        />
        <div style={styles.timeMarkers}>
          <span>{maxHours} ساعت پیش</span>
          <span>{maxHours / 2} ساعت</span>
          <span>الان</span>
        </div>
      </div>

      {/* Control buttons */}
      <div style={styles.controls}>
        <button onClick={jumpToEnd} style={styles.controlBtn} title="پرش به الان">
          <SkipBack size={16} />
        </button>
        <button onClick={stepForward} style={styles.controlBtn} title="یک ساعت جلو">
          <ChevronsLeft size={16} />
        </button>
        <button 
          onClick={togglePlay} 
          style={{...styles.controlBtn, ...styles.playBtn}}
          title={isPlaying ? 'توقف' : 'پخش'}
        >
          {isPlaying ? <Pause size={18} /> : <Play size={18} />}
        </button>
        <button onClick={stepBackward} style={styles.controlBtn} title="یک ساعت عقب">
          <ChevronsRight size={16} />
        </button>
        <button onClick={jumpToStart} style={styles.controlBtn} title="پرش به ابتدا">
          <SkipForward size={16} />
        </button>
        
        <div style={styles.separator} />
        
        <button 
          onClick={toggleDirection} 
          style={{...styles.controlBtn, ...styles.directionBtn}}
          title={`جهت: ${playDirection === 'backward' ? 'به گذشته' : 'به حال'}`}
        >
          {playDirection === 'backward' ? <ArrowLeft size={16} /> : <ArrowRight size={16} />}
        </button>

        {/* Speed control */}
        <div style={styles.speedContainer}>
          <button 
            onClick={() => setShowSpeedMenu(!showSpeedMenu)}
            style={{...styles.controlBtn, ...styles.speedBtn}}
          >
            {playbackSpeed}x
          </button>
          {showSpeedMenu && (
            <div style={styles.speedMenu}>
              {speeds.map(speed => (
                <button
                  key={speed}
                  onClick={() => {
                    setPlaybackSpeed(speed);
                    setShowSpeedMenu(false);
                  }}
                  style={{
                    ...styles.speedOption,
                    backgroundColor: speed === playbackSpeed ? '#6366f1' : 'transparent'
                  }}
                >
                  {speed}x
                </button>
              ))}
            </div>
          )}
        </div>

        <div style={styles.separator} />

        {/* Recording controls */}
        {recordingState === 'idle' && (
          <button 
            onClick={startRecording}
            style={{...styles.controlBtn, ...styles.recordBtn}}
            title="ضبط ویدیو"
          >
            <Video size={16} />
          </button>
        )}
        
        {recordingState === 'recording' && (
          <>
            <button 
              onClick={stopRecording}
              style={{...styles.controlBtn, ...styles.stopBtn}}
              title="توقف ضبط"
            >
              <Square size={14} />
            </button>
            <span style={styles.recordingIndicator}>
              <span style={styles.recordingDot} />
              {Math.round(recordingProgress)}%
            </span>
          </>
        )}
        
        {recordingState === 'processing' && (
          <span style={styles.processingIndicator}>
            <Loader size={14} style={{ animation: 'spin 1s linear infinite' }} />
            پردازش...
          </span>
        )}
        
        {recordingState === 'converting' && (
          <span style={styles.processingIndicator}>
            <Loader size={14} style={{ animation: 'spin 1s linear infinite' }} />
            تبدیل به MP4... {conversionProgress}%
          </span>
        )}
        
        {recordingState === 'ready' && (
          <>
            <button 
              onClick={downloadVideo}
              style={{...styles.controlBtn, ...styles.downloadBtn}}
              title="دانلود ویدیو"
            >
              <Download size={16} />
            </button>
            <button 
              onClick={resetRecording}
              style={styles.controlBtn}
              title="ضبط جدید"
            >
              <Video size={16} />
            </button>
          </>
        )}
      </div>

      {/* Progress indicator */}
      <div style={styles.progressContainer}>
        <div 
          style={{
            ...styles.progressBar,
            width: `${(currentHour / maxHours) * 100}%`
          }} 
        />
      </div>
    </div>
  );
}


const styles: Record<string, React.CSSProperties> = {
  container: {
    position: 'fixed',
    bottom: 12,
    left: '50%',
    transform: 'translateX(-50%)',
    zIndex: 9999,
    background: 'linear-gradient(135deg, rgba(15, 15, 30, 0.95) 0%, rgba(25, 25, 50, 0.95) 100%)',
    backdropFilter: 'blur(20px)',
    border: '1px solid rgba(99, 102, 241, 0.3)',
    borderRadius: 12,
    padding: '10px 24px',
    width: 700,
    maxWidth: 'calc(100vw - 700px)',
    boxShadow: '0 8px 32px rgba(0, 0, 0, 0.4), 0 0 60px rgba(99, 102, 241, 0.1)',
    direction: 'rtl',
  },
  header: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  timeDisplay: {
    display: 'flex',
    alignItems: 'center',
    gap: 10,
  },

  timeInfo: {
    display: 'flex',
    flexDirection: 'column',
  },
  currentTime: {
    fontSize: '0.9rem',
    fontWeight: 600,
    color: '#fff',
    textShadow: '0 0 10px rgba(99, 102, 241, 0.5)',
  },
  duration: {
    fontSize: '0.65rem',
    color: '#a0a0c0',
  },

  timelineContainer: {
    position: 'relative',
    marginBottom: 8,
  },

  slider: {
    width: '100%',
    height: 6,
    borderRadius: 3,
    cursor: 'pointer',
    appearance: 'none',
    background: 'linear-gradient(90deg, #3b3b6d 0%, #6366f1 100%)',
    outline: 'none',
  },
  timeMarkers: {
    display: 'flex',
    justifyContent: 'space-between',
    fontSize: '0.7rem',
    color: '#6b7280',
    marginTop: 4,
  },
  controls: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginBottom: 6,
  },
  controlBtn: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    width: 30,
    height: 30,
    border: '1px solid rgba(99, 102, 241, 0.3)',
    borderRadius: 6,
    background: 'rgba(30, 30, 60, 0.8)',
    color: '#fff',
    fontSize: 14,
    cursor: 'pointer',
    transition: 'all 0.2s ease',
  },
  playBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    background: 'linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%)',
    border: 'none',
    boxShadow: '0 4px 15px rgba(99, 102, 241, 0.4)',
    fontSize: 16,
  },
  directionBtn: {
    background: 'rgba(99, 102, 241, 0.2)',
  },
  separator: {
    width: 1,
    height: 24,
    background: 'rgba(99, 102, 241, 0.3)',
    margin: '0 4px',
  },
  speedContainer: {
    position: 'relative',
  },
  speedBtn: {
    fontSize: '0.75rem',
    fontWeight: 600,
    minWidth: 40,
  },
  speedMenu: {
    position: 'absolute',
    bottom: '100%',
    left: '50%',
    transform: 'translateX(-50%)',
    background: 'rgba(20, 20, 40, 0.98)',
    border: '1px solid rgba(99, 102, 241, 0.3)',
    borderRadius: 8,
    padding: 4,
    marginBottom: 8,
    display: 'flex',
    flexDirection: 'column',
    gap: 2,
    boxShadow: '0 4px 20px rgba(0, 0, 0, 0.5)',
  },
  speedOption: {
    padding: '6px 12px',
    border: 'none',
    borderRadius: 4,
    color: '#fff',
    fontSize: '0.75rem',
    cursor: 'pointer',
    transition: 'background 0.2s',
  },
  progressContainer: {
    height: 2,
    background: 'rgba(99, 102, 241, 0.2)',
    borderRadius: 1,
    overflow: 'hidden',
  },
  progressBar: {
    height: '100%',
    background: 'linear-gradient(90deg, #6366f1 0%, #8b5cf6 100%)',
    borderRadius: 2,
    transition: 'width 0.3s ease',
  },
  recordBtn: {
    background: 'rgba(239, 68, 68, 0.2)',
    borderColor: 'rgba(239, 68, 68, 0.5)',
  },
  stopBtn: {
    background: 'rgba(239, 68, 68, 0.8)',
    borderColor: '#ef4444',
  },
  downloadBtn: {
    background: 'rgba(34, 197, 94, 0.2)',
    borderColor: 'rgba(34, 197, 94, 0.5)',
  },
  recordingIndicator: {
    display: 'flex',
    alignItems: 'center',
    gap: 6,
    fontSize: '0.75rem',
    color: '#ef4444',
    fontWeight: 600,
  },
  recordingDot: {
    width: 8,
    height: 8,
    borderRadius: '50%',
    background: '#ef4444',
    animation: 'pulse 1s ease-in-out infinite',
  },
  processingIndicator: {
    display: 'flex',
    alignItems: 'center',
    gap: 6,
    fontSize: '0.75rem',
    color: '#fbbf24',
  },
};
