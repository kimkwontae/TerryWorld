import en from '../i18n/en.json' with { type: 'json' };
import manifest from './speech/manifest.json' with { type: 'json' };

interface VoiceLine {
  ko: string;
  en: string;
  file: string;
}

const VOICE_LINES = manifest.lines as Record<string, VoiceLine>;
export const rideHints = manifest.rideHints;
const STABLE_PATHS = new Map<string, string>();
for (const line of Object.values(VOICE_LINES)) {
  STABLE_PATHS.set(`ko:${line.ko}`, `./speech/ko/${line.file}`);
  STABLE_PATHS.set(`en:${line.en}`, `./speech/en/${line.file}`);
}

/** Resolve a stable voice id to its Korean source sentence. */
export function voicePrompt(id: string): string | undefined {
  return VOICE_LINES[id]?.ko;
}

for (const [id, text] of Object.entries(rideHints)) {
  STABLE_PATHS.set(`ko:${text}`, `./speech/ko/${id}.mp3`);
  STABLE_PATHS.set(`en:${en[text as keyof typeof en]}`, `./speech/en/${id}.mp3`);
}

// Curated lines use stable id filenames; other lines keep the sentence slug
// for backwards compatibility while they are migrated incrementally.
export function speechPath(language: string, text: string) {
  const stable = STABLE_PATHS.get(`${language}:${text}`);
  if (stable) return stable;
  const name = text.replace(/[^가-힣a-zA-Z0-9]+/g, '-').replace(/^-|-$/g, '');
  return `./speech/${language}/${name}.mp3`;
}

// Prefer a complete sentence. A cart item, price and follow-up can also
// come from separate recordings. Never silently drop a missing line.
export function speechSequence(language: string, text: string, files: Record<string, string>) {
  const whole = files[speechPath(language, text)];
  if (whole) return [{ line: text, url: whole }];
  const clips = [];
  for (const line of text.split('\n')) {
    const url = files[speechPath(language, line)];
    if (!url) return [];
    clips.push({ line, url });
  }
  return clips;
}
