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
    private ValueAnimator gecis;

    Zemin(View v) { this.v = v; }

    /** Sayfa kendi rengini bildirene kadar temanın rengi */
    void ilk(int renk) {
        if (bagli) return;
        ust = alt = renk;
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
    }

    @Override public void setAlpha(int a) { }
    @Override public void setColorFilter(ColorFilter f) { }
    @Override public int getOpacity() { return PixelFormat.OPAQUE; }
}
