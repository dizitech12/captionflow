# CaptionFlow AI — Animated Video Caption Generator

A standalone, AI-powered animated video caption generator built with React, TypeScript, Tailwind CSS, Node.js/Express, FFmpeg, `@napi-rs/canvas`, and `faster-whisper`.

## Project Structure

- `shared/` — Shared TypeScript types, automatic caption grouping (`captionFormatter.ts`), animation/theme presets (`presets.ts`), and the deterministic Canvas 2D renderer (`captionRenderer.ts`) used by both the live browser preview and the backend FFmpeg export pipeline.
- `backend/` — Express API, FFmpeg audio extraction & video probing, Python `faster-whisper` word-level transcription worker (`workers/transcribe_worker.py`), and frame-accurate RGBA-to-MP4 export service (`exportService.ts`).
- `frontend/` — React + Vite + Tailwind CSS studio editor with drag-and-drop upload, 10 animated caption presets, full typography/color/position/appearance customization, synchronized Canvas preview, word-level timeline, and MP4 export.
- `storage/` — Local storage for `uploads/`, `audio/`, `exports/`, and `temporary/`.

## Running the Application

Double-click [`start.bat`](start.bat) to launch both servers and open `http://localhost:5173` automatically, or start them manually:

Start the backend server (port 4000):

```powershell
npm --prefix backend run dev
```

Start the frontend dev server (port 5173):

```powershell
npm --prefix frontend run dev
```

Open `http://localhost:5173` in your browser.
