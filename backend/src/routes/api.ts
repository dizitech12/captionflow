import express, { Request, Response } from 'express';
import multer from 'multer';
import path from 'path';
import { v4 as uuidv4 } from 'uuid';
import { AUDIO_DIR, EXPORTS_DIR, UPLOADS_DIR, safeUnlink } from '../utils/paths';
import { extractAudio, probeVideo } from '../services/transcription/ffmpegService';
import { runWhisperTranscription } from '../services/transcription/transcriptionService';
import { renderCaptionedVideo } from '../services/rendering/exportService';
import { jobManager } from '../services/jobManager';
import { DEFAULT_CAPTION_STYLE } from '../../../shared/presets';
import { formatCaptionGroups } from '../../../shared/captionFormatter';
import { ProjectData } from '../../../shared/types';

export const apiRouter = express.Router();

const ALLOWED_EXTS = new Set(['.mp4', '.mov', '.webm']);
const ALLOWED_AUDIO_EXTS = new Set(['.mp3', '.wav', '.m4a', '.aac', '.ogg', '.flac', '.opus', '.webm', '.mp4']);
const MAX_UPLOAD_BYTES = 500 * 1024 * 1024; // 500 MB

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, UPLOADS_DIR),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase() || '.mp4';
    cb(null, `${uuidv4()}${ext}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: MAX_UPLOAD_BYTES },
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    if (!ALLOWED_EXTS.has(ext)) {
      cb(new Error('Unsupported video format. Please upload an MP4, MOV, or WebM file.'));
      return;
    }
    cb(null, true);
  },
});

const audioUpload = multer({
  storage,
  limits: { fileSize: MAX_UPLOAD_BYTES },
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    if (!ALLOWED_AUDIO_EXTS.has(ext)) {
      cb(new Error('Unsupported audio format. Please upload MP3, WAV, M4A, AAC, OGG, FLAC, or OPUS.'));
      return;
    }
    cb(null, true);
  },
});

apiRouter.get('/health', (_req: Request, res: Response) => {
  res.json({ status: 'ok', service: 'caption-studio-backend' });
});

apiRouter.post('/upload', upload.single('video'), async (req: Request, res: Response) => {
  if (!req.file) {
    res.status(400).json({ error: 'No video file provided.' });
    return;
  }

  try {
    const metadata = await probeVideo(req.file.path);
    const projectId = uuidv4();
    const baseName = path.basename(req.file.originalname, path.extname(req.file.originalname));

    const project: ProjectData = {
      id: projectId,
      name: baseName || 'Untitled Video',
      videoFilename: req.file.filename,
      videoUrl: `/media/uploads/${req.file.filename}`,
      metadata,
      words: [],
      groups: [],
      style: { ...DEFAULT_CAPTION_STYLE },
      createdAt: new Date().toISOString(),
    };

    jobManager.saveProject(project);
    res.json({ project });
  } catch (err: any) {
    safeUnlink(req.file.path);
    res.status(400).json({
      error: err?.message || 'Could not read the uploaded video. Make sure it is a valid MP4, MOV, or WebM.',
    });
  }
});

apiRouter.get('/projects/:id', (req: Request, res: Response) => {
  const project = jobManager.getProject(String(req.params.id));
  if (!project) {
    res.status(404).json({ error: 'Project not found.' });
    return;
  }
  res.json({ project });
});

apiRouter.patch('/projects/:id', (req: Request, res: Response) => {
  const project = jobManager.getProject(String(req.params.id));
  if (!project) {
    res.status(404).json({ error: 'Project not found.' });
    return;
  }

  const { name, style, words, groups } = req.body;
  if (typeof name === 'string' && name.trim()) {
    project.name = name.trim();
  }
  if (style && typeof style === 'object') {
    const prevMode = project.style.groupingMode;
    const prevMaxWords = project.style.maxWordsPerLine;
    project.style = { ...project.style, ...style };

    if (
      project.words.length > 0 &&
      (project.style.groupingMode !== prevMode || project.style.maxWordsPerLine !== prevMaxWords)
    ) {
      project.groups = formatCaptionGroups(
        project.words,
        project.style.groupingMode,
        project.style.maxWordsPerLine
      );
    }
  }
  if (Array.isArray(words)) {
    project.words = words;
    project.groups = formatCaptionGroups(
      project.words,
      project.style.groupingMode,
      project.style.maxWordsPerLine
    );
  } else if (Array.isArray(groups)) {
    project.groups = groups;
  }

  jobManager.saveProject(project);
  res.json({ project });
});

apiRouter.post('/projects/:id/transcribe', (req: Request, res: Response) => {
  const project = jobManager.getProject(String(req.params.id));
  if (!project) {
    res.status(404).json({ error: 'Project not found.' });
    return;
  }
  if (!project.metadata.hasAudio) {
    res.status(400).json({ error: 'This video does not contain an audio track to transcribe.' });
    return;
  }

  const existing = jobManager.hasActiveJob(project.id, 'transcription');
  if (existing) {
    res.json({ job: existing });
    return;
  }

  const language = typeof req.body?.language === 'string' ? req.body.language : 'auto';
  const modelSize = typeof req.body?.modelSize === 'string' ? req.body.modelSize : 'small';
  const groqApiKey = typeof req.body?.groqApiKey === 'string' ? req.body.groqApiKey : undefined;

  const job = jobManager.createJob(project.id, 'transcription', 'Extracting audio from video...');
  res.json({ job });

  const videoPath = path.join(UPLOADS_DIR, project.videoFilename);
  const audioPath = path.join(AUDIO_DIR, `${project.id}.wav`);

  (async () => {
    try {
      jobManager.updateJob(job.id, { status: 'processing', progress: 5, stage: 'Extracting audio with FFmpeg...' });
      await extractAudio(videoPath, audioPath);

      const result = await runWhisperTranscription({
        audioPath,
        modelSize,
        language,
        groqApiKey,
        groupingMode: project.style.groupingMode,
        maxWordsPerLine: project.style.maxWordsPerLine,
        onProgress: (progress, stage) => {
          jobManager.updateJob(job.id, { progress, stage });
        },
      });

      project.words = result.words;
      project.groups = result.groups;
      project.language = result.language;
      jobManager.saveProject(project);

      jobManager.updateJob(job.id, {
        status: 'completed',
        progress: 100,
        stage: `Transcribed ${result.words.length} words (${result.language.toUpperCase()})`,
        transcription: result,
      });
    } catch (err: any) {
      jobManager.updateJob(job.id, {
        status: 'failed',
        error: err?.message || 'Transcription failed. Please try again.',
        stage: 'Transcription failed',
      });
    } finally {
      safeUnlink(audioPath);
    }
  })();
});

apiRouter.post('/projects/:id/export', (req: Request, res: Response) => {
  const project = jobManager.getProject(String(req.params.id));
  if (!project) {
    res.status(404).json({ error: 'Project not found.' });
    return;
  }

  const existing = jobManager.hasActiveJob(project.id, 'export');
  if (existing) {
    res.json({ job: existing });
    return;
  }

  if (req.body?.style) {
    project.style = { ...project.style, ...req.body.style };
  }
  if (Array.isArray(req.body?.groups)) {
    project.groups = req.body.groups;
  }
  jobManager.saveProject(project);

  const job = jobManager.createJob(project.id, 'export', 'Queuing video export...');
  res.json({ job });

  const videoPath = path.join(UPLOADS_DIR, project.videoFilename);
  const exportFilename = `${project.id}_${Date.now()}.mp4`;
  const outputPath = path.join(EXPORTS_DIR, exportFilename);

  (async () => {
    try {
      jobManager.updateJob(job.id, { status: 'processing', progress: 2, stage: 'Starting FFmpeg export...' });
      await renderCaptionedVideo({
        videoPath,
        outputPath,
        metadata: project.metadata,
        groups: project.groups,
        style: project.style,
        onProgress: (progress, stage) => {
          jobManager.updateJob(job.id, { progress, stage });
        },
      });

      jobManager.updateJob(job.id, {
        status: 'completed',
        progress: 100,
        stage: 'Export ready for download!',
        resultUrl: `/api/exports/${exportFilename}`,
      });
    } catch (err: any) {
      safeUnlink(outputPath);
      jobManager.updateJob(job.id, {
        status: 'failed',
        error: err?.message || 'Video rendering failed.',
        stage: 'Export failed',
      });
    }
  })();
});

apiRouter.post('/audio-to-srt', audioUpload.single('audio'), (req: Request, res: Response) => {
  if (!req.file) {
    res.status(400).json({ error: 'No audio file provided.' });
    return;
  }

  const language = typeof req.body?.language === 'string' ? req.body.language : 'auto';
  const modelSize = typeof req.body?.modelSize === 'string' ? req.body.modelSize : 'small';
  const groqApiKey = typeof req.body?.groqApiKey === 'string' ? req.body.groqApiKey : undefined;

  const job = jobManager.createJob(`audio_${uuidv4()}`, 'transcription', 'Preparing audio...');
  res.json({ job });

  const uploadedPath = req.file.path;
  const wavPath = path.join(AUDIO_DIR, `${job.id}.wav`);

  (async () => {
    try {
      jobManager.updateJob(job.id, { status: 'processing', progress: 10, stage: 'Normalizing audio with FFmpeg...' });
      await extractAudio(uploadedPath, wavPath);

      const result = await runWhisperTranscription({
        audioPath: wavPath,
        modelSize,
        language,
        groqApiKey,
        groupingMode: DEFAULT_CAPTION_STYLE.groupingMode,
        maxWordsPerLine: DEFAULT_CAPTION_STYLE.maxWordsPerLine,
        onProgress: (progress, stage) => {
          jobManager.updateJob(job.id, { progress, stage });
        },
      });

      jobManager.updateJob(job.id, {
        status: 'completed',
        progress: 100,
        stage: `Converted ${result.words.length} words to SRT (${result.language.toUpperCase()})`,
        transcription: result,
      });
    } catch (err: any) {
      jobManager.updateJob(job.id, {
        status: 'failed',
        error: err?.message || 'Audio-to-SRT conversion failed.',
        stage: 'Conversion failed',
      });
    } finally {
      safeUnlink(uploadedPath);
      safeUnlink(wavPath);
    }
  })();
});

apiRouter.get('/jobs/:jobId', (req: Request, res: Response) => {
  const job = jobManager.getJob(String(req.params.jobId));
  if (!job) {
    res.status(404).json({ error: 'Job not found.' });
    return;
  }
  res.json({ job });
});

apiRouter.get('/exports/:filename', (req: Request, res: Response) => {
  const safeName = path.basename(String(req.params.filename));
  const fullPath = path.join(EXPORTS_DIR, safeName);
  res.download(fullPath, `captioned_${safeName}`);
});
