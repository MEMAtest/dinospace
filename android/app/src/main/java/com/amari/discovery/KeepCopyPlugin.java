package com.amari.discovery;

import android.content.ContentResolver;
import android.content.ContentValues;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.os.Environment;
import android.provider.MediaStore;
import androidx.core.content.FileProvider;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.File;
import java.io.FileOutputStream;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;

/** "Save a copy" for grown-ups: an app cannot download a file the way a browser does. */
@CapacitorPlugin(name = "KeepCopy")
public class KeepCopyPlugin extends Plugin {
    @PluginMethod
    public void save(PluginCall call) {
        String name = call.getString("name", "dinospace.txt").replaceAll("[^A-Za-z0-9._-]", "");
        byte[] data = call.getString("text", "").getBytes(StandardCharsets.UTF_8);
        try {
            JSObject result = new JSObject();
            result.put("how", Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q ? toDownloads(name, data) : share(name, data));
            call.resolve(result);
        } catch (Exception error) {
            call.reject("The copy could not be saved.", error);
        }
    }

    private String toDownloads(String name, byte[] data) throws Exception {
        ContentResolver files = getContext().getContentResolver();
        ContentValues about = new ContentValues();
        about.put(MediaStore.MediaColumns.DISPLAY_NAME, name);
        about.put(MediaStore.MediaColumns.MIME_TYPE, "text/plain");
        about.put(MediaStore.MediaColumns.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS);
        Uri place = files.insert(MediaStore.Files.getContentUri("external"), about);
        if (place == null) throw new IllegalStateException("No Downloads folder");
        try (OutputStream out = files.openOutputStream(place)) {
            out.write(data);
        }
        return "downloaded";
    }

    private String share(String name, byte[] data) throws Exception {
        File file = new File(getContext().getCacheDir(), name);
        try (OutputStream out = new FileOutputStream(file)) {
            out.write(data);
        }
        Uri link = FileProvider.getUriForFile(getContext(), getContext().getPackageName() + ".fileprovider", file);
        Intent send = new Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_STREAM, link);
        send.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
        getActivity().startActivity(Intent.createChooser(send, name));
        return "shared";
    }
}
