package app.glasslight.shell;

import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.os.BatteryManager;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/**
 * The phone's own battery readings, for the hidden measurement view (src/diag/power.ts): level in
 * per cent, battery temperature in degrees Celsius, whether it charges, and the current drawn in
 * milliamperes where the phone reports it. Read only when asked; nothing is sent anywhere.
 */
@CapacitorPlugin(name = "GlasslightDevice")
public class GlasslightDevicePlugin extends Plugin {

    @PluginMethod
    public void battery(PluginCall call) {
        Context c = getContext();
        Intent i = c.registerReceiver(null, new IntentFilter(Intent.ACTION_BATTERY_CHANGED));
        JSObject o = new JSObject();
        if (i == null) {
            o.put("ok", false);
            call.resolve(o);
            return;
        }
        int level = i.getIntExtra(BatteryManager.EXTRA_LEVEL, -1);
        int scale = i.getIntExtra(BatteryManager.EXTRA_SCALE, -1);
        int temp = i.getIntExtra(BatteryManager.EXTRA_TEMPERATURE, Integer.MIN_VALUE);
        int plugged = i.getIntExtra(BatteryManager.EXTRA_PLUGGED, 0);
        o.put("ok", level >= 0 && scale > 0);
        o.put("level", level >= 0 && scale > 0 ? level * 100.0 / scale : null);
        o.put("temp", temp != Integer.MIN_VALUE ? temp / 10.0 : null);
        o.put("charging", plugged != 0);
        BatteryManager bm = (BatteryManager) c.getSystemService(Context.BATTERY_SERVICE);
        if (bm != null) {
            int ua = bm.getIntProperty(BatteryManager.BATTERY_PROPERTY_CURRENT_NOW);
            if (ua != Integer.MIN_VALUE && ua != 0) o.put("currentMa", ua / 1000.0);
        }
        call.resolve(o);
    }
}
