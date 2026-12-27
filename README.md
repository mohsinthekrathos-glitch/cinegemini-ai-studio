# CineGemini AI Studio

Mobile-friendly AI Video Editing & Script-to-Video Studio powered by the **Google Gemini** model family (`@google/genai` v3.12+ with `v1beta` Interactions API).

## Features
- **Script / Topic → Video Storyboard**: Enter any topic or full script (Hindi, Hinglish, English) and generate structured multi-scene timelines with camera cues, transitions, captions, and voiceover narration.
- **All Latest Gemini Models (Dec 2026)**:
  - **Reasoning / Brain**: `gemini-4-carbon`, `gemini-4-neon`, `gemini-helium`, `gemini-4-hydrogen`, `gemini-3.8-flash`, `gemini-3.6-flash`, `gemini-3.5-flash-lite`, `gemini-3.1-flash-lite`, `gemini-3.1-pro-preview`, `gemini-3-flash-preview`, `gemini-2.5-flash-lite`
  - **Video & Interactive Worlds**: `gemini-omni-1.2-flash` (3s–15s, up to 4K, conversational edits via `previous_interaction_id`), `genie-4` (24fps interactive worlds)
  - **Images / Keyframes**: `gemini-nano-banana-3`, `gemini-nano-banana-2.1`, `gemini-3.1-flash-image`, `gemini-3.1-flash-lite-image`, `gemini-3-pro-image`, `gemini-2.5-flash-image`
  - **Expressive Voice TTS**: `gemini-3.8-flash-tts` (130 languages, inline tags like `[excited]`, `[whispers]`, Voice design), `gemini-3.8-flash-lite-tts`
  - **Live Voice & Translation**: `gemini-live-1`, `gemini-live-duplex-1`, `gemini-4-live`, `gemini-4-live-translate`
  - **Auto-Captions / STT**: `gemini-transcribe-1`, `gemini-transcribe-live-1`
  - **Music Scoring**: `lyria-4` (48 kHz stereo up to 5 min), `lyria-3.5`, `lyria-3-clip-preview`
  - **Agents & Specialized**: `deep-research-preview-04-2026`, `antigravity-preview-09-2026`, `gemini-decision-2`, `gemini-embedding-2`
- **Multi-Track Mobile-Friendly Editor**: Scene reordering, duration trimming, conversational AI edit commands, color grading LUTs, kinetic word-pop captions, and aspect ratios (`9:16`, `16:9`, `1:1`, `4:5`).
- **Voice & Live Studio**: Expressive TTS tags, dual-speaker mode, animated waveform visualizer, and live mic speech-to-captions.
- **Real Video Export**: In-browser `.webm` rendering (`MediaRecorder`), `.srt`/`.vtt` captions, project JSON import/export, and dynamic SDK code generator.

## Quick Start

```bash
cd gemini-video-studio
npm install
cp .env.example .env
# Add your GEMINI_API_KEY inside .env (optional — Preview Mode works without it!)
npm start
```

Open `http://localhost:3000` in your browser.

## API Endpoints
| Route | Model | Purpose |
|-------|-------|---------|
| `GET /api/health` | — | Check server & API key status |
| `GET /api/models` | — | List active Dec 2026 Gemini models |
| `POST /api/storyboard` | `gemini-helium` / `4-carbon` / `4-neon` | Topic or script → JSON scenes |
| `POST /api/video/generate` | `gemini-omni-1.2-flash` | Generate or conversationally edit video clips |
| `POST /api/image` | `gemini-nano-banana-3` | Generate 1K–8K keyframe visuals |
| `POST /api/tts` | `gemini-3.8-flash-tts` | Expressive WAV voiceover with tags |
| `POST /api/music` | `lyria-4` | 48 kHz stereo soundtrack |

## GitHub References Used
Patterns and migration rules verified against:
- `google-gemini/gemini-skills` (`gemini-api-dev`, `gemini-omni-flash-api`, Dec 2026 migration guide)
- `googleapis/js-genai` (v3.12.0 release, `v1beta` Interactions API opt-in)
- `GoogleCloudPlatform/genmedia-creative-studio` (workflow architecture)
- `Evolink-AI/awesome-gemini-omni-1.2-flash-API-guide-and-prompt` (prompt engineering & resolution matrix)
