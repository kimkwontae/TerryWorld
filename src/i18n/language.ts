import { SaveManager } from '../systems/SaveManager';
import en from './en.json';

export const LANGUAGE_CHANGED = 'terri-language-changed';
export const language = () => SaveManager.getSettings().language;
export const speechLocale = () => language() === 'en' ? 'en-US' : 'ko-KR';

const words: Readonly<Record<string, string>> = en;

// Keep the Korean source intact so paused scenes can switch in either direction.
function translateLine(line: string): string {
  if (Object.prototype.hasOwnProperty.call(words, line)) return words[line];
  if (!/[가-힣]/.test(line)) return line;
  const progress = line.match(/^(.+?)(\s+·\s+\d+\/\d+|\s+\d+ \/ \d+)$/);
  if (progress) return translateLine(progress[1]) + progress[2];
  const completed = line.match(/^(과일|동물|탈것|사람) 완성!$/);
  if (completed) return `${translateLine(completed[1])} complete!`;
  return line
    .replace(/^([0-9,]+)원$/, '$1 won')
    .replace(/^승객 (\d+\/\d+)$/, 'Passengers $1')
    .replace(/^레시피 (\d+\/\d+)$/, 'Recipe $1')
    .replace(/^(\d+)가지 요리를 모두 만들었어요!$/, 'You made all $1 dishes!')
    .replace(/^(\d+)단계 \/ (\d+)$/, 'Level $1 / $2')
    .replace(/^(\d+)단계 성공!$/, 'Level $1 complete!')
    .replace(/^(\d+)개 음$/, '$1 notes');
}

export function translate(source: string): string {
  if (language() !== 'en') return source;
  if (Object.prototype.hasOwnProperty.call(words, source)) return words[source];
  return source.split('\n').map(translateLine).join('\n');
}

export function updateDocumentLanguage(): void {
  document.documentElement.lang = language();
  document.title = translate('태리월드');
  const title = document.querySelector('.rotate-title');
  const hint = document.querySelector('.rotate-sub');
  if (title) title.textContent = translate('가로로 돌려 주세요');
  if (hint) hint.textContent = translate('태리월드는 가로 화면에서 더 재미있어요');
}
