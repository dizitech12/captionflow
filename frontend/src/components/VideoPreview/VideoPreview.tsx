import React, { useEffect, useRef } from 'react';
import { Play, Pause, RotateCcw, RotateCw, Volume2, VolumeX } from 'lucide-react';
import { CaptionGroup, CaptionStyle, VideoMetadata } from '../../../../shared/types';
import { renderCaptionFrame } from '../../../../shared/captionRenderer';

interface VideoPreviewProps {
  videoUrl: string;
  metadata: VideoMetadata;
  groups: CaptionGroup[];
  style: CaptionStyle;
  videoRef: React.RefObject<HTMLVideoElement | null>;
  currentTime: number;
  isPlaying: boolean;
  isMuted: boolean;
  onTimeUpdate: (time: number) => void;
  onPlayStateChange: (playing: boolean) => void;
  onToggleMute: () => void;
}

function formatTimecode(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  const ms = Math.floor((sec % 1) * 10);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}.${ms}`;
}

export const VideoPreview: React.FC<VideoPreviewProps> = ({
  videoUrl,
  metadata,
  groups,
  style,
  videoRef,
  currentTime,
  isPlaying,
  isMuted,
  onTimeUpdate,
  onPlayStateChange,
  onToggleMute,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const groupsRef = useRef(groups);
  const styleRef = useRef(style);
  groupsRef.current = groups;
  styleRef.current = style;

  // Render caption frame on canvas whenever video plays or style/groups/time updates
  useEffect(() => {
    let rafId = 0;

    const draw = () => {
      const canvas = canvasRef.current;
      const video = videoRef.current;
      if (canvas && video) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          renderCaptionFrame(
            ctx as any,
            metadata.width,
            metadata.height,
            video.currentTime,
            groupsRef.current,
            styleRef.current,
            true
          );
        }
      }
      if (video && !video.paused && !video.ended) {
        onTimeUpdate(video.currentTime);
        rafId = requestAnimationFrame(draw);
      }
    };

    draw();
    return () => {
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [isPlaying, groups, style, currentTime, metadata.width, metadata.height, videoRef, onTimeUpdate]);

  const togglePlay = () => {
    const video = videoRef.current;
    if (!video) return;
    if (video.paused) {
      video.play();
    } else {
      video.pause();
    }
  };

  const seekBy = (delta: number) => {
    const video = videoRef.current;
    if (!video) return;
    video.currentTime = Math.max(0, Math.min(metadata.duration, video.currentTime + delta));
    onTimeUpdate(video.currentTime);
  };

  return (
    <div className="flex flex-col items-center justify-center w-full h-full p-4 gap-3 min-h-0">
      {/* Video + Synchronized Canvas Overlay */}
      <div
        className="relative bg-black rounded-xl overflow-hidden shadow-2xl border border-zinc-800/90 flex items-center justify-center max-h-[calc(100%-56px)]"
        style={{
          aspectRatio: `${metadata.width} / ${metadata.height}`,
          maxWidth: '100%',
        }}
      >
        <video
          ref={videoRef}
          src={videoUrl}
          muted={isMuted}
          playsInline
          onClick={togglePlay}
          onPlay={() => onPlayStateChange(true)}
          onPause={() => onPlayStateChange(false)}
          onEnded={() => onPlayStateChange(false)}
          onSeeked={(e) => onTimeUpdate(e.currentTarget.currentTime)}
          onTimeUpdate={(e) => {
            if (e.currentTarget.paused) {
              onTimeUpdate(e.currentTarget.currentTime);
            }
          }}
          className="w-full h-full object-contain cursor-pointer"
        />
        <canvas
          ref={canvasRef}
          width={metadata.width}
          height={metadata.height}
          className="absolute inset-0 w-full h-full pointer-events-none"
        />
      </div>

      {/* Transport Controls */}
      <div className="w-full max-w-xl flex items-center justify-between gap-4 px-4 py-2 rounded-xl bg-zinc-900/90 border border-zinc-800">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => seekBy(-5)}
            title="Back 5s"
            className="p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-zinc-800 transition-colors cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={togglePlay}
            className="w-8 h-8 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white flex items-center justify-center transition-colors cursor-pointer"
          >
            {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 ml-0.5" />}
          </button>
          <button
            type="button"
            onClick={() => seekBy(5)}
            title="Forward 5s"
            className="p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-zinc-800 transition-colors cursor-pointer"
          >
            <RotateCw className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 flex items-center gap-3">
          <span className="text-xs font-mono text-zinc-300 w-14 text-right">
            {formatTimecode(currentTime)}
          </span>
          <input
            type="range"
            min={0}
            max={Math.max(0.1, metadata.duration)}
            step={0.02}
            value={currentTime}
            onChange={(e) => {
              const t = Number(e.target.value);
              if (videoRef.current) videoRef.current.currentTime = t;
              onTimeUpdate(t);
            }}
            className="flex-1 h-1.5 bg-zinc-700 rounded-lg cursor-pointer"
          />
          <span className="text-xs font-mono text-zinc-500 w-14">
            {formatTimecode(metadata.duration)}
          </span>
        </div>

        <button
          type="button"
          onClick={onToggleMute}
          className="p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-zinc-800 transition-colors cursor-pointer"
        >
          {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
        </button>
      </div>
    </div>
  );
};
