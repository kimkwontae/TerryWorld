import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { orders, flavors } from '../src/games/attractions/play.ts';
import en from '../src/i18n/en.json' with { type: 'json' };
import { speechPath } from '../src/systems/speechPath.ts';

const prompts = [
  '우리 맨 앞에 있는 친구부터 태워 볼까?', '우와, 다 탔다! 출발!',
  '태리야, 아기 오리들 좀 찾아 줄래?', '꽥!', '이제 엄마한테 데려다주자!',
  '우리 아기들 찾아 줘서 정말 고마워요!', '어머, 얘들 또 어디 갔지?', '우리 다시 데리러 갈까?',
  ...orders.map(o => o.line), ...flavors.map(f => f.hint), '우와, 진짜 맛있겠다! 고마워!',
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

test('Korean requests name the scoops from the bottom up and each hint names the right flavor', () => {
  // Match mint chocolate as one flavor before looking for chocolate.
  const names = flavors.map(f => f.name);
  const pattern = new RegExp([...names].sort((a, b) => b.length - a.length).join('|'), 'g');
  for (const { name, hint } of flavors) assert.deepEqual(hint.match(pattern), [name]);
  for (const { line, scoops } of orders) {
    const mentioned = line.match(pattern);
    if (line.includes('두 개')) mentioned.push(mentioned[0]);
    assert.deepEqual(mentioned, scoops.map(i => names[i]), line);
  }
});
