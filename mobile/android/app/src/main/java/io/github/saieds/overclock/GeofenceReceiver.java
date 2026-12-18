package io.github.saieds.overclock;

import android.Manifest;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.os.Build;

import androidx.core.app.NotificationCompat;
import androidx.core.app.NotificationManagerCompat;
import androidx.core.content.ContextCompat;

import com.google.android.gms.location.Geofence;
import com.google.android.gms.location.GeofencingEvent;

import java.util.Calendar;

/** Notification « Tu pointes ? » en arrivant au bureau ou en le quittant (du lundi au vendredi). */
public class GeofenceReceiver extends BroadcastReceiver {

    static final String CHANNEL = "overclock-bureau";

    @Override
    public void onReceive(Context ctx, Intent intent) {
        GeofencingEvent ev = GeofencingEvent.fromIntent(intent);
        if (ev == null || ev.hasError()) return;
        int dow = Calendar.getInstance().get(Calendar.DAY_OF_WEEK);
        if (dow == Calendar.SATURDAY || dow == Calendar.SUNDAY) return;
        int tr = ev.getGeofenceTransition();
        boolean in = tr == Geofence.GEOFENCE_TRANSITION_ENTER;
        if (!in && tr != Geofence.GEOFENCE_TRANSITION_EXIT) return;
        if (Build.VERSION.SDK_INT >= 33 && ContextCompat.checkSelfPermission(ctx, Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) return;

        NotificationManager nm = ctx.getSystemService(NotificationManager.class);
        if (Build.VERSION.SDK_INT >= 26 && nm != null && nm.getNotificationChannel(CHANNEL) == null) {
            nm.createNotificationChannel(new NotificationChannel(CHANNEL, "Rappel au bureau", NotificationManager.IMPORTANCE_HIGH));
        }
        String kind = in ? "in" : "out";
        Intent open = OverclockPlugin.actionIntent(ctx, kind);
        PendingIntent pi = PendingIntent.getActivity(ctx, in ? 11 : 12, open, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        Intent app = new Intent(ctx, MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        PendingIntent piApp = PendingIntent.getActivity(ctx, 13, app, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);

        NotificationCompat.Builder b = new NotificationCompat.Builder(ctx, CHANNEL)
            .setSmallIcon(R.drawable.ic_stat_overclock)
            .setContentTitle(in ? "Arrivée au bureau" : "Tu quittes le bureau")
            .setContentText(in ? "Pense à pointer ton arrivée." : "Pense à pointer ton départ.")
            .setPriority(NotificationCompat.PRIORITY_HIGH)
            .setAutoCancel(true)
            .setContentIntent(piApp)
            .addAction(0, in ? "Pointer l'arrivée" : "Pointer le départ", pi);
        try { NotificationManagerCompat.from(ctx).notify(in ? 501 : 502, b.build()); } catch (SecurityException ignored) { }
    }
}
