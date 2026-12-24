import express from 'express';
import cors from 'cors';
import fs from 'fs';
import path from 'path';
import { ensureStorageDirs, EXPORTS_DIR, TEMP_DIR, UPLOADS_DIR } from './utils/paths';
import { apiRouter } from './routes/api';

ensureStorageDirs();

// Auto-clean ephemeral uploads/exports older than 1 hour so no media is stored long-term
const MAX_FILE_AGE_MS = 60 * 60 * 1000;
setInterval(() => {
  const now = Date.now();
  for (const dir of [UPLOADS_DIR, EXPORTS_DIR]) {
    try {
      for (const file of fs.readdirSync(dir)) {
        if (file === '.gitkeep') continue;
        const full = path.join(dir, file);
        const stat = fs.statSync(full);
        if (now - stat.mtimeMs > MAX_FILE_AGE_MS) {
          fs.unlinkSync(full);
        }
      }
    } catch {
      // ignore cleanup errors
    }
  }
}, 15 * 60 * 1000).unref();

const app = express();
const PORT = Number(process.env.PORT || 4000);

app.use(cors());
app.use(express.json({ limit: '10mb' }));

app.use('/media/uploads', express.static(UPLOADS_DIR));
app.use('/media/exports', express.static(EXPORTS_DIR));
app.use('/api', apiRouter);

app.use((err: any, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  const message = err?.message || 'Internal server error';
  res.status(err?.status || 500).json({ error: message });
});

app.listen(PORT, () => {
  console.log(`Caption Studio backend listening on http://localhost:${PORT}`);
});
