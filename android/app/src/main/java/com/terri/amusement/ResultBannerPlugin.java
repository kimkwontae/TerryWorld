package com.terri.amusement;

import android.app.Activity;
import android.content.res.Configuration;
import android.graphics.Color;
import android.net.ConnectivityManager;
import android.net.NetworkCapabilities;
import android.os.SystemClock;
import android.view.Gravity;
import android.view.View;
import android.view.ViewGroup;
import android.widget.FrameLayout;
import android.widget.LinearLayout;
import android.widget.TextView;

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

@CapacitorPlugin(name = "ResultBanner")
public class ResultBannerPlugin extends Plugin {
    // Keep the interval across activity recreation. No activity references.
    private static final BannerWindow window = new BannerWindow();
    private LinearLayout strip;
    private AdView banner;
    private boolean initialized;
    private boolean resumed;
    private int generation;

    @PluginMethod public void hide(PluginCall call) {
        getActivity().runOnUiThread(() -> { clear(); call.resolve(); });
    }

    @PluginMethod public void show(PluginCall call) {
        boolean english = "en".equals(call.getString("language", ""));
        getActivity().runOnUiThread(() -> {
            clear();
            int ticket = generation;
            long now = SystemClock.elapsedRealtime();
            if (resumed && getActivity() instanceof MainActivity a
                    && window.begin(now, a.idleSequence()) && safe(ticket)) {
                getBridge().getWebView().postDelayed(() -> {
                    if (ticket == generation && (strip == null || !strip.isShown())) clear();
                }, BannerWindow.LOAD_LIMIT_MS);
                prepare(ticket, english);
            }
            call.resolve();
        });
    }

    private int dp(int n) {
        return Math.round(n * getContext().getResources().getDisplayMetrics().density);
    }

    private boolean safe(int ticket) {
        if (ticket != generation || !resumed) return false;
        long now = SystemClock.elapsedRealtime();
        if (!(getActivity() instanceof MainActivity a) || a.isDestroyed() || a.isFinishing()
            || !a.hasWindowFocus() || !window.canDisplay(now, a.idleSequence())) return false;
        try {
            ConnectivityManager cm = a.getSystemService(ConnectivityManager.class);
            NetworkCapabilities network = cm.getNetworkCapabilities(cm.getActiveNetwork());
            if (network == null || !network.hasCapability(NetworkCapabilities.NET_CAPABILITY_VALIDATED)) return false;
        } catch (RuntimeException ignored) { return false; }
        View web = getBridge().getWebView();
        // The compact result leaves at least 27% below the last control. The strip
        // needs 74dp plus a separate 22dp non-interactive gap above it.
        return web.getWidth() >= dp(360) && web.getHeight() * .27f >= dp(96);
    }

    private void prepare(int ticket, boolean english) {
        try {
            if (initialized) { attach(ticket, english); return; }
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
                    if (safe(ticket)) attach(ticket, english);
                }));
        } catch (RuntimeException ignored) { clear(); }
    }

    private void attach(int ticket, boolean english) {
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
            view.setAdUnitId(BuildConfig.RESULT_AD);
            strip.addView(view, ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT);
            content.addView(strip, new FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT,
                dp(74), Gravity.BOTTOM | Gravity.CENTER_HORIZONTAL));
            view.setAdListener(new AdListener() {
                @Override public void onAdLoaded() {
                    if (view != banner) return;
                    if (!safe(ticket)) { clear(); return; }
                    strip.setVisibility(View.VISIBLE);
                    window.displayed(SystemClock.elapsedRealtime());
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
    }
    @Override protected void handleOnPause() { resumed = false; clear(); }
    @Override protected void handleOnConfigurationChanged(Configuration config) { clear(); }
    @Override protected void handleOnDestroy() {
        resumed = false;
        clear();
    }
}
