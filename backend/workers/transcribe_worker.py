import sys
import json
import os
from faster_whisper import WhisperModel
from number_normalizer import normalize_numbers_in_words


def emit(payload: dict) -> None:
    print(json.dumps(payload, ensure_ascii=False), flush=True)


def main() -> None:
    if len(sys.argv) < 2:
        emit({"type": "error", "error": "Missing audio file path"})
        sys.exit(1)

    audio_path = sys.argv[1]
    model_size = sys.argv[2] if len(sys.argv) > 2 else os.environ.get("WHISPER_MODEL", "small")
    language_arg = sys.argv[3] if len(sys.argv) > 3 and sys.argv[3] != "auto" else None

    if not os.path.exists(audio_path):
        emit({"type": "error", "error": f"Audio file not found: {audio_path}"})
        sys.exit(1)

    try:
        cpu_threads = min(8, os.cpu_count() or 4)
        emit({"type": "progress", "progress": 12, "stage": f"Loading Whisper ({model_size}) AI model..."})
        model = WhisperModel(
            model_size,
            device="cpu",
            compute_type="int8",
            cpu_threads=cpu_threads,
            num_workers=2,
        )

        initial_prompt = None
        if language_arg == "hi":
            initial_prompt = "नमस्ते, यह हिंदी और हिंग्लिश वीडियो है। सही शब्दों और विराम चिह्नों का उपयोग करें।"
        elif language_arg == "en":
            initial_prompt = "Clear, accurately punctuated English speech transcription."

        emit({"type": "progress", "progress": 25, "stage": "Detecting speech & generating word timestamps..."})
        segments_iter, info = model.transcribe(
            audio_path,
            language=language_arg,
            beam_size=3,
            best_of=3,
            patience=1.0,
            initial_prompt=initial_prompt,
            word_timestamps=True,
            vad_filter=True,
            vad_parameters={
                "threshold": 0.35,
                "min_silence_duration_ms": 200,
                "speech_pad_ms": 300,
            },
            condition_on_previous_text=False,
            no_speech_threshold=0.75,
            log_prob_threshold=-1.2,
            compression_ratio_threshold=2.4,
            hallucination_silence_threshold=2.0,
        )

        total_duration = max(0.1, float(info.duration or 0.1))
        words = []
        word_idx = 0

        for segment in segments_iter:
            if segment.words:
                for w in segment.words:
                    text = (w.word or "").strip()
                    if not text:
                        continue
                    start = round(max(0.0, float(w.start)), 3)
                    end = round(max(start + 0.04, float(w.end)), 3)
                    prob = round(float(w.probability), 3) if w.probability is not None else 0.9
                    word_idx += 1
                    words.append({
                        "id": f"w_{word_idx}",
                        "word": text,
                        "start": start,
                        "end": end,
                        "confidence": prob,
                    })

            seg_progress = 25 + int(min(1.0, float(segment.end) / total_duration) * 68)
            emit({
                "type": "progress",
                "progress": min(93, seg_progress),
                "stage": f"Transcribing speech ({min(100, int((segment.end / total_duration) * 100))}%)...",
            })

        words = normalize_numbers_in_words(words)

        emit({
            "type": "result",
            "language": info.language or "en",
            "languageProbability": round(float(info.language_probability or 0.0), 3),
            "duration": round(total_duration, 3),
            "words": words,
        })
    except Exception as exc:
        emit({"type": "error", "error": str(exc)})
        sys.exit(1)


if __name__ == "__main__":
    main()
