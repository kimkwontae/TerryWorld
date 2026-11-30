package com.terri.amusement;

import android.app.Activity;
import android.app.ActivityManager;
import android.content.Context;
import android.os.Build;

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
