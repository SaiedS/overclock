package io.github.saieds.overclock;

import android.Manifest;
import android.annotation.SuppressLint;
import android.app.PendingIntent;
import android.content.ContentResolver;
import android.content.ContentUris;
import android.content.ContentValues;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.database.Cursor;
import android.net.Uri;
import android.os.Build;
import android.os.Environment;
import android.provider.MediaStore;
import android.provider.OpenableColumns;
import android.security.keystore.KeyGenParameterSpec;
import android.security.keystore.KeyProperties;
import android.util.Base64;

import androidx.biometric.BiometricManager;
import androidx.biometric.BiometricPrompt;
import androidx.core.content.ContextCompat;
import androidx.core.content.FileProvider;
import androidx.core.content.pm.ShortcutInfoCompat;
import androidx.core.content.pm.ShortcutManagerCompat;
import androidx.core.graphics.drawable.IconCompat;
import androidx.fragment.app.FragmentActivity;

import com.getcapacitor.JSObject;
import com.getcapacitor.PermissionState;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;
import com.google.android.gms.location.Geofence;
import com.google.android.gms.location.GeofencingClient;
import com.google.android.gms.location.GeofencingRequest;
import com.google.android.gms.location.LocationServices;
import com.google.android.gms.location.Priority;

import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.security.KeyStore;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.UUID;

import javax.crypto.Cipher;
import javax.crypto.KeyGenerator;
import javax.crypto.SecretKey;
import javax.crypto.spec.GCMParameterSpec;

/**
 * Fonctions natives d'Overclock :
 * - coffre chiffré (AES-256-GCM, clé non exportable dans l'Android Keystore) ;
 * - verrouillage par empreinte, visage ou code du téléphone ;
 * - rappel en arrivant au bureau / en partant (géorepérage) ;
 * - fichiers partagés vers l'appli, raccourcis de pointage ;
 * - sauvegardes et exports dans Documents/Overclock.
 */
@CapacitorPlugin(
    name = "Overclock",
    permissions = {
        @Permission(alias = "location", strings = { Manifest.permission.ACCESS_FINE_LOCATION, Manifest.permission.ACCESS_COARSE_LOCATION }),
        @Permission(alias = "background", strings = { Manifest.permission.ACCESS_BACKGROUND_LOCATION }),
        @Permission(alias = "legacyStorage", strings = { Manifest.permission.WRITE_EXTERNAL_STORAGE })
    }
)
public class OverclockPlugin extends Plugin {

    private static final String KEY_ALIAS = "overclock-vault";
    private static final String VAULT = "overclock.vault";
    private static final int MAX_SHARED = 25 * 1024 * 1024;
    static final String PREFS = "overclock-native";

    @Override
    public void load() {
        installShortcuts();
        Intent i = getActivity() != null ? getActivity().getIntent() : null;
        if (i != null) handleIntent(i);
    }

    /** Secret local : seules les intentions créées par l'appli (raccourcis, notifications) peuvent pointer. */
    static String actionSecret(Context ctx) {
        SharedPreferences p = ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
        String k = p.getString("k", null);
        if (k == null) { k = UUID.randomUUID().toString(); p.edit().putString("k", k).apply(); }
        return k;
    }

