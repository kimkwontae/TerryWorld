import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import test from 'node:test';
import { orders, flavors } from '../src/games/attractions/play.ts';
import en from '../src/i18n/en.json' with { type: 'json' };
import { speechPath, speechSequence, voicePrompt, rideHints } from '../src/systems/speechPath.ts';
import { aisles, capacity, missions, products, weights, won } from '../src/games/mart/shopping.ts';
import { growthWords, plants, starterLine } from '../src/games/garden/plants.ts';
import { missions as rescues } from '../src/games/fire/route.ts';

const prompts = [
  '친구를 끌어서 롤러코스터에 태워 줘!', '자, 출발한다!', '우와, 신난다!', '도착했어! 한 번 더 탈까?',
  '우리 맨 앞에 있는 친구부터 태워 볼까?', '우와, 다 탔다! 출발!',
  '태리야, 아기 오리들 좀 찾아 줄래?', '꽥!', '다 모였네! 엄마한테 가자.',
  '아휴, 우리 아기들! 찾아 줘서 고마워.', '어머, 얘들 또 어디 갔지?', '같이 데리러 갈까?',
  ...orders.map(o => o.line), ...flavors.map(f => f.hint), '우와, 진짜 맛있겠다! 고마워!',
];

const playLines = [
  ...plants.flatMap(([id, name]) => [name, starterLine(id), ...growthWords(id)]),
  '우리 뭐 심어 볼까? 씨앗을 골라 봐.', '오른쪽 아래 분무기로 물을 줘 볼까?', '어? 비가 오네!',
  '반짝이는 식물을 톡 눌러 봐.', '빈 화분에 심어 보자.', '또 심어 볼까?',
  '나비', '꿀벌', '개구리', '달팽이', '무당벌레', '바람개비',
  '태리 소방관, 출동!', ...rescues.map(m => m.call), '화면을 꾹 누르고 옆으로 움직여 봐.',
  '다 왔다!', '불꽃을 꾹 눌러서 물을 뿌려 줘!', '우와, 다 껐다! 고마워, 태리야!', '다음은 어디지?',
  '이 기기에서는 3D 놀이를 열 수 없어요',
  '영', '하나', '둘', '셋', '넷', '다섯', '여섯', '일곱', '여덟', '아홉', '열', '열하나', '열둘',
];

const martLines = [
  ...missions.map(m => m.request), ...aisles.map(a => a.name), ...Object.values(products).map(([name]) => name),
  '태리야, 사고 싶은 걸 골라 봐!', '우리 쪽지를 다시 볼까?', '다 담았다! 계산하러 가자.',
  '물건을 톡 누르거나, 리더기로 찍어 볼까?', '돈을 누르거나 여기로 옮겨 볼까?', '딱 맞네!',
  '거스름돈이야.', '영수증을 아래로 쭉 당겨 봐.', '태리야, 장 봐 줘서 고마워!', '모두 얼마일까?', '여기서 찾아보자!',
];

function recordings(language) {
  const dir = './speech/' + language + '/';
  const names = readdirSync(new URL('../src/systems/' + dir, import.meta.url));
  return Object.fromEntries(names.map(name => [dir + name, name]));
}

test('complete recordings take priority and an incomplete sequence falls back as a whole', () => {
  const files = recordings('ko');
  const text = '사과\n100원';
  assert.deepEqual(speechSequence('ko', text, files).map(c => c.url), ['사과.mp3', '100원.mp3']);
  assert.deepEqual(speechSequence('ko', '사과\n없는 대사', files), []);
  files[speechPath('ko', text)] = 'whole.mp3';
  assert.deepEqual(speechSequence('ko', text, files), [{ line: text, url: 'whole.mp3' }]);
});

