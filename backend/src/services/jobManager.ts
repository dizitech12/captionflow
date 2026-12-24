import fs from 'fs';
import path from 'path';
import { v4 as uuidv4 } from 'uuid';
import { JobState, ProjectData } from '../../../shared/types';
import { TEMP_DIR } from '../utils/paths';

const PROJECTS_FILE = path.join(TEMP_DIR, 'projects.json');
const JOBS_FILE = path.join(TEMP_DIR, 'jobs.json');

class JobManager {
  private jobs = new Map<string, JobState>();
  private projects = new Map<string, ProjectData>();
  private activeProjectJobs = new Map<string, string>(); // key: `${projectId}:${type}`

  constructor() {
    this.loadProjects();
    this.loadJobs();
  }

  private loadProjects(): void {
    try {
      if (fs.existsSync(PROJECTS_FILE)) {
        const raw = fs.readFileSync(PROJECTS_FILE, 'utf8');
        const list: ProjectData[] = JSON.parse(raw);
        for (const p of list) {
          this.projects.set(p.id, p);
        }
      }
    } catch {
      // Start fresh if corrupted
    }
  }

  private persistProjects(): void {
    try {
      const list = Array.from(this.projects.values());
      fs.writeFileSync(PROJECTS_FILE, JSON.stringify(list, null, 2), 'utf8');
    } catch {
      // Best effort
    }
  }

  private loadJobs(): void {
    try {
      if (fs.existsSync(JOBS_FILE)) {
        const raw = fs.readFileSync(JOBS_FILE, 'utf8');
        const list: JobState[] = JSON.parse(raw);
        for (const j of list) {
          if (j.status === 'queued' || j.status === 'processing') {
            j.status = 'failed';
            j.error = 'Server restarted during processing. Please try again.';
            j.stage = 'Interrupted';
          }
          this.jobs.set(j.id, j);
        }
      }
    } catch {
      // Start fresh
    }
  }

  private persistJobs(): void {
    try {
      // Keep only the most recent 100 jobs without huge transcription payloads
      const list = Array.from(this.jobs.values())
        .slice(-100)
        .map((j) => ({ ...j, transcription: undefined }));
      fs.writeFileSync(JOBS_FILE, JSON.stringify(list, null, 2), 'utf8');
    } catch {
      // Best effort
    }
  }

  saveProject(project: ProjectData): void {
    this.projects.set(project.id, project);
    this.persistProjects();
  }

  getProject(id: string): ProjectData | undefined {
    return this.projects.get(id);
  }

  hasActiveJob(projectId: string, type: 'transcription' | 'export'): JobState | undefined {
    const existingId = this.activeProjectJobs.get(`${projectId}:${type}`);
    if (!existingId) return undefined;
    const job = this.jobs.get(existingId);
    if (job && (job.status === 'queued' || job.status === 'processing')) {
      return job;
    }
    return undefined;
  }

  createJob(projectId: string, type: 'transcription' | 'export', stage: string): JobState {
    const id = uuidv4();
    const job: JobState = {
      id,
      type,
      projectId,
      status: 'queued',
      progress: 0,
      stage,
    };
    this.jobs.set(id, job);
    this.activeProjectJobs.set(`${projectId}:${type}`, id);
    this.persistJobs();
    return job;
  }

  updateJob(id: string, patch: Partial<JobState>): JobState | undefined {
    const job = this.jobs.get(id);
    if (!job) return undefined;
    Object.assign(job, patch);
    if (patch.status === 'completed' || patch.status === 'failed') {
      const key = `${job.projectId}:${job.type}`;
      if (this.activeProjectJobs.get(key) === id) {
        this.activeProjectJobs.delete(key);
      }
      this.persistJobs();
    }
    return job;
  }

  getJob(id: string): JobState | undefined {
    return this.jobs.get(id);
  }
}

export const jobManager = new JobManager();
