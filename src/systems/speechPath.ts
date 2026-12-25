// Use the translated sentence so different scripts can share the same scene.
export function speechPath(language: string, text: string) {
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
