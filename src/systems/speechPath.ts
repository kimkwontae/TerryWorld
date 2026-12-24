// Use the translated sentence so different scripts can share the same scene.
export function speechPath(language: string, text: string) {
  const name = text.replace(/[^가-힣a-zA-Z0-9]+/g, '-').replace(/^-|-$/g, '');
  return `./speech/${language}/${name}.mp3`;
}
