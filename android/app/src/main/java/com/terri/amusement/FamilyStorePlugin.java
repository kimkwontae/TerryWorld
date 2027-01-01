package com.terri.amusement;

import android.app.Activity;
import android.content.res.Configuration;
import android.graphics.Color;
import android.view.Gravity;
import android.view.View;
import android.view.ViewGroup;
import android.widget.FrameLayout;
import android.widget.LinearLayout;
import android.widget.TextView;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.google.android.gms.ads.AdListener;
import com.google.android.gms.ads.AdRequest;
import com.google.android.gms.ads.AdSize;
import com.google.android.gms.ads.AdView;
import com.google.android.gms.ads.AgeRestrictedTreatment;
import com.google.android.gms.ads.LoadAdError;
import com.google.android.gms.ads.MobileAds;
import com.google.android.gms.ads.RequestConfiguration;

@CapacitorPlugin(name = "FamilyStore")
public class FamilyStorePlugin extends Plugin {
    private RemoveAds purchases;
    private LinearLayout strip;
    private AdView banner;
    private boolean initialized;
    private boolean resumed;
    private int generation;

    @Override public void load() {
        if (BuildConfig.PLAY_PURCHASES) purchases = new RemoveAds(getActivity(), this::clear);
    }

    @PluginMethod public void status(PluginCall call) {
        getActivity().runOnUiThread(() -> {
            if (purchases != null) purchases.status(call);
            else call.resolve(new JSObject().put("state", "demo"));
        });
    }

    @PluginMethod public void buy(PluginCall call) {
        getActivity().runOnUiThread(() -> {
            clear();
            if (purchases != null) purchases.buy(call);
            else call.resolve(new JSObject().put("state", "demo"));
        });
    }

    @PluginMethod public void hide(PluginCall call) {
        getActivity().runOnUiThread(() -> { clear(); call.resolve(); });
    }

    @PluginMethod public void show(PluginCall call) {
        String placement = call.getString("placement", "");
        boolean english = "en".equals(call.getString("language", ""));
        getActivity().runOnUiThread(() -> {
            clear();
            int ticket = generation;
            if (resumed && ("result".equals(placement) || "parent".equals(placement))) {
                String id = "parent".equals(placement) ? BuildConfig.PARENT_AD : BuildConfig.RESULT_AD;
                Runnable display = () -> prepare(ticket, id, english);
                // No ads on an unknown, offline, pending or purchased entitlement.
                if (purchases == null) display.run();
                else purchases.ifFree(display);
            }
            call.resolve();
        });
    }

    private int dp(int n) {
        return Math.round(n * getContext().getResources().getDisplayMetrics().density);
    }

    private boolean safe(int ticket) {
        if (ticket != generation || !resumed) return false;
        Activity a = getActivity();
        if (a == null || a.isDestroyed() || a.isFinishing() || !a.hasWindowFocus()) return false;
        View web = getBridge().getWebView();
        // Both layouts leave at least 27% below the last control. The strip
        // needs 74dp plus a separate 22dp non-interactive gap above it.
        return web.getWidth() >= dp(360) && web.getHeight() * .27f >= dp(96);
    }

    private void prepare(int ticket, String id, boolean english) {
        if (!safe(ticket)) return;
        try {
            if (initialized) { attach(ticket, id, english); return; }
            MobileAds.setRequestConfiguration(new RequestConfiguration.Builder()
                .setAgeRestrictedTreatment(AgeRestrictedTreatment.CHILD)
                .setMaxAdContentRating(RequestConfiguration.MAX_AD_CONTENT_RATING_G)
                .setPublisherPrivacyPersonalizationState(
                    RequestConfiguration.PublisherPrivacyPersonalizationState.DISABLED)
                .build());
            MobileAds.putPublisherFirstPartyIdEnabled(false);
            Activity activity = getActivity();
            MobileAds.initialize(activity.getApplicationContext(), ignored ->
                activity.runOnUiThread(() -> {
                    initialized = true;
                    if (safe(ticket)) attach(ticket, id, english);
                }));
        } catch (RuntimeException ignored) { clear(); }
    }

    private void attach(int ticket, String id, boolean english) {
        try {
            Activity a = getActivity();
            FrameLayout content = a.findViewById(android.R.id.content);
            strip = new LinearLayout(a);
            strip.setOrientation(LinearLayout.VERTICAL);
            strip.setGravity(Gravity.CENTER_HORIZONTAL);
            strip.setBackgroundColor(Color.WHITE);
            strip.setVisibility(View.INVISIBLE);
            TextView label = new TextView(a);
            label.setText(BuildConfig.LIVE_ADS ? (english ? "Ad" : "광고") : (english ? "Test ad" : "테스트 광고"));
            label.setGravity(Gravity.CENTER);
            label.setTextColor(Color.DKGRAY);
            label.setTextSize(android.util.TypedValue.COMPLEX_UNIT_DIP, 12);
            strip.addView(label, ViewGroup.LayoutParams.MATCH_PARENT, dp(18));
            AdView view = new AdView(a);
            banner = view;
            view.setAdSize(AdSize.BANNER);
            view.setAdUnitId(id);
            strip.addView(view, ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT);
            content.addView(strip, new FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT,
                dp(74), Gravity.BOTTOM | Gravity.CENTER_HORIZONTAL));
            view.setAdListener(new AdListener() {
                @Override public void onAdLoaded() {
                    if (view != banner) return;
                    if (safe(ticket)) strip.setVisibility(View.VISIBLE);
                    else clear();
                }
                @Override public void onAdFailedToLoad(LoadAdError error) {
                    if (view == banner) clear();
                }
            });
            view.loadAd(new AdRequest.Builder().build());
        } catch (RuntimeException ignored) { clear(); }
    }

    private void clear() {
        generation++;
        AdView old = banner;
        banner = null;
        if (strip != null && strip.getParent() instanceof ViewGroup parent) parent.removeView(strip);
        strip = null;
        if (old != null) old.destroy();
    }

    @Override protected void handleOnResume() {
        resumed = true;
        if (purchases != null) purchases.refresh();
    }
    @Override protected void handleOnPause() { resumed = false; clear(); }
    @Override protected void handleOnConfigurationChanged(Configuration config) { clear(); }
    @Override protected void handleOnDestroy() {
        resumed = false;
        clear();
        if (purchases != null) purchases.close();
    }
}
