package com.jarvisai.assistant;

import android.content.Intent;
import android.content.pm.PackageManager;
import android.net.Uri;
import androidx.core.content.ContextCompat;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

@CapacitorPlugin(name = "JarvisAppLauncher")
public class JarvisAppLauncherPlugin extends Plugin {

    @PluginMethod
    public void startWakeService(PluginCall call) {
        Intent serviceIntent = new Intent(getContext(), JarvisWakeForegroundService.class);
        ContextCompat.startForegroundService(getContext(), serviceIntent);
        JSObject ret = new JSObject();
        ret.put("started", true);
        call.resolve(ret);
    }

    @PluginMethod
    public void stopWakeService(PluginCall call) {
        Intent serviceIntent = new Intent(getContext(), JarvisWakeForegroundService.class);
        boolean stopped = getContext().stopService(serviceIntent);
        JSObject ret = new JSObject();
        ret.put("stopped", stopped);
        call.resolve(ret);
    }

    @PluginMethod
    public void isAppInstalled(PluginCall call) {
        String packageName = call.getString("packageName", "");
        if (packageName == null || packageName.isEmpty()) {
            call.reject("packageName is required");
            return;
        }

        PackageManager pm = getContext().getPackageManager();
        boolean installed;
        try {
            pm.getPackageInfo(packageName, 0);
            installed = true;
        } catch (PackageManager.NameNotFoundException e) {
            installed = false;
        }

        JSObject ret = new JSObject();
        ret.put("installed", installed);
        call.resolve(ret);
    }

    @PluginMethod
    public void openApp(PluginCall call) {
        String packageName = call.getString("packageName", "");
        String intentUri = call.getString("intentUri", "");
        PackageManager pm = getContext().getPackageManager();

        // Handle tel: and sms: system intents directly
        if (intentUri != null && (intentUri.startsWith("tel:") || intentUri.startsWith("sms:"))) {
            Intent directIntent = new Intent(Intent.ACTION_VIEW, Uri.parse(intentUri));
            directIntent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            try {
                getContext().startActivity(directIntent);
                JSObject ret = new JSObject();
                ret.put("installed", true);
                ret.put("launched", true);
                call.resolve(ret);
                return;
            } catch (Exception ex) {
                JSObject ret = new JSObject();
                ret.put("installed", false);
                ret.put("launched", false);
                ret.put("reason", ex.getMessage());
                call.resolve(ret);
                return;
            }
        }

        if (packageName == null || packageName.isEmpty()) {
            call.reject("packageName is required");
            return;
        }

        Intent launchIntent = pm.getLaunchIntentForPackage(packageName);
        JSObject ret = new JSObject();
        if (launchIntent == null) {
            ret.put("installed", false);
            ret.put("launched", false);
            ret.put("reason", "App not installed");
            call.resolve(ret);
            return;
        }

        try {
            launchIntent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            getContext().startActivity(launchIntent);
            ret.put("installed", true);
            ret.put("launched", true);
            call.resolve(ret);
        } catch (Exception e) {
            ret.put("installed", true);
            ret.put("launched", false);
            ret.put("reason", e.getMessage());
            call.resolve(ret);
        }
    }
}
