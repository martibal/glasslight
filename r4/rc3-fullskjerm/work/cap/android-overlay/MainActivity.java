package __APP_PACKAGE__;

import android.graphics.Color;
import android.media.AudioManager;
import android.view.View;
import android.webkit.WebView;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.ViewCompat;
import androidx.core.graphics.Insets;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override protected void load() {
        // BridgeActivity already inflated the local WebView. Install sync persistence before its first loadUrl.
        WebView web=findViewById(com.getcapacitor.android.R.id.webview);
        web.addJavascriptInterface(new NativeSlots(this),"GlasslightNativeSlots");
        registerPlugin(GlasslightFiles.class);
        registerPlugin(GlasslightAudio.class);
        super.load();
        setVolumeControlStream(AudioManager.STREAM_MUSIC);
        getWindow().setStatusBarColor(Color.rgb(14,20,48));
        getWindow().setNavigationBarColor(Color.rgb(14,20,48));
        WindowCompat.getInsetsController(getWindow(),web).setAppearanceLightStatusBars(false);
        WindowCompat.getInsetsController(getWindow(),web).setAppearanceLightNavigationBars(false);
        // API 35/36 edge-to-edge: give the web layout a viewport inside system bars/cutout.
        View root=findViewById(android.R.id.content);
        ViewCompat.setOnApplyWindowInsetsListener(root,(v,insets)->{
            Insets bars=insets.getInsets(WindowInsetsCompat.Type.systemBars()|WindowInsetsCompat.Type.displayCutout());
            Insets keyboard=insets.getInsets(WindowInsetsCompat.Type.ime());
            v.setPadding(bars.left,bars.top,bars.right,Math.max(bars.bottom,keyboard.bottom));
            return WindowInsetsCompat.CONSUMED;
        });
        ViewCompat.requestApplyInsets(root);
    }
}
