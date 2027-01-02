package com.terri.amusement;

import android.content.res.Configuration;
import android.os.Build;
import android.os.Bundle;
import android.view.MotionEvent;
import android.view.WindowManager;

import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;

import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    private boolean touching;
    private long touchSequence;

    @Override public boolean dispatchTouchEvent(MotionEvent event) {
        switch (event.getActionMasked()) {
            case MotionEvent.ACTION_DOWN:
                touching = true;
                touchSequence++;
                break;
            case MotionEvent.ACTION_UP:
            case MotionEvent.ACTION_CANCEL:
                touching = false;
                break;
        }
        return super.dispatchTouchEvent(event);
    }

    long idleSequence() { return touching ? -1 : touchSequence; }

    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(TerriNativePlugin.class);
        registerPlugin(ResultBannerPlugin.class);

        // Lay the WebView out edge-to-edge before Capacitor creates it, so the
        // game measures the final screen size on its first frame.
        WindowCompat.setDecorFitsSystemWindows(getWindow(), false);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
            WindowManager.LayoutParams attributes = getWindow().getAttributes();
            attributes.layoutInDisplayCutoutMode =
                WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES;
            getWindow().setAttributes(attributes);
        }

        super.onCreate(savedInstanceState);
        enterImmersiveMode();

        // Forward the back gesture to the web exit guard. Two quick presses
        // open the "게임을 종료할까요?" confirmation dialog.
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            getOnBackInvokedDispatcher().registerOnBackInvokedCallback(
                android.window.OnBackInvokedDispatcher.PRIORITY_DEFAULT,
                this::dispatchBackToWeb
            );
        }
    }

    @Override
    public void onResume() {
        super.onResume();
        enterImmersiveMode();
        if (getBridge() != null && getBridge().getWebView() != null) {
            getBridge().getWebView().requestFocus();
            // The WebView does not always emit a visibility/focus event after
            // power-button or app-switch resumes. Nudge the web input reset.
            getBridge().getWebView().evaluateJavascript(
                "window.dispatchEvent(new Event('terri-native-resume'))", null);
        }
    }

    @Override
    public void onConfigurationChanged(Configuration newConfig) {
        super.onConfigurationChanged(newConfig);
        enterImmersiveMode();
        if (getBridge() != null && getBridge().getWebView() != null) {
            // Fold/unfold and multi-window changes do not always produce a
            // prompt WebView resize event. Nudge the web viewport handler.
            getBridge().getWebView().evaluateJavascript(
                "window.dispatchEvent(new Event('terri-native-resize'))", null);
        }
    }

    @Override
    public void onWindowFocusChanged(boolean hasFocus) {
        super.onWindowFocusChanged(hasFocus);
        if (hasFocus) {
            enterImmersiveMode();
            if (getBridge() != null && getBridge().getWebView() != null) {
                getBridge().getWebView().requestFocus();
            }
        }
    }

    @Override
    @SuppressWarnings("deprecation")
    public void onBackPressed() {
        dispatchBackToWeb();
    }

    private void dispatchBackToWeb() {
        if (getBridge() == null || getBridge().getWebView() == null) {
            return;
        }
        getBridge().getWebView().evaluateJavascript(
            "window.dispatchEvent(new Event('terri-native-back'))", null);
    }

    private void enterImmersiveMode() {
        if (getSupportActionBar() != null) getSupportActionBar().hide();
        if (getActionBar() != null) getActionBar().hide();
        WindowCompat.setDecorFitsSystemWindows(getWindow(), false);
        WindowInsetsControllerCompat controller =
            WindowCompat.getInsetsController(getWindow(), getWindow().getDecorView());
        controller.hide(WindowInsetsCompat.Type.systemBars());
        controller.setSystemBarsBehavior(
            WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
    }
}
