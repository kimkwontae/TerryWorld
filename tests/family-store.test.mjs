import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { bannerDue } from '../src/systems/bannerPolicy.ts';

const read = name => readFileSync(new URL('../' + name, import.meta.url), 'utf8');
const android = name => read('android/app/src/main/java/com/terri/amusement/' + name + '.java');

test('the first two results and all non-third results stay ad-free', () => {
  assert.deepEqual(Array.from({ length: 25 }, (_, i) => i).filter(bannerDue), [3, 6, 9, 12, 15, 18, 21, 24]);
});

test('debug never inherits production placement IDs or Play checkout', () => {
  const gradle = read('android/app/build.gradle');
  const debug = gradle.split('debug {')[1].split('release {')[0];
  assert.match(debug, /admobAppId: testApp/);
  assert.equal(debug.match(/testBanner/g).length, 2);
  assert.match(debug, /'PLAY_PURCHASES', 'false'/);
  assert.match(gradle, /resultId == parentId/);
  assert.match(gradle, /TERRI_ADS_MODE'\) \?: 'test'/);
});

test('child and general-audience settings precede SDK initialization and have no mediation or fullscreen path', () => {
  const ads = android('FamilyStorePlugin');
  for (const option of ['AgeRestrictedTreatment.CHILD', 'MAX_AD_CONTENT_RATING_G', 'PublisherPrivacyPersonalizationState.DISABLED']) {
    assert.ok(ads.indexOf(option) > 0 && ads.indexOf(option) < ads.indexOf('MobileAds.initialize'));
  }
  assert.match(ads, /ticket != generation/);
  assert.match(ads, /if \(view != banner\) return/);
  assert.match(ads, /AdSize.BANNER/);
  assert.doesNotMatch(ads, /InterstitialAd|RewardedAd|AppOpenAd/);
});

test('Play ad removal is non-consumable, pending is not owned and checkout uses the displayed Play price', () => {
  const billing = android('RemoveAds');
  assert.match(billing, /"remove_ads"/);
  assert.match(billing, /getFormattedPrice\(\).equals\(call.getString\("price"\)\)/);
  assert.match(billing, /queryPurchasesAsync/);
  assert.match(billing, /!= Purchase.PurchaseState.PURCHASED/);
  assert.match(billing, /acknowledgePurchase/);
  assert.doesNotMatch(billing, /consumeAsync/);
});
