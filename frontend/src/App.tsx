import React, { useCallback, useRef, useState } from 'react';
import { Sparkles, Download, ArrowLeft, Globe, FileText } from 'lucide-react';
import { CaptionStyle, JobState, ProjectData } from '../../shared/types';
import { formatCaptionGroups } from '../../shared/captionFormatter';
import { generateSrtContent } from '../../shared/srtExport';
import { apiUrl, pollJob, startExport, startTranscription, updateProject, uploadVideo } from './services/api';
import { VideoUploader } from './components/VideoUploader/VideoUploader';
import { VideoPreview } from './components/VideoPreview/VideoPreview';
import { CaptionEditor } from './components/CaptionEditor/CaptionEditor';
import { CaptionTimeline } from './components/CaptionTimeline/CaptionTimeline';
import { ExportPanel } from './components/ExportPanel/ExportPanel';

export function App() {
  const [project, setProject] = useState<ProjectData | null>(null);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadStage, setUploadStage] = useState('');
  const [uploadError, setUploadError] = useState<string | null>(null);

  const [currentTime, setCurrentTime] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const videoRef = useRef<HTMLVideoElement | null>(null);

  const [exportOpen, setExportOpen] = useState(false);
  const [exportJob, setExportJob] = useState<JobState | null>(null);
  const [exportError, setExportError] = useState<string | null>(null);

  const syncTimeoutRef = useRef<number | null>(null);

  const handleGenerate = async (file: File, language: string, modelSize: string, groqApiKey?: string) => {
    setUploadError(null);
    setIsTranscribing(true);
    setUploadProgress(5);
    setUploadStage('Uploading video...');

    try {
      const uploadedProject = await uploadVideo(file, (pct) => {
        setUploadProgress(Math.min(25, Math.round(pct * 0.25)));
      });

      setUploadStage('Starting AI speech recognition...');
      const job = await startTranscription(uploadedProject.id, language, modelSize, groqApiKey);

      const finalJob = await pollJob(job.id, (j) => {
        setUploadProgress(Math.max(25, j.progress));
        setUploadStage(j.stage);
      });

      if (finalJob.status === 'failed') {
        throw new Error(finalJob.error || 'Transcription failed');
      }

      if (finalJob.transcription) {
        setProject({
          ...uploadedProject,
          words: finalJob.transcription.words,
          groups: finalJob.transcription.groups,
          language: finalJob.transcription.language,
        });
      } else {
        setProject(uploadedProject);
      }
      setCurrentTime(0);
    } catch (err: any) {
      setUploadError(err?.message || 'Failed to process video.');
    } finally {
      setIsTranscribing(false);
    }
  };

  const schedulePersist = useCallback(
    (projId: string, patch: Parameters<typeof updateProject>[1]) => {
      if (syncTimeoutRef.current) window.clearTimeout(syncTimeoutRef.current);
      syncTimeoutRef.current = window.setTimeout(() => {
        updateProject(projId, patch).catch(() => {});
      }, 300);
    },
    []
  );

  const handleChangeStyle = useCallback(
    (patch: Partial<CaptionStyle>) => {
      setProject((prev) => {
        if (!prev) return prev;
        const nextStyle: CaptionStyle = { ...prev.style, ...patch };
        let nextGroups = prev.groups;

        if (
          patch.groupingMode !== undefined ||
          patch.maxWordsPerLine !== undefined
        ) {
          nextGroups = formatCaptionGroups(
            prev.words,
            nextStyle.groupingMode,
            nextStyle.maxWordsPerLine
          );
        }

        schedulePersist(prev.id, { style: nextStyle, groups: nextGroups });
        return { ...prev, style: nextStyle, groups: nextGroups };
      });
    },
    [schedulePersist]
  );

  const handleEditWord = useCallback(
    (wordId: string, newText: string) => {
      setProject((prev) => {
        if (!prev) return prev;
        const nextWords = prev.words.map((w) => (w.id === wordId ? { ...w, word: newText } : w));
        const nextGroups = formatCaptionGroups(
          nextWords,
          prev.style.groupingMode,
          prev.style.maxWordsPerLine
        );
        schedulePersist(prev.id, { words: nextWords });
        return { ...prev, words: nextWords, groups: nextGroups };
      });
    },
    [schedulePersist]
  );

  const handleSeek = useCallback((time: number) => {
    if (videoRef.current) {
      videoRef.current.currentTime = time;
    }
    setCurrentTime(time);
  }, []);

  const handleDownloadSrt = useCallback(() => {
    if (!project || project.groups.length === 0) return;
    const srt = generateSrtContent(project.groups);
    const blob = new Blob([srt], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${project.name || 'captions'}.srt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }, [project]);

  const handleExport = async () => {
    if (!project) return;
    setExportError(null);
    setExportJob(null);
    setExportOpen(true);

    try {
      const job = await startExport(project.id, project.style, project.groups);
      setExportJob(job);
      await pollJob(job.id, (updated) => {
        setExportJob({ ...updated });
      });
    } catch (err: any) {
      setExportError(err?.message || 'Failed to start export');
    }
  };

  if (!project) {
    return (
      <VideoUploader
        onGenerate={handleGenerate}
        isProcessing={isTranscribing}
        progress={uploadProgress}
        stage={uploadStage}
        error={uploadError}
      />
    );
  }

  return (
    <div className="h-screen flex flex-col bg-[#09090B] text-zinc-100 overflow-hidden">
      {/* Top Toolbar */}
      <header className="h-14 border-b border-zinc-800/80 px-4 flex items-center justify-between gap-4 shrink-0 bg-[#0C0C0F]">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={() => {
              setProject(null);
              setIsPlaying(false);
            }}
            className="p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-zinc-800 transition-colors cursor-pointer"
            title="Upload another video"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>

          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-indigo-500 flex items-center justify-center">
              <Sparkles className="w-3.5 h-3.5 text-white" />
            </div>
            <input
              type="text"
              value={project.name}
              onChange={(e) => {
                const name = e.target.value;
                setProject((p) => (p ? { ...p, name } : p));
                schedulePersist(project.id, { name });
              }}
              className="bg-transparent text-sm font-semibold text-white focus:outline-none focus:bg-zinc-900 px-2 py-1 rounded-md max-w-[200px] sm:max-w-xs truncate"
            />
          </div>

          {project.language && (
            <span className="hidden sm:inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-zinc-800/80 border border-zinc-700/60 text-[11px] font-medium text-zinc-300 uppercase">
              <Globe className="w-3 h-3 text-indigo-400" />
              {project.language}
            </span>
          )}
        </div>

        <div className="flex items-center gap-2.5">
          <span className="hidden md:inline text-xs text-zinc-500 font-mono">
            {project.metadata.width}×{project.metadata.height} • {Math.round(project.metadata.fps)}fps
          </span>
          <button
            type="button"
            onClick={handleDownloadSrt}
            disabled={project.groups.length === 0}
            title="Download transcript as .SRT"
            className="px-3 py-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-700/80 disabled:opacity-40 disabled:cursor-not-allowed text-zinc-100 text-xs sm:text-sm font-medium flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <FileText className="w-4 h-4 text-indigo-400" />
            Download SRT
          </button>
          <button
            type="button"
            onClick={handleExport}
            className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs sm:text-sm font-semibold flex items-center gap-2 shadow-lg shadow-indigo-600/20 transition-colors cursor-pointer"
          >
            <Download className="w-4 h-4" />
            Export MP4
          </button>
        </div>
      </header>

      {/* Main Editor Workspace */}
      <div className="flex-1 flex flex-col md:flex-row min-h-0 overflow-hidden">
        {/* Left Panel: Presets, Customization, Transcript */}
        <aside className="w-full md:w-80 lg:w-96 shrink-0 h-72 md:h-full overflow-hidden">
          <CaptionEditor
            style={project.style}
            groups={project.groups}
            words={project.words}
            currentTime={currentTime}
            onChangeStyle={handleChangeStyle}
            onEditWord={handleEditWord}
            onSeek={handleSeek}
          />
        </aside>

        {/* Center + Bottom */}
        <div className="flex-1 flex flex-col min-w-0 min-h-0">
          <main className="flex-1 min-h-0 bg-[#070709] flex items-center justify-center">
            <VideoPreview
              videoUrl={apiUrl(project.videoUrl)}
              metadata={project.metadata}
              groups={project.groups}
              style={project.style}
              videoRef={videoRef}
              currentTime={currentTime}
              isPlaying={isPlaying}
              isMuted={isMuted}
              onTimeUpdate={setCurrentTime}
              onPlayStateChange={setIsPlaying}
              onToggleMute={() => setIsMuted((m) => !m)}
            />
          </main>

          <CaptionTimeline
            groups={project.groups}
            duration={project.metadata.duration}
            currentTime={currentTime}
            onSeek={handleSeek}
          />
        </div>
      </div>

      <ExportPanel
        isOpen={exportOpen}
        job={exportJob}
        error={exportError}
        onClose={() => setExportOpen(false)}
      />
    </div>
  );
}

export default App;
