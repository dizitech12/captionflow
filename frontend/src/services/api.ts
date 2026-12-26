import { CaptionGroup, CaptionStyle, JobState, ProjectData, WordTimestamp } from '../../../shared/types';

export const API_BASE = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '');

export function apiUrl(path: string): string {
  return `${API_BASE}${path}`;
}

export async function uploadVideo(
  file: File,
  onUploadProgress?: (pct: number) => void
): Promise<ProjectData> {
  return new Promise((resolve, reject) => {
    const formData = new FormData();
    formData.append('video', file);

    const xhr = new XMLHttpRequest();
    xhr.open('POST', apiUrl('/api/upload'));

    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable && onUploadProgress) {
        onUploadProgress(Math.round((e.loaded / e.total) * 100));
      }
    };

    xhr.onload = () => {
      try {
        const data = JSON.parse(xhr.responseText);
        if (xhr.status >= 200 && xhr.status < 300) {
          resolve(data.project);
        } else {
          reject(new Error(data.error || 'Upload failed'));
        }
      } catch {
        reject(new Error('Invalid server response during upload'));
      }
    };

    xhr.onerror = () => reject(new Error('Network error while uploading video'));
    xhr.send(formData);
  });
}

export async function startTranscription(
  projectId: string,
  language: string,
  modelSize: string,
  groqApiKey?: string
): Promise<JobState> {
  const res = await fetch(apiUrl(`/api/projects/${projectId}/transcribe`), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ language, modelSize, groqApiKey }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Failed to start transcription');
  return data.job;
}

export async function updateProject(
  projectId: string,
  patch: {
    name?: string;
    style?: Partial<CaptionStyle>;
    words?: WordTimestamp[];
    groups?: CaptionGroup[];
  }
): Promise<ProjectData> {
  const res = await fetch(apiUrl(`/api/projects/${projectId}`), {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(patch),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Failed to update project');
  return data.project;
}

export async function startExport(
  projectId: string,
  style: CaptionStyle,
  groups: CaptionGroup[]
): Promise<JobState> {
  const res = await fetch(apiUrl(`/api/projects/${projectId}/export`), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ style, groups }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Failed to start export');
  return data.job;
}

export async function convertAudioToSrt(
  file: File,
  language: string,
  modelSize: string,
  groqApiKey?: string
): Promise<JobState> {
  const formData = new FormData();
  formData.append('audio', file);
  formData.append('language', language);
  formData.append('modelSize', modelSize);
  if (groqApiKey?.trim()) {
    formData.append('groqApiKey', groqApiKey.trim());
  }

  const res = await fetch(apiUrl('/api/audio-to-srt'), {
    method: 'POST',
    body: formData,
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Failed to start audio-to-SRT conversion');
  return data.job;
}

export async function getJobStatus(jobId: string): Promise<JobState> {
  const res = await fetch(apiUrl(`/api/jobs/${jobId}`));
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Failed to fetch job status');
  return data.job;
}

export async function pollJob(
  jobId: string,
  onUpdate: (job: JobState) => void,
  intervalMs = 600
): Promise<JobState> {
  while (true) {
    const job = await getJobStatus(jobId);
    onUpdate(job);
    if (job.status === 'completed' || job.status === 'failed') {
      return job;
    }
    await new Promise((r) => setTimeout(r, intervalMs));
  }
}
