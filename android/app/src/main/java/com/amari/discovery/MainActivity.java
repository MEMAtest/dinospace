package com.amari.discovery;

import android.os.Bundle;
import android.view.WindowManager;
import com.getcapacitor.BridgeActivity;

/** Opens the live games full screen. New games arrive by themselves; this app rarely changes. */
public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(KeepCopyPlugin.class);
        super.onCreate(savedInstanceState);
        // A story or a long build must not go dark half way.
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
    }
}
