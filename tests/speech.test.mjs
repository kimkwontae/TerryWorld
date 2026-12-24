import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { orders, flavors } from '../src/games/attractions/play.ts';
import en from '../src/i18n/en.json' with { type: 'json' };
import { speechPath } from '../src/systems/speechPath.ts';

const prompts = [
  '첫 손님을 빈 목마에 태워 줘!', '모두 탔어요! 출발!',
  '아기 오리를 찾아 줘!', '꽥!', '다 같이 오리 집으로 가자!',
  '우리 아기들을 찾아 줘서 고마워!', '어머, 아기들이 또 나갔네!', '다시 데려다줄까?',
  ...orders.map(o => o.line), ...flavors.map(f => f.hint), '내가 주문한 거야. 고마워!',
];

for (const language of ['ko', 'en']) {
  test(`each attraction prompt resolves to a distinct offline ${language} recording`, () => {
    const files = new Set();
    for (const source of prompts) {
      const text = language === 'en' ? en[source] : source;
      assert.ok(text, source);
      const path = speechPath(language, text);
      const file = readFileSync(new URL('../src/systems/' + path, import.meta.url));
      assert.ok(file.length > 1024, path);
      assert.ok(file.toString('ascii', 0, 3) === 'ID3' || (file[0] === 255 && (file[1] & 224) === 224), path);
      files.add(path);
    }
    assert.equal(files.size, prompts.length);
  });
}
