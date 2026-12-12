package __APP_PACKAGE__;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.media.AudioManager;
import android.os.Build;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

@CapacitorPlugin(name="GlasslightAudio")
public class GlasslightAudio extends Plugin {
    private boolean registered=false;
    private JSObject state(){AudioManager am=(AudioManager)getContext().getSystemService(Context.AUDIO_SERVICE);JSObject r=new JSObject();r.put("allowed",am!=null&&am.getRingerMode()==AudioManager.RINGER_MODE_NORMAL);return r;}
    private final BroadcastReceiver receiver=new BroadcastReceiver(){@Override public void onReceive(Context c,Intent i){notifyListeners("ringer",state());}};
    @PluginMethod public void getState(PluginCall call){call.resolve(state());}
    @Override protected void handleOnResume(){if(!registered){IntentFilter f=new IntentFilter(AudioManager.RINGER_MODE_CHANGED_ACTION);if(Build.VERSION.SDK_INT>=33)getContext().registerReceiver(receiver,f,Context.RECEIVER_NOT_EXPORTED);else getContext().registerReceiver(receiver,f);registered=true;}notifyListeners("ringer",state());}
    @Override protected void handleOnPause(){if(registered){getContext().unregisterReceiver(receiver);registered=false;}}
    @Override protected void handleOnDestroy(){if(registered){getContext().unregisterReceiver(receiver);registered=false;}}
}
