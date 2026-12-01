package com.terri.amusement;

import android.speech.tts.TextToSpeech;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import java.util.Locale;
import java.util.UUID;

/**
 * Uses the device's installed Korean TTS voice. No voice files are bundled,
 * so there are no recorded-voice licensing or distribution issues.
 */
@CapacitorPlugin(name = "TerriTts")
public class TerriTtsPlugin extends Plugin {

    private TextToSpeech tts;
    private boolean ready = false;
    private boolean koreanAvailable = false;

    @Override
    public void load() {
        tts = new TextToSpeech(getContext(), status -> {
            if (status != TextToSpeech.SUCCESS || tts == null) {
                return;
            }

            int languageResult = tts.setLanguage(Locale.KOREAN);
            koreanAvailable =
                languageResult != TextToSpeech.LANG_MISSING_DATA
                    && languageResult != TextToSpeech.LANG_NOT_SUPPORTED;
            tts.setSpeechRate(0.95f);
            tts.setPitch(1.12f);
            ready = true;
        });
    }

    @PluginMethod
    public void isAvailable(PluginCall call) {
        JSObject result = new JSObject();
        result.put("available", ready && koreanAvailable);
        call.resolve(result);
    }

    @PluginMethod
    public void speak(PluginCall call) {
        String text = call.getString("text");
        if (text == null || text.trim().isEmpty()) {
            call.resolve();
            return;
        }

        if (tts == null || !ready) {
            resolveSpoken(call, false);
            return;
        }

        if (!koreanAvailable) {
            int languageResult = tts.setLanguage(Locale.KOREAN);
            koreanAvailable =
                languageResult != TextToSpeech.LANG_MISSING_DATA
                    && languageResult != TextToSpeech.LANG_NOT_SUPPORTED;
        }

        if (!koreanAvailable) {
            resolveSpoken(call, false);
            return;
        }

        String utteranceId = "terri-" + UUID.randomUUID();
        int result = tts.speak(text, TextToSpeech.QUEUE_FLUSH, null, utteranceId);
        resolveSpoken(call, result == TextToSpeech.SUCCESS);
    }

    @PluginMethod
    public void stop(PluginCall call) {
        if (tts != null) {
            tts.stop();
        }
        call.resolve();
    }

    private void resolveSpoken(PluginCall call, boolean spoken) {
        JSObject result = new JSObject();
        result.put("spoken", spoken);
        call.resolve(result);
    }
}
