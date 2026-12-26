package com.mitturkeyhack.erkam;

import android.annotation.TargetApi;
import android.window.BackEvent;
import android.window.OnBackAnimationCallback;
import android.window.OnBackInvokedCallback;

/** Android 14+: kenardan geri çekerken açık sayfa parmağı izler; bırakınca kapanır, vazgeçince yerine döner. */
@TargetApi(34)
final class GeriIzi implements OnBackAnimationCallback {
    private final MainActivity m;
    private float bas;
    private boolean izli;

    private GeriIzi(MainActivity m) { this.m = m; }

    static OnBackInvokedCallback kur(MainActivity m) { return new GeriIzi(m); }

    private float yol(BackEvent o) {
        float x = o.getTouchX(), en = m.getResources().getDisplayMetrics().density;
        float d = o.getSwipeEdge() == BackEvent.EDGE_RIGHT ? bas - x : x - bas;
        return Math.max(0, d) / en;
    }

    @Override public void onBackStarted(BackEvent o) {
        bas = o.getTouchX();
        izli = !Float.isNaN(bas) && !m.klavyeAcik();   // geri düğmesinde parmak yoktur; klavye açıkken sayfa değil klavye kapanır
        if (izli) m.geriIzle("bas()");
    }

    @Override public void onBackProgressed(BackEvent o) {
        if (izli) m.geriIzle("git(" + yol(o) + ")");
    }

    @Override public void onBackCancelled() {
        if (izli) m.geriIzle("vazgec()");
    }

    @Override public void onBackInvoked() { m.geriTusu(); }
}
