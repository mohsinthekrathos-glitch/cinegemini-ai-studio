import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(cors());
app.use(express.json({ limit: '15mb' }));
app.get('/CineGemini-AI-Studio.apk', (_req, res) => {
  res.setHeader('Content-Type', 'application/vnd.android.package-archive');
  res.setHeader('Content-Disposition', 'attachment; filename="CineGemini-AI-Studio.apk"');
  res.sendFile(path.join(__dirname, 'public', 'CineGemini-AI-Studio.apk'));
});
app.use(express.static(path.join(__dirname, 'public')));

const PORT = Number(process.env.PORT || 8080);
const HOST = process.env.K_SERVICE ? '0.0.0.0' : '127.0.0.1';

// Official SDK v3.12+ defaults to v1; opt into v1beta so Lyria 4, Gemini 3.8 TTS,
// Nano Banana 3 (8K/PNG/alpha), Transcribe 1, and Live Interactions work seamlessly.
function getClient(overrideKey) {
  const apiKey = (overrideKey || process.env.GEMINI_API_KEY || '').trim();
  if (!apiKey) return null;
  return new GoogleGenAI({
    apiKey,
    httpOptions: { apiVersion: 'v1beta' }
  });
}

// Curated active Gemini model catalog (verified Dec 2026 via google-gemini/gemini-skills)
const MODEL_CATALOG = {
  reasoning: [
    'gemini-4-carbon',
    'gemini-4-neon',
    'gemini-helium',
    'gemini-4-hydrogen',
    'gemini-3.8-flash',
    'gemini-3.6-flash',
    'gemini-3.5-flash-lite',
    'gemini-3.1-flash-lite',
    'gemini-3.1-pro-preview',
    'gemini-3-flash-preview',
    'gemini-2.5-flash-lite'
  ],
  video: ['gemini-omni-1.2-flash', 'genie-4'],
  image: [
    'gemini-nano-banana-3',
    'gemini-nano-banana-2.1',
    'gemini-3.1-flash-image',
    'gemini-3.1-flash-lite-image',
    'gemini-3-pro-image',
    'gemini-2.5-flash-image'
  ],
  tts: ['gemini-3.8-flash-tts', 'gemini-3.8-flash-lite-tts'],
  live: [
    'gemini-live-1',
    'gemini-live-duplex-1',
    'gemini-4-live',
    'gemini-4-live-translate'
  ],
  transcribe: ['gemini-transcribe-1', 'gemini-transcribe-live-1', 'gemini-3.5-transcribe'],
  music: ['lyria-4', 'lyria-3.5', 'lyria-3-clip-preview'],
  agents: [
    'deep-research-preview-04-2026',
    'deep-research-max-preview-04-2026',
    'antigravity-preview-09-2026',
    'gemini-decision-2',
    'gemini-embedding-2'
  ]
};

app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    hasApiKey: Boolean(process.env.GEMINI_API_KEY),
    apiVersion: 'v1beta',
    sdk: '@google/genai ^3.12.0'
  });
});

app.get('/api/models', (_req, res) => {
  res.json({ models: MODEL_CATALOG, updated: '2026-12-27' });
});

// Script / Topic -> Structured Multi-Scene Storyboard (Interactions API)
app.post('/api/storyboard', async (req, res) => {
  try {
    const {
      text,
      mode = 'topic',
      count = 5,
      lang = 'hinglish',
      style = 'cinematic',
      ratio = '9:16',
      model = 'gemini-helium',
      thinkingLevel = 'medium'
    } = req.body || {};

    if (!text || !String(text).trim()) {
      return res.status(400).json({ error: 'text (topic or script) is required' });
    }

    const ai = getClient(req.headers['x-gemini-api-key']);
    if (!ai) {
      return res.status(503).json({
        error: 'GEMINI_API_KEY not configured. Set it in .env or pass x-gemini-api-key header.'
      });
    }

    const prompt = [
      `You are a senior AI video director. Convert the following ${mode} into a JSON array of exactly ${count} scenes.`,
      `Language for narration: ${lang}. Visual style: ${style}. Aspect ratio: ${ratio}.`,
      `Return ONLY valid JSON (no markdown fences) with objects shaped like:`,
      `{"title":"2-5 word headline","narration":"natural spoken line 10-20 words","visualPrompt":"cinematic camera & subject prompt for gemini-omni-1.2-flash","duration":5,"camera":"zoom-in|zoom-out|pan-right|pan-left|static","transition":"fade|zoom|slide|cut","motif":"orb|waves|bars|rays|stars|frames"}`,
      `Input: ${text}`
    ].join('\n');

    const interaction = await ai.interactions.create({
      model,
      input: prompt,
      generation_config: { thinking_level: thinkingLevel }
    });

    const rawText = interaction.output_text || interaction.steps?.at(-1)?.content?.[0]?.text || '';
    const match = rawText.match(/\[[\s\S]*\]/);
    if (!match) {
      return res.status(502).json({ error: 'Could not parse storyboard JSON', raw: rawText });
    }
    res.json({ interactionId: interaction.id, model, scenes: JSON.parse(match[0]) });
  } catch (err) {
    res.status(500).json({ error: err.message || 'Storyboard generation failed' });
  }
});

