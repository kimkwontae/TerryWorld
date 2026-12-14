package com.terri.amusement;

import android.app.Activity;
import android.app.ActivityManager;
import android.content.Context;
import android.os.Build;
import android.speech.tts.TextToSpeech;

import java.util.Locale;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/**
 * Small native bridge for the parent-controlled "screen pin" mode.
 * Screen pinning is the only Android-supported way for a normal app to stop
 * the home/overview gesture from leaving the game.
 */
@CapacitorPlugin(name = "TerriNative")
public class TerriNativePlugin extends Plugin {

    private TextToSpeech tts;
    private boolean ttsReady;
    private boolean ttsFailed;
    private String pendingSpeech;

    @Override
    public void load() {
        super.load();
        ensureTts();
    }

    private void ensureTts() {
        if (tts != null || ttsFailed) {
            return;
        }
        Context context = getContext();
        if (context == null) {
            ttsFailed = true;
            return;
        }
        try {
            tts = new TextToSpeech(context, status -> {
                if (status != TextToSpeech.SUCCESS || tts == null) {
                    ttsFailed = true;
                    return;
                }
                int language = tts.setLanguage(Locale.KOREAN);
                ttsReady = language != TextToSpeech.LANG_MISSING_DATA
                    && language != TextToSpeech.LANG_NOT_SUPPORTED;
                if (!ttsReady) {
                    ttsFailed = true;
                    return;
                }
                tts.setSpeechRate(0.9f);
                tts.setPitch(1.15f);
                if (pendingSpeech != null) {
                    speakNow(pendingSpeech);
                    pendingSpeech = null;
                }
            });
        } catch (Exception error) {
            ttsFailed = true;
            tts = null;
        }
    }

    @PluginMethod
    public void speak(PluginCall call) {
        String text = call.getString("text", "");
        if (text == null || text.isEmpty()) {
            call.resolve();
            return;
        }
        ensureTts();
        if (ttsFailed) {
            call.reject("Korean text-to-speech is not available");
            return;
        }
        if (!ttsReady) {
            pendingSpeech = text;
            call.resolve();
            return;
        }
        speakNow(text);
        call.resolve();
    }

    private void speakNow(String text) {
        if (tts == null) {
            return;
        }
        tts.speak(text, TextToSpeech.QUEUE_FLUSH, null, "terri-count");
    }

    @Override
    protected void handleOnDestroy() {
        if (tts != null) {
            tts.stop();
            tts.shutdown();
            tts = null;
        }
        super.handleOnDestroy();
    }

    @PluginMethod
    public void startPin(PluginCall call) {
        Activity activity = getActivity();
        if (activity == null) {
            call.reject("Activity is not available");
            return;
        }

        activity.runOnUiThread(() -> {
            try {
                activity.startLockTask();
                resolvePinned(call);
            } catch (Exception error) {
                call.reject("Screen pinning is not available", error);
            }
        });
    }

    @PluginMethod
    public void stopPin(PluginCall call) {
        Activity activity = getActivity();
        if (activity == null) {
            call.reject("Activity is not available");
            return;
        }

        activity.runOnUiThread(() -> {
            try {
                if (isPinned(activity)) {
                    activity.stopLockTask();
                }
                resolvePinned(call);
            } catch (Exception error) {
                call.reject("Could not release screen pinning", error);
            }
        });
    }

    @PluginMethod
    public void isPinned(PluginCall call) {
        Activity activity = getActivity();
        if (activity == null) {
            call.reject("Activity is not available");
            return;
        }
        resolvePinned(call);
    }

    private void resolvePinned(PluginCall call) {
        JSObject result = new JSObject();
        result.put("pinned", isPinned(getActivity()));
        call.resolve(result);
    }

    private boolean isPinned(Activity activity) {
        if (activity == null || Build.VERSION.SDK_INT < Build.VERSION_CODES.LOLLIPOP) {
            return false;
        }
        ActivityManager manager =
            (ActivityManager) activity.getSystemService(Context.ACTIVITY_SERVICE);
        return manager != null
            && manager.getLockTaskModeState() != ActivityManager.LOCK_TASK_MODE_NONE;
    }
}
