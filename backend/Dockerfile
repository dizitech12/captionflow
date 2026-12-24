FROM node:20-bookworm-slim

# Install FFmpeg, Python 3, and font packages for Indic/Latin rendering
RUN apt-get update && apt-get install -y --no-install-recommends \
    ffmpeg \
    python3 \
    python3-pip \
    python3-venv \
    fonts-noto-core \
    fonts-noto-extra \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app

# Copy shared & backend source
COPY shared ./shared
COPY backend/package*.json ./backend/
RUN npm --prefix backend install

COPY backend ./backend

# Create Python venv and install faster-whisper
RUN python3 -m venv backend/.venv \
    && backend/.venv/bin/pip install --no-cache-dir faster-whisper

RUN mkdir -p storage/uploads storage/audio storage/exports storage/temporary assets/fonts

ENV PORT=4000
EXPOSE 4000

CMD ["npm", "--prefix", "backend", "run", "dev"]