// Video Generation & Multi-Turn Conversational Editing (Gemini Omni 1.2 Flash)
app.post('/api/video/generate', async (req, res) => {
  try {
    const {
      prompt,
      model = 'gemini-omni-1.2-flash',
      duration = 8,
      aspectRatio = '9:16',
      resolution = '720p',
      previousInteractionId
    } = req.body || {};

    if (!prompt) return res.status(400).json({ error: 'prompt is required' });
    const ai = getClient(req.headers['x-gemini-api-key']);
    if (!ai) return res.status(503).json({ error: 'GEMINI_API_KEY not configured' });

    const payload = {
      model,
      input: prompt,
      generation_config: {
        duration_seconds: Math.max(3, Math.min(15, Number(duration) || 8)),
        aspect_ratio: aspectRatio,
        resolution
      }
    };
    if (previousInteractionId) {
      payload.previous_interaction_id = previousInteractionId;
    }

    const interaction = await ai.interactions.create(payload);
    res.json({
      interactionId: interaction.id,
      model,
      outputVideo: interaction.output_video || null,
      steps: interaction.steps || []
    });
  } catch (err) {
    res.status(500).json({ error: err.message || 'Video generation failed' });
  }
});

// Keyframe Image Generation (Nano Banana 3 / 2.1)
app.post('/api/image', async (req, res) => {
  try {
    const { prompt, model = 'gemini-nano-banana-3', aspectRatio = '9:16' } = req.body || {};
    if (!prompt) return res.status(400).json({ error: 'prompt is required' });
    const ai = getClient(req.headers['x-gemini-api-key']);
    if (!ai) return res.status(503).json({ error: 'GEMINI_API_KEY not configured' });

    const interaction = await ai.interactions.create({
      model,
      input: prompt,
      generation_config: {
        image_config: { aspect_ratio: aspectRatio }
      }
    });
    res.json({ interactionId: interaction.id, model, steps: interaction.steps || [] });
  } catch (err) {
    res.status(500).json({ error: err.message || 'Image generation failed' });
  }
});

// Studio Expressive Text-to-Speech (Gemini 3.8 Flash TTS / Flash-Lite TTS)
app.post('/api/tts', async (req, res) => {
  try {
    const {
      text,
      model = 'gemini-3.8-flash-tts',
      voiceName = 'Kore',
      styleInstruction
    } = req.body || {};

    if (!text) return res.status(400).json({ error: 'text is required' });
    const ai = getClient(req.headers['x-gemini-api-key']);
    if (!ai) return res.status(503).json({ error: 'GEMINI_API_KEY not configured' });

    const finalInput = styleInstruction ? `${styleInstruction}: ${text}` : text;
    const response = await ai.models.generateContent({
      model,
      contents: finalInput,
      config: {
        responseModalities: ['AUDIO'],
        speechConfig: {
          voiceConfig: { prebuiltVoiceConfig: { voiceName } }
        }
      }
    });

    const part = response.candidates?.[0]?.content?.parts?.[0]?.inlineData;
    if (!part?.data) return res.status(502).json({ error: 'No audio returned from TTS model' });

    res.json({
      model,
      mimeType: part.mimeType || 'audio/wav',
      audioBase64: part.data
    });
  } catch (err) {
    res.status(500).json({ error: err.message || 'TTS generation failed' });
  }
});

// Soundtrack Generation (Lyria 4 — 48kHz stereo, v1beta required)
app.post('/api/music', async (req, res) => {
  try {
    const {
      prompt,
      model = 'lyria-4',
      mimeType = 'audio/mpeg',
      previousInteractionId
    } = req.body || {};

    if (!prompt) return res.status(400).json({ error: 'prompt is required' });
    const ai = getClient(req.headers['x-gemini-api-key']);
    if (!ai) return res.status(503).json({ error: 'GEMINI_API_KEY not configured' });

    const payload = {
      model,
      input: prompt,
      response_format: { type: 'audio', mime_type: mimeType }
    };
    if (previousInteractionId) {
      payload.previous_interaction_id = previousInteractionId;
    }

    const interaction = await ai.interactions.create(payload);
    res.json({ interactionId: interaction.id, model, steps: interaction.steps || [] });
  } catch (err) {
    res.status(500).json({ error: err.message || 'Music generation failed' });
  }
});

app.get('*', (_req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.listen(PORT, HOST, () => {
  console.log(`CineGemini AI Studio running at http://localhost:${PORT}`);
  console.log(`API Key configured: ${Boolean(process.env.GEMINI_API_KEY) ? 'YES' : 'NO (Preview Mode active)'}`);
});
