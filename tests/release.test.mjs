import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { StarDrive } from '../src/games/bumper-cars-3d/StarDrive.ts';
import { privacyPages } from '../src/i18n/privacyPages.ts';

const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');

test('low-end bumper cars are playable even for a child holding in one place', () => {
  const drive = new StarDrive();
  for (let i = 0; i < 600; i++) drive.step(50, true, 0);
  assert.ok(drive.done);
  assert.equal(drive.collected, 8);
  const finish = drive.distance;
  drive.step(50, true, 1);
  assert.equal(drive.distance, finish);
});

test('flat driving respects bounds, stops after release and caps resume deltas', () => {
  const drive = new StarDrive();
  drive.step(30000, true, 1);
  assert.ok(drive.distance < 2);
  for (let i = 0; i < 60; i++) drive.step(30, true, -1);
  assert.equal(drive.x, 310);
  for (let i = 0; i < 60; i++) drive.step(30, false, 0);
  assert.equal(drive.playerSpeed, 0);
});

test('child app excludes ad identifiers and excludes app data from backup', () => {
  const manifest = read('android/app/src/main/AndroidManifest.xml');
  assert.deepEqual(Array.from(manifest.replace(/<uses-permission [^>]*tools:node="remove"[^>]*>/g, '').matchAll(/<uses-permission\s+android:name="([^"]+)"/g), m => m[1]),
    ['android.permission.ACCESS_NETWORK_STATE', 'android.permission.INTERNET']);
  for (const permission of ['com.google.android.gms.permission.AD_ID', 'android.permission.ACCESS_ADSERVICES_AD_ID',
    'android.permission.ACCESS_ADSERVICES_TOPICS', 'android.permission.ACCESS_ADSERVICES_ATTRIBUTION']) {
    assert.ok(manifest.includes('android:name="' + permission + '" tools:node="remove"'));
  }
  assert.match(manifest, /android:allowBackup="false"/);
  assert.match(manifest, /android:usesCleartextTraffic="false"/);
  assert.match(manifest, /android:dataExtractionRules="@xml\/local_data_rules"/);
  const exclusions = read('android/app/src/main/res/xml/local_data_rules.xml');
  for (const group of ['cloud-backup', 'device-transfer']) {
    const section = exclusions.split('<' + group + '>')[1].split('</' + group + '>')[0];
    for (const domain of ['root', 'file', 'database', 'sharedpref', 'external']) {
      assert.ok(section.includes('exclude domain="' + domain + '" path="."'));
    }
  }
});

for (const lang of ['ko', 'en']) {
  test(`offline ${lang} policy keeps all pages on Windows and Linux`, () => {
    const source = read('docs/PRIVACY.md').replace(/\r\n/g, '\n');
    const pages = privacyPages(source, lang);
    assert.deepEqual(privacyPages(source.replace(/\n/g, '\r\n'), lang), pages);
    assert.equal(pages.length, 3);
    assert.ok(pages[0].includes('com.terri.amusement'));
    assert.ok(pages[0].includes(lang === 'ko' ? '삭제' : 'uninstalling'));
    assert.ok(pages[1].includes('AdMob') && pages[1].includes(lang === 'ko' ? '결과 화면' : 'results screens'));
    assert.ok(pages[2].includes('policies.google.com/privacy'));
  });
}