test('the additional game instructions have Korean recordings and English translations', () => {
  const files = recordings('ko');
  for (const source of [
    '먹이를 동물한테 끌어다 줘 볼까?', '어라? 다른 먹이를 줘 보자.',
    '화면을 꾹 누르고, 옆으로 움직여서 별을 모아 봐!', '우와, 별을 다 모았어!',
    '사람들을 기차에 태워 볼까? 내릴 땐 창문을 톡 눌러 봐.', '어, 여기는 꽉 찼네. 옆 칸에 태워 볼까?',
    '먹이를 물고기 위로 옮겨 볼까?', '우와, 물고기가 이만큼 컸어!',
    '그림과 글자를 보고 같은 인형을 찾아볼까?', '그림을 다시 볼까?',
    '그림에 있는 재료를 냄비에 넣어 보자.', '이제 불 켜기 버튼을 눌러 봐.', '어떤 재료가 필요한지 다시 볼까?',
    '아래에 있는 블록을 끌어서 별까지 쌓아 봐.', '와, 별에 닿았어!',
    '좋아하는 색을 고르고 손가락으로 그려 봐.', '그림을 다 지울까?', '우와, 멋진 그림이다!',
    '반짝이는 곳을 톡 눌러 봐.', '이번엔 마음대로 연주해 봐!', '어떤 노래를 연주해 볼까?',
    '반짝이는 도구를 골라서 동물을 톡 눌러 줘.', '이제 동물을 눌러 봐.', '다 나았어! 돌봐 줘서 고마워.',
  ]) {
    assert.ok(en[source], source);
    assert.ok(files[speechPath('ko', source)], source);
  }
});

for (const language of ['ko', 'en']) {
  test(`mart, garden, fire and train counting resolve offline in ${language}`, () => {
    const files = recordings(language);
    const local = source => language === 'ko' ? source : en[source];
    const amount = n => language === 'ko' ? won(n) : won(n).replace('원', ' won');
    for (const source of new Set([...martLines, ...playLines])) {
      assert.ok(local(source), source);
      assert.ok(files[speechPath(language, local(source))], source);
    }
    const largest = capacity * Math.max(...Object.values(products).map(([, price]) => price));
    for (let n = 0; n <= largest; n += 100) assert.ok(files[speechPath(language, amount(n))], amount(n));
    for (const [id, [name, price]] of Object.entries(products)) {
      const readings = [amount(price)];
      if (weights[id]) readings.push(weights[id] + ' g');
      for (const reading of readings) {
        const lines = [local(name), reading];
        assert.deepEqual(speechSequence(language, lines.join('\n'), files).map(c => c.line), lines);
      }
    }
  });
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

test('every bilingual prompt has a matching built-in English recording', () => {
  const koFiles = recordings('ko');
  const enFiles = recordings('en');
  let checked = 0;
  for (const [ko, enText] of Object.entries(en)) {
    if (ko.includes('\n')) continue;
    if (!koFiles[speechPath('ko', ko)]) continue;
    checked += 1;
    assert.ok(enFiles[speechPath('en', enText)], `${ko} -> ${enText}`);
  }
  assert.equal(Object.keys(koFiles).length, 294);
  assert.equal(Object.keys(enFiles).length, 295);
  assert.ok(checked >= 209, `checked ${checked}`);
});

test('curated voice lines have stable id filenames for both languages', () => {
  const manifest = JSON.parse(readFileSync(new URL('../src/systems/speech/manifest.json', import.meta.url)));
  const lines = manifest.lines;
  const ids = Object.keys(lines);
  assert.ok(ids.length >= 20);
  const seen = new Set();
  for (const id of ids) {
    const line = lines[id];
    assert.equal(en[line.ko], line.en);
    assert.equal(line.file, `${id}.mp3`);
    assert.equal(voicePrompt(id), line.ko);
    for (const [lang, text] of [['ko', line.ko], ['en', line.en]]) {
      const key = `${lang}:${text}`;
      assert.ok(!seen.has(key), `duplicate voice text ${key}`);
      seen.add(key);
      const path = speechPath(lang, text);
      assert.equal(path, `./speech/${lang}/${line.file}`);
      assert.ok(existsSync(new URL('../src/systems/' + path.slice(2), import.meta.url)), path);
    }
  }
});

test('extra ride hints have offline audio in both languages', () => {
  const files = { ...recordings('ko'), ...recordings('en') };
  for (const [id, text] of Object.entries(rideHints)) {
    assert.ok(en[text]);
    for (const [lang, line] of [['ko', text], ['en', en[text]]]) {
      const path = './speech/' + lang + '/' + id + '.mp3';
      assert.ok(files[path], path);
      assert.equal(speechPath(lang, line), path);
    }
  }
});