    static Intent actionIntent(Context ctx, String kind) {
        return new Intent(Intent.ACTION_VIEW, Uri.parse("overclock://pt/" + kind), ctx, MainActivity.class)
            .putExtra("k", actionSecret(ctx))
            .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP);
    }

    /** Raccourcis de pointage (appui long sur l'icône d'Overclock). */
    private void installShortcuts() {
        Context ctx = getContext();
        String[][] items = { { "in", "Arrivée", "Pointer l'arrivée" }, { "pause", "Pause", "Pointer la pause" }, { "back", "Reprise", "Pointer la reprise" }, { "out", "Départ", "Pointer le départ" } };
        List<ShortcutInfoCompat> list = new ArrayList<>();
        int rank = 0;
        for (String[] it : items) {
            list.add(new ShortcutInfoCompat.Builder(ctx, "pt-" + it[0])
                .setShortLabel(it[1]).setLongLabel(it[2])
                .setIcon(IconCompat.createWithResource(ctx, R.mipmap.ic_launcher))
                .setIntent(actionIntent(ctx, it[0]))
                .setRank(rank++)
                .build());
        }
        try { ShortcutManagerCompat.setDynamicShortcuts(ctx, list); } catch (Exception ignored) { }
    }

    @Override
    protected void handleOnNewIntent(Intent intent) {
        super.handleOnNewIntent(intent);
        handleIntent(intent);
    }

    // ---------------------------------------------------------------- coffre chiffré

    private SecretKey vaultKey() throws Exception {
        KeyStore ks = KeyStore.getInstance("AndroidKeyStore");
        ks.load(null);
        if (ks.containsAlias(KEY_ALIAS)) return ((KeyStore.SecretKeyEntry) ks.getEntry(KEY_ALIAS, null)).getSecretKey();
        KeyGenerator kg = KeyGenerator.getInstance(KeyProperties.KEY_ALGORITHM_AES, "AndroidKeyStore");
        kg.init(new KeyGenParameterSpec.Builder(KEY_ALIAS, KeyProperties.PURPOSE_ENCRYPT | KeyProperties.PURPOSE_DECRYPT)
            .setBlockModes(KeyProperties.BLOCK_MODE_GCM)
            .setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE)
            .setKeySize(256)
            .setRandomizedEncryptionRequired(true)
            .build());
        return kg.generateKey();
    }

    @PluginMethod
    public void vaultSave(PluginCall call) {
        String data = call.getString("data");
        if (data == null) { call.reject("Aucune donnée"); return; }
        try {
            Cipher c = Cipher.getInstance("AES/GCM/NoPadding");
            c.init(Cipher.ENCRYPT_MODE, vaultKey());
            byte[] iv = c.getIV();
            byte[] ct = c.doFinal(data.getBytes(StandardCharsets.UTF_8));
            File dir = getContext().getFilesDir();
            File tmp = new File(dir, VAULT + ".tmp");
            try (FileOutputStream out = new FileOutputStream(tmp)) {
                out.write(1);               // version du format
                out.write(iv.length);
                out.write(iv);
                out.write(ct);
                out.getFD().sync();
            }
            File dst = new File(dir, VAULT);
            if (!tmp.renameTo(dst)) { dst.delete(); if (!tmp.renameTo(dst)) throw new Exception("rename"); }
            call.resolve();
        } catch (Exception e) {
            call.reject("Chiffrement impossible", e);
        }
    }

    @PluginMethod
    public void vaultLoad(PluginCall call) {
        JSObject r = new JSObject();
        File f = new File(getContext().getFilesDir(), VAULT);
        if (!f.exists()) { r.put("data", null); call.resolve(r); return; }
        try {
            byte[] all = Files.readAllBytes(f.toPath());
            if (all.length < 3 || all[0] != 1) throw new Exception("format");
            int ivLen = all[1] & 0xff;
            Cipher c = Cipher.getInstance("AES/GCM/NoPadding");
            c.init(Cipher.DECRYPT_MODE, vaultKey(), new GCMParameterSpec(128, all, 2, ivLen));
            byte[] pt = c.doFinal(all, 2 + ivLen, all.length - 2 - ivLen);
            r.put("data", new String(pt, StandardCharsets.UTF_8));
            call.resolve(r);
        } catch (Exception e) {
            call.reject("Déchiffrement impossible", e);
        }
    }

    // ---------------------------------------------------------------- verrouillage

    @PluginMethod
    public void authenticate(PluginCall call) {
        final int auth = Build.VERSION.SDK_INT >= 30
            ? BiometricManager.Authenticators.BIOMETRIC_STRONG | BiometricManager.Authenticators.DEVICE_CREDENTIAL
            : BiometricManager.Authenticators.BIOMETRIC_WEAK | BiometricManager.Authenticators.DEVICE_CREDENTIAL;
        getActivity().runOnUiThread(() -> {
            JSObject r = new JSObject();
            if (BiometricManager.from(getContext()).canAuthenticate(auth) != BiometricManager.BIOMETRIC_SUCCESS) {
                r.put("ok", true);
                r.put("unavailable", true);
                call.resolve(r);
                return;
            }
            BiometricPrompt prompt = new BiometricPrompt((FragmentActivity) getActivity(), ContextCompat.getMainExecutor(getContext()),
                new BiometricPrompt.AuthenticationCallback() {
                    @Override
                    public void onAuthenticationSucceeded(BiometricPrompt.AuthenticationResult result) {
                        JSObject o = new JSObject();
                        o.put("ok", true);
                        call.resolve(o);
                    }

                    @Override
                    public void onAuthenticationError(int code, CharSequence msg) {
                        JSObject o = new JSObject();
                        o.put("ok", false);
                        o.put("error", String.valueOf(msg));
                        call.resolve(o);
                    }
                });
            BiometricPrompt.PromptInfo info = new BiometricPrompt.PromptInfo.Builder()
                .setTitle(call.getString("title", "Overclock"))
                .setSubtitle(call.getString("subtitle", ""))
                .setAllowedAuthenticators(auth)
                .build();
            prompt.authenticate(info);
        });
    }

    // ---------------------------------------------------------------- rappel au bureau

    private boolean hasLocation() { return getPermissionState("location") == PermissionState.GRANTED; }

    private boolean hasBackground() { return Build.VERSION.SDK_INT < 29 || getPermissionState("background") == PermissionState.GRANTED; }

    @PluginMethod
    public void position(PluginCall call) {
        if (!hasLocation()) { requestPermissionForAlias("location", call, "positionPerm"); return; }
        currentPosition(call);
    }

    @PermissionCallback
    private void positionPerm(PluginCall call) {
        if (hasLocation()) currentPosition(call); else call.reject("Localisation refusée");
    }

    @SuppressLint("MissingPermission")
    private void currentPosition(PluginCall call) {
        LocationServices.getFusedLocationProviderClient(getContext())
            .getCurrentLocation(Priority.PRIORITY_HIGH_ACCURACY, null)
            .addOnSuccessListener(loc -> {
                if (loc == null) { call.reject("Position indisponible"); return; }
                JSObject r = new JSObject();
                r.put("lat", loc.getLatitude());
                r.put("lng", loc.getLongitude());
                r.put("accuracy", loc.getAccuracy());
                call.resolve(r);
            })
            .addOnFailureListener(e -> call.reject("Position indisponible", e));
    }

    @PluginMethod
    public void setGeofence(PluginCall call) {
        Double lat = call.getDouble("lat"), lng = call.getDouble("lng");
        if (lat == null || lng == null || Math.abs(lat) > 90 || Math.abs(lng) > 180) { call.reject("Position invalide"); return; }
        if (!hasLocation()) { requestPermissionForAlias("location", call, "geofencePerm"); return; }
        if (!hasBackground()) { requestPermissionForAlias("background", call, "geofencePerm"); return; }
        registerGeofence(call);
    }

    @PermissionCallback
    private void geofencePerm(PluginCall call) {
        if (!hasLocation()) { call.reject("Localisation refusée"); return; }
        if (!hasBackground()) {
            if (getPermissionState("background") != PermissionState.DENIED) { requestPermissionForAlias("background", call, "geofencePerm"); return; }
            call.reject("Choisis « Toujours autoriser » pour la position dans les réglages d'Overclock");
            return;
        }
        registerGeofence(call);
    }

    private void registerGeofence(PluginCall call) {
        double lat = call.getDouble("lat"), lng = call.getDouble("lng");
        float radius = Math.max(80f, Math.min(1000f, call.getFloat("radius", 150f)));
        getContext().getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit()
            .putBoolean("geo", true).putFloat("lat", (float) lat).putFloat("lng", (float) lng).putFloat("r", radius).apply();
        addGeofence(getContext(), lat, lng, radius, ok -> {
            if (ok) call.resolve(); else call.reject("Le téléphone a refusé le rappel de bureau (localisation désactivée ?)");
        });
    }

    interface Done { void done(boolean ok); }

    static PendingIntent geoIntent(Context ctx) {
        Intent i = new Intent(ctx, GeofenceReceiver.class);
        int flags = PendingIntent.FLAG_UPDATE_CURRENT | (Build.VERSION.SDK_INT >= 31 ? PendingIntent.FLAG_MUTABLE : 0);
        return PendingIntent.getBroadcast(ctx, 7, i, flags);
    }

    @SuppressLint("MissingPermission")
    static void addGeofence(Context ctx, double lat, double lng, float radius, Done done) {
        GeofencingClient client = LocationServices.getGeofencingClient(ctx);
        Geofence g = new Geofence.Builder()
            .setRequestId("bureau")
            .setCircularRegion(lat, lng, radius)
            .setExpirationDuration(Geofence.NEVER_EXPIRE)
            .setTransitionTypes(Geofence.GEOFENCE_TRANSITION_ENTER | Geofence.GEOFENCE_TRANSITION_EXIT)
            .setNotificationResponsiveness(60000)
            .build();
        GeofencingRequest req = new GeofencingRequest.Builder().setInitialTrigger(0).addGeofence(g).build();
        try {
            client.addGeofences(req, geoIntent(ctx))
                .addOnSuccessListener(v -> { if (done != null) done.done(true); })
                .addOnFailureListener(e -> { if (done != null) done.done(false); });
        } catch (SecurityException e) {
            if (done != null) done.done(false);
        }
    }

    @PluginMethod
    public void clearGeofence(PluginCall call) {
        getContext().getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit().putBoolean("geo", false).apply();
        LocationServices.getGeofencingClient(getContext()).removeGeofences(geoIntent(getContext()));
        call.resolve();
    }

    // ---------------------------------------------------------------- intents : raccourcis et partage

    private void handleIntent(Intent intent) {
        String action = intent.getAction();
        Uri data = intent.getData();
        if (Intent.ACTION_VIEW.equals(action) && data != null && "overclock".equals(data.getScheme())) {
            if (!actionSecret(getContext()).equals(intent.getStringExtra("k"))) { intent.setData(null); return; }
            String host = data.getHost(), path = data.getPath() == null ? "" : data.getPath().replace("/", "");
            if ("pt".equals(host) && path.matches("in|pause|wc|back|out")) {
                JSObject o = new JSObject();
                o.put("action", "pt:" + path);
                notifyListeners("action", o, true);
            }
            intent.setData(null);
            return;
        }
        Uri stream = null;
        if (Intent.ACTION_SEND.equals(action)) {
            stream = Build.VERSION.SDK_INT >= 33 ? intent.getParcelableExtra(Intent.EXTRA_STREAM, Uri.class) : intent.getParcelableExtra(Intent.EXTRA_STREAM);
        } else if (Intent.ACTION_VIEW.equals(action) && data != null && "content".equals(data.getScheme())) {
            stream = data;
        }
        if (stream == null) return;
        intent.setAction(Intent.ACTION_MAIN);
        intent.setData(null);
        final Uri uri = stream;
        new Thread(() -> readShared(uri, intent.getType())).start();
    }

    private void readShared(Uri uri, String type) {
        ContentResolver cr = getContext().getContentResolver();
        String name = "document", mime = type != null ? type : cr.getType(uri);
        try (Cursor c = cr.query(uri, new String[] { OpenableColumns.DISPLAY_NAME }, null, null, null)) {
            if (c != null && c.moveToFirst()) name = c.getString(0);
        } catch (Exception ignored) { }
        if (mime == null || !(mime.equals("application/pdf") || mime.startsWith("image/"))) return;
        try (InputStream in = cr.openInputStream(uri)) {
            if (in == null) return;
            ByteArrayOutputStream bo = new ByteArrayOutputStream();
            byte[] buf = new byte[65536];
            int n, total = 0;
            while ((n = in.read(buf)) > 0) {
                total += n;
                if (total > MAX_SHARED) return;
                bo.write(buf, 0, n);
            }
            JSObject o = new JSObject();
            o.put("name", name);
            o.put("mime", mime);
            o.put("data", Base64.encodeToString(bo.toByteArray(), Base64.NO_WRAP));
            notifyListeners("shared", o, true);
        } catch (Exception ignored) { }
    }

    // ---------------------------------------------------------------- fichiers (Documents/Overclock)

    private static String safeName(String n) {
        String s = n == null ? "" : n.replaceAll("[^A-Za-z0-9._ -]", "_");
        if (s.isEmpty() || s.startsWith(".")) s = "fichier" + s;
        return s.length() > 100 ? s.substring(0, 100) : s;
    }

    private Uri writeDocument(String name, String mime, byte[] bytes) throws Exception {
        Context ctx = getContext();
        if (Build.VERSION.SDK_INT >= 29) {
            ContentResolver cr = ctx.getContentResolver();
            Uri col = MediaStore.Files.getContentUri(MediaStore.VOLUME_EXTERNAL_PRIMARY);
            String rel = Environment.DIRECTORY_DOCUMENTS + "/Overclock/";
            // remplace un fichier du même nom créé par l'appli
            try (Cursor c = cr.query(col, new String[] { MediaStore.MediaColumns._ID }, MediaStore.MediaColumns.RELATIVE_PATH + "=? AND " + MediaStore.MediaColumns.DISPLAY_NAME + "=?", new String[] { rel, name }, null)) {
                while (c != null && c.moveToNext()) cr.delete(ContentUris.withAppendedId(col, c.getLong(0)), null, null);
            }
            ContentValues v = new ContentValues();
            v.put(MediaStore.MediaColumns.DISPLAY_NAME, name);
            v.put(MediaStore.MediaColumns.MIME_TYPE, mime);
            v.put(MediaStore.MediaColumns.RELATIVE_PATH, rel);
            Uri u = cr.insert(col, v);
            if (u == null) throw new Exception("insert");
            try (OutputStream out = cr.openOutputStream(u)) { out.write(bytes); }
            return u;
        }
        File dir = new File(Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_DOCUMENTS), "Overclock");
        if (!dir.exists() && !dir.mkdirs()) throw new Exception("mkdir");
        File f = new File(dir, name);
        try (FileOutputStream out = new FileOutputStream(f)) { out.write(bytes); }
        return Uri.fromFile(f);
    }

    private void prune(int keep) {
        if (Build.VERSION.SDK_INT < 29 || keep <= 0) return;
        ContentResolver cr = getContext().getContentResolver();
        Uri col = MediaStore.Files.getContentUri(MediaStore.VOLUME_EXTERNAL_PRIMARY);
        List<String[]> found = new ArrayList<>();
        try (Cursor c = cr.query(col, new String[] { MediaStore.MediaColumns._ID, MediaStore.MediaColumns.DISPLAY_NAME },
            MediaStore.MediaColumns.RELATIVE_PATH + "=? AND " + MediaStore.MediaColumns.DISPLAY_NAME + " LIKE ?",
            new String[] { Environment.DIRECTORY_DOCUMENTS + "/Overclock/", "overclock-%.ocbak" }, null)) {
            while (c != null && c.moveToNext()) found.add(new String[] { String.valueOf(c.getLong(0)), c.getString(1) });
        }
        Collections.sort(found, (a, b) -> b[1].compareTo(a[1]));
        for (int i = keep; i < found.size(); i++) cr.delete(ContentUris.withAppendedId(col, Long.parseLong(found.get(i)[0])), null, null);
    }

    private boolean needLegacyPerm(PluginCall call, String cb) {
        if (Build.VERSION.SDK_INT >= 29 || getPermissionState("legacyStorage") == PermissionState.GRANTED) return false;
        requestPermissionForAlias("legacyStorage", call, cb);
        return true;
    }

    @PluginMethod
    public void writeBackup(PluginCall call) {
        if (needLegacyPerm(call, "writeBackupPerm")) return;
        doWriteBackup(call);
    }

    @PermissionCallback
    private void writeBackupPerm(PluginCall call) { doWriteBackup(call); }

    private void doWriteBackup(PluginCall call) {
        String name = safeName(call.getString("name", "overclock.ocbak")), data = call.getString("data");
        if (data == null || !name.endsWith(".ocbak")) { call.reject("Sauvegarde invalide"); return; }
        try {
            writeDocument(name, "application/octet-stream", data.getBytes(StandardCharsets.UTF_8));
            prune(call.getInt("keep", 7));
            call.resolve();
        } catch (Exception e) {
            call.reject("Écriture de la sauvegarde impossible", e);
        }
    }

    @PluginMethod
    public void saveFile(PluginCall call) {
        if (needLegacyPerm(call, "saveFilePerm")) return;
        doSaveFile(call);
    }

    @PermissionCallback
    private void saveFilePerm(PluginCall call) { doSaveFile(call); }

    private void doSaveFile(PluginCall call) {
        String name = safeName(call.getString("name", "fichier")), mime = call.getString("mime", "application/octet-stream"), data = call.getString("data");
        if (data == null) { call.reject("Fichier vide"); return; }
        try {
            byte[] bytes = Base64.decode(data, Base64.DEFAULT);
            writeDocument(name, mime, bytes);
            if (call.getBoolean("share", true)) {
                File dir = new File(getContext().getCacheDir(), "partage");
                if (!dir.exists()) dir.mkdirs();
                File[] old = dir.listFiles();
                if (old != null) for (File o : old) o.delete();
                File f = new File(dir, name);
                try (FileOutputStream out = new FileOutputStream(f)) { out.write(bytes); }
                Uri u = FileProvider.getUriForFile(getContext(), getContext().getPackageName() + ".fileprovider", f);
                Intent send = new Intent(Intent.ACTION_SEND).setType(mime).putExtra(Intent.EXTRA_STREAM, u).addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                Intent chooser = Intent.createChooser(send, name);
                chooser.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                getActivity().startActivity(chooser);
            }
            call.resolve();
        } catch (Exception e) {
            call.reject("Enregistrement impossible", e);
        }
    }
}
