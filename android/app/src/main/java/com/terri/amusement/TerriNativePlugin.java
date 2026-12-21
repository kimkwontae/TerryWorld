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

    private final Object speechLock = new Object();
    private TextToSpeech tts;
    private volatile boolean ttsReady;
    private volatile boolean ttsFailed;
    private boolean ttsCreating;
    private String pendingSpeech;
    private PluginCall pendingCall;

    private void ensureTts() {
        if (tts != null || ttsFailed || ttsCreating) {
            return;
        }
        Activity activity = getActivity();
        if (activity == null) {
            ttsFailed = true;
            rejectPendingSpeech();
            return;
        }
        ttsCreating = true;
        activity.runOnUiThread(() -> {
            ttsCreating = false;
            createTts();
        });
    }

    private void createTts() {
        if (tts != null || ttsFailed) {
            return;
        }
        Context context = getContext();
        if (context == null) {
            ttsFailed = true;
            rejectPendingSpeech();
            return;
        }
        try {
            tts = new TextToSpeech(context, status -> {
                if (status != TextToSpeech.SUCCESS || tts == null) {
                    ttsFailed = true;
                    rejectPendingSpeech();
                    return;
                }
                int language = tts.setLanguage(Locale.KOREAN);
                ttsReady = language != TextToSpeech.LANG_MISSING_DATA
                    && language != TextToSpeech.LANG_NOT_SUPPORTED;
                if (!ttsReady) {
                    ttsFailed = true;
                    rejectPendingSpeech();
                    return;
                }
                tts.setSpeechRate(0.9f);
                tts.setPitch(1.15f);
                speakPendingSpeech();
            });
        } catch (Exception error) {
            ttsFailed = true;
            tts = null;
            rejectPendingSpeech();
        }
    }

    private void rejectPendingSpeech() {
        PluginCall call;
        synchronized (speechLock) {
            call = pendingCall;
            pendingCall = null;
            pendingSpeech = null;
        }
        if (call != null) {
            call.reject("Korean text-to-speech is not available");
        }
    }

    private void speakPendingSpeech() {
        String speech;
        PluginCall call;
        synchronized (speechLock) {
            speech = pendingSpeech;
            call = pendingCall;
            pendingSpeech = null;
            pendingCall = null;
        }
        if (speech != null) {
            speakNow(speech);
        }
        if (call != null) {
            call.resolve();
        }
    }

    @PluginMethod
    public void speak(PluginCall call) {
        String text = call.getString("text", "");
        if (text == null || text.isEmpty()) {
            call.resolve();
            return;
        }
        if (ttsReady) {
            speakNow(text);
            call.resolve();
            return;
        }
        if (ttsFailed) {
            call.reject("Korean text-to-speech is not available");
            return;
        }
        PluginCall previousCall;
        synchronized (speechLock) {
            previousCall = pendingCall;
            pendingSpeech = text;
            pendingCall = call;
        }
        if (previousCall != null) {
            previousCall.resolve();
        }
        // TextToSpeech must be created on the UI thread and is initialized on
        // the first real utterance so startup stays light on old tablets.
        ensureTts();
    }

    private void speakNow(String text) {
        if (tts == null) {
            return;
        }
        tts.speak(text, TextToSpeech.QUEUE_FLUSH, null, "terri-count");
    }

    @Override
    protected void handleOnDestroy() {
        rejectPendingSpeech();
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

    @PluginMethod
    public void exitApp(PluginCall call) {
        Activity activity = getActivity();
        if (activity == null) {
            call.reject("Activity is not available");
            return;
        }
        call.resolve();
        activity.runOnUiThread(() -> {
            try {
                if (isPinned(activity)) {
                    activity.stopLockTask();
                }
            } catch (Exception ignored) {
                // Leaving the app should still work if unpinning fails.
            }
            activity.finishAndRemoveTask();
        });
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
