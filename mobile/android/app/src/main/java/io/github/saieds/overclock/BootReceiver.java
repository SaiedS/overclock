package io.github.saieds.overclock;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;

/** Les géorepérages sont effacés au redémarrage du téléphone : on remet celui du bureau. */
public class BootReceiver extends BroadcastReceiver {
    @Override
    public void onReceive(Context ctx, Intent intent) {
        String a = intent.getAction();
        if (!Intent.ACTION_BOOT_COMPLETED.equals(a) && !Intent.ACTION_MY_PACKAGE_REPLACED.equals(a)) return;
        SharedPreferences p = ctx.getSharedPreferences(OverclockPlugin.PREFS, Context.MODE_PRIVATE);
        if (!p.getBoolean("geo", false)) return;
        OverclockPlugin.addGeofence(ctx, p.getFloat("lat", 0f), p.getFloat("lng", 0f), p.getFloat("r", 150f), null);
    }
}
