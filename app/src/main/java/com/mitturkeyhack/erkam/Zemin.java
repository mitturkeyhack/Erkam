package com.mitturkeyhack.erkam;

import android.animation.ArgbEvaluator;
import android.animation.ValueAnimator;
import android.graphics.Canvas;
import android.graphics.ColorFilter;
import android.graphics.Paint;
import android.graphics.PixelFormat;
import android.graphics.drawable.Drawable;
import android.view.View;

/** Pencerenin zemini: durum çubuğunun arkası bir renk, gezinme çubuğunun arkası başka renk. */
final class Zemin extends Drawable {
    private final View v;
    private final Paint p = new Paint();
    private final ArgbEvaluator kar = new ArgbEvaluator();
    private int ust = MainActivity.KOYU, alt = MainActivity.KOYU;
    private boolean bagli = false;
    private int perde = 0, menuRenk = 0, menuAlt = 0;      // durum çubuğunun üstündeki karartma ve açılan yan menü
    private float menuEn = 0;
    private boolean altta = false;
    private ValueAnimator gecis;

    Zemin(View v) { this.v = v; }

    /** Sayfa kendi rengini bildirene kadar temanın rengi */
    void ilk(int renk) {
        if (bagli) return;
        ust = alt = renk;
        invalidateSelf();
    }

    /** Karartma ve yan menü, sayfadakiyle aynı karede çubuğa da çizilir. */
    void kat(int karartma, float en, int renk, int renkAlt, boolean altta) {
        if (karartma == perde && en == menuEn && renk == menuRenk && altta == this.altta) return;
        perde = karartma;
        menuEn = en;
        menuRenk = renk;
        menuAlt = renkAlt;
        this.altta = altta;
        invalidateSelf();
    }

    void git(int u, int a) {
        boolean once = bagli;
        bagli = true;
        if (gecis != null) gecis.cancel();
        if (!once) { ust = u; alt = a; invalidateSelf(); return; }
        final int u0 = ust, a0 = alt;
        gecis = ValueAnimator.ofFloat(0f, 1f).setDuration(140);
        gecis.addUpdateListener(d -> {
            float f = (float) d.getAnimatedValue();
            ust = (int) kar.evaluate(f, u0, u);
            alt = (int) kar.evaluate(f, a0, a);
            invalidateSelf();
        });
        gecis.start();
    }

    @Override
    public void draw(Canvas c) {
        int orta = v.getPaddingTop();
        p.setColor(alt);
        c.drawRect(getBounds(), p);
        p.setColor(ust);
        c.drawRect(getBounds().left, 0, getBounds().right, orta, p);
        katCiz(c, 0, orta, menuRenk);
        if (altta && v.getPaddingBottom() > 0) katCiz(c, getBounds().bottom - v.getPaddingBottom(), getBounds().bottom, menuAlt);
    }

    private void katCiz(Canvas c, int y0, int y1, int renk) {
        if ((perde >>> 24) != 0) {
            p.setColor(perde);
            c.drawRect(getBounds().left, y0, getBounds().right, y1, p);
        }
        if (menuEn > 0) {
            p.setColor(renk);
            c.drawRect(v.getPaddingLeft(), y0, v.getPaddingLeft() + menuEn, y1, p);
        }
    }

    @Override public void setAlpha(int a) { }
    @Override public void setColorFilter(ColorFilter f) { }
    @Override public int getOpacity() { return PixelFormat.OPAQUE; }
}
