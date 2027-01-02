import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { ResultCounter } from '../src/systems/bannerPolicy.ts';

const read = name => readFileSync(new URL('../' + name, import.meta.url), 'utf8');
const android = name => read('android/app/src/main/java/com/terri/amusement/' + name + '.java');

test('the first two results and all non-third results stay ad-free', () => {
  const counter = new ResultCounter();
  const shown = [];
  for (let n = 1; n <= 24; n++) {
    const result = {};
    if (counter.due(result)) shown.push(n);
    assert.equal(counter.due(result), false, 'recreating the same screen must not count');
  }
  assert.deepEqual(shown, [3, 6, 9, 12, 15, 18, 21, 24]);
});

test('debug uses one sample banner and no variant includes checkout', () => {
  const gradle = read('android/app/build.gradle');
  const debug = gradle.split('debug {')[1].split('release {')[0];
  assert.match(debug, /admobAppId: testApp/);
  assert.equal(debug.match(/testBanner/g).length, 1);
  assert.doesNotMatch(gradle, /implementation.*billingclient|PARENT_AD|PLAY_PURCHASES|ADMOB_PARENT_ID/);
  assert.match(gradle, /resultId\.startsWith/);
  assert.match(gradle, /TERRI_ADS_MODE'\) \?: 'test'/);
});

test('child and general-audience settings precede SDK initialization and have no mediation or fullscreen path', () => {
  const ads = android('ResultBannerPlugin');
  for (const option of ['AgeRestrictedTreatment.CHILD', 'MAX_AD_CONTENT_RATING_G', 'PublisherPrivacyPersonalizationState.DISABLED']) {
    assert.ok(ads.indexOf(option) > 0 && ads.indexOf(option) < ads.indexOf('MobileAds.initialize'));
  }
  assert.match(ads, /ticket != generation/);
  assert.match(ads, /if \(view != banner\) return/);
  assert.match(ads, /AdSize.BANNER/);
  assert.doesNotMatch(ads, /InterstitialAd|RewardedAd|AppOpenAd/);
});

test('only results request ads and the parent area offers privacy information', () => {
  const parents = read('src/scenes/ParentsScene.ts');
  assert.doesNotMatch(parents, /purchase|storeStatus|Banner|FamilyStore/);
  assert.match(parents, /privacy: true/);
  assert.match(read('src/scenes/ResultScene.ts'), /requestResultBanner\(this, this.result\)/);
  assert.doesNotMatch(read('docs/PRIVACY.md'), /구매 토큰|구매 내역|purchase token|restore purchases/i);
  assert.doesNotMatch(read('src/i18n/en.json'), /광고 제거|구매 복원|Payment pending/);
});

test('banner requests end on interruption and require an idle, connected activity', () => {
  const bridge = read('src/systems/ResultBanner.ts');
  for (const event of ['terri-native-back', 'terri-exit-open', 'visibilitychange', 'offline', 'pause', 'shutdown']) {
    assert.ok(bridge.includes("'" + event + "', end"));
  }
  const ads = android('ResultBannerPlugin');
  assert.match(ads, /NET_CAPABILITY_VALIDATED/);
  assert.match(ads, /window\.canDisplay\(now, a\.idleSequence\(\)\)/);
  assert.match(ads, /view\.setAdUnitId\(BuildConfig.RESULT_AD\)/);
  assert.doesNotMatch(ads, /PARENT_AD|purchases|billingclient/);
});
