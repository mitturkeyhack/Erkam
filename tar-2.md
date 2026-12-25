**(1) What still looks wrong**
- **Composer close ghosting:** In [tablet_yatay_neshret.jpg](file:///home/codespace/is/goruntu/tablet_yatay_neshret.jpg) at `214` ms and `247` ms (faintly in [telefon_koyu_neshret.jpg](file:///home/codespace/is/goruntu/telefon_koyu_neshret.jpg) at `222` ms), the shrinking `Yeni Neşir` card remains semi-transparent over the feed and bottom bar.
- **Composer corner snap on open:** In [tablet_yatay_neshret.jpg](file:///home/codespace/is/goruntu/tablet_yatay_neshret.jpg) (`325`–`392` ms → `425` ms) and [telefon_koyu_neshret.jpg](file:///home/codespace/is/goruntu/telefon_koyu_neshret.jpg) (`346`–`379` ms → `413` ms), the `36px` rounded corners hold near full size, then snap square at finish.
- **Brief tab-crossfade dip:** In [tablet_yatay_heybe.jpg](file:///home/codespace/is/goruntu/tablet_yatay_heybe.jpg) at `197` ms (open) and `186` ms (close), the outgoing screen clears before the incoming one fades in, leaving a momentarily faint frame (no text overlap).

**(2) Closing clean?**
- **`neshret`: No.** The green halo is gone, but a faint semi-transparent composer ghost lingers over the bottom bar at `214`–`247` ms ([tablet_yatay_neshret.jpg](file:///home/codespace/is/goruntu/tablet_yatay_neshret.jpg)) and `222` ms ([telefon_koyu_neshret.jpg](file:///home/codespace/is/goruntu/telefon_koyu_neshret.jpg)).
- **`suffe_kitap`: Yes.** Slides right with a clean edge shadow while the rendered Suffe shelves parallax back without flicker or overlap.
- **`sohbet`: Yes.** Slides right cleanly over the rendered `Mesajlar` list in parallax with no ghosting or clipped bottom bar.
- **`meclis_odasi`: Yes.** Slides right smoothly with its shadow over `Mesajlar` in parallax, settling without flicker or artifacts.

**(3) One last value to change**
In [hareket.js](file:///home/codespace/is/app/src/main/assets/www/js/hareket.js#L402), raise the composer close-opacity fade floor in `ara(v,.06,.3)` from `.06` to `.18` (`ara(v,.18,.42)`) so it finishes fading before hitting the bottom bar.

<!-- 168 sn -->
