package app.glasslight.shell;

import android.content.Context;
import android.os.Build;
import android.os.VibrationAttributes;
import android.os.VibrationEffect;
import android.os.Vibrator;
import android.os.VibratorManager;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/**
 * The phone's own haptic effects, sharper than the browser's vibrate(ms). Predefined effects
 * (tick, click, heavy, double) are tuned by the manufacturer for each phone; "shot" is a one-shot
 * with a set length and strength (1 to 255) where the motor supports amplitude control. "wave" is
 * one of Glasslight's tactile profiles (src/game/tactile.ts): pulses and pauses with a strength per
 * step; on a motor without amplitude control the same rhythm plays at the motor's own strength.
 * A new effect always stops the one still playing, so fast taps never overlap.
 */
@CapacitorPlugin(name = "GlasslightHaptics")
public class GlasslightHapticsPlugin extends Plugin {

    private Vibrator vibrator() {
        Context c = getContext();
        if (Build.VERSION.SDK_INT >= 31) {
            VibratorManager m = (VibratorManager) c.getSystemService(Context.VIBRATOR_MANAGER_SERVICE);
            return m != null ? m.getDefaultVibrator() : null;
        }
        return (Vibrator) c.getSystemService(Context.VIBRATOR_SERVICE);
    }

    @PluginMethod
    public void play(PluginCall call) {
        Vibrator v = vibrator();
        if (v == null || !v.hasVibrator()) {
            call.resolve(info(false, false));
            return;
        }
        String kind = call.getString("kind", "click");
        int ms = call.getInt("ms", 20);
        int amp = call.getInt("amp", 255);
        VibrationEffect e;
        if ("wave".equals(kind)) {
            e = wave(call, v.hasAmplitudeControl());
            if (e == null) {
                call.resolve(info(false, v.hasAmplitudeControl()));
                return;
            }
        } else if (Build.VERSION.SDK_INT >= 29 && !"shot".equals(kind)) {
            int id;
            switch (kind) {
                case "tick": id = VibrationEffect.EFFECT_TICK; break;
                case "heavy": id = VibrationEffect.EFFECT_HEAVY_CLICK; break;
                case "double": id = VibrationEffect.EFFECT_DOUBLE_CLICK; break;
                default: id = VibrationEffect.EFFECT_CLICK;
            }
            e = VibrationEffect.createPredefined(id);
        } else {
            int a = v.hasAmplitudeControl() ? Math.max(1, Math.min(255, amp)) : VibrationEffect.DEFAULT_AMPLITUDE;
            e = VibrationEffect.createOneShot(Math.max(1, ms), a);
        }
        // usage: "touch" (haptic feedback, follows the phone's touch-vibration setting), "media"
        // (follows media vibration), or none. The drafts compare them on the owner's phone.
        v.cancel();
        String usage = call.getString("usage", "touch");
        if (Build.VERSION.SDK_INT >= 33 && !"none".equals(usage)) {
            int u = "media".equals(usage) ? VibrationAttributes.USAGE_MEDIA : VibrationAttributes.USAGE_TOUCH;
            v.vibrate(e, new VibrationAttributes.Builder().setUsage(u).build());
        } else {
            v.vibrate(e);
        }
        call.resolve(info(true, v.hasAmplitudeControl()));
    }

    private static VibrationEffect wave(PluginCall call, boolean amplitude) {
        try {
            JSArray t = call.getArray("timings"), a = call.getArray("amps");
            if (t == null || a == null || t.length() == 0 || t.length() != a.length() || t.length() > 16) return null;
            long[] timings = new long[t.length()];
            int[] amps = new int[t.length()];
            for (int i = 0; i < t.length(); i++) {
                timings[i] = Math.max(1, Math.min(200, t.getLong(i)));
                amps[i] = Math.max(0, Math.min(255, a.getInt(i)));
            }
            if (amplitude) return VibrationEffect.createWaveform(timings, amps, -1);
            // no strength control: the same rhythm, pulses at the motor's own strength (the pattern
            // form starts with a pause, so a zero comes first)
            long[] rhythm = new long[timings.length + 1];
            for (int i = 0; i < timings.length; i++) rhythm[i + 1] = timings[i];
            return VibrationEffect.createWaveform(rhythm, -1);
        } catch (Exception ex) {
            return null;
        }
    }

    private static JSObject info(boolean ok, boolean amplitude) {
        JSObject o = new JSObject();
        o.put("ok", ok);
        o.put("amplitude", amplitude);
        return o;
    }
}
