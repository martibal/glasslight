package app.glasslight.shell;

import android.os.Bundle;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(GlasslightBillingPlugin.class);
        registerPlugin(GlasslightHapticsPlugin.class);
        super.onCreate(savedInstanceState);
    }
}
