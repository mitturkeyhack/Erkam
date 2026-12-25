#!/usr/bin/env bash
set -u; mkdir -p ekran; P=com.mitturkeyhack.erkam
adb shell settings put secure show_ime_with_hard_keyboard 1
adb shell settings put global hide_error_dialogs 1; adb shell am force-stop com.google.android.apps.nexuslauncher || true; adb shell am broadcast -a android.intent.action.CLOSE_SYSTEM_DIALOGS >/dev/null 2>&1 || true
# Yayımlanan sürüm: eskisinin üstüne güncelleme olarak kurulmalı
adb install apk/eski.apk && adb shell am start -W -n $P/.MainActivity >/dev/null; sleep 12
adb install -r apk/Erkam.apk 2>&1 | tail -1 | sed 's/^/eskinin üstüne kurulum: /' | tee -a ekran/sonuc.txt
adb logcat -c; adb shell am start -W -n $P/.MainActivity | grep TotalTime | tee -a ekran/sonuc.txt; sleep 16; adb exec-out screencap -p > ekran/90-gercek-acilis.png
adb shell dumpsys package $P | grep -E "versionName|versionCode" | head -2 | tee -a ekran/sonuc.txt
dokun() { adb shell uiautomator dump /sdcard/u.xml >/dev/null 2>&1; adb pull /sdcard/u.xml /tmp/u.xml >/dev/null 2>&1; B=$(grep -oE "(text|content-desc)=\"$1\"[^>]*bounds=\"[^\"]*\"" /tmp/u.xml | head -1 | grep -o 'bounds="[^"]*"' | grep -o '[0-9]*' | tr '\n' ' '); if [ -n "$B" ]; then set -- $B; adb shell input tap $((($1+$3)/2)) $((($2+$4)/2)); echo "dokunuldu"; else echo "bulunamadı: $1" | tee -a ekran/sonuc.txt; fi; }
adb shell input tap 540 2215; sleep 3; adb exec-out screencap -p > ekran/91a-misafir.png; adb shell pidof $P | sed 's/^/süreç: /' | tee -a ekran/sonuc.txt; sleep 9; adb exec-out screencap -p > ekran/91-misafir.png
adb shell input tap 330 2180; sleep 8; adb exec-out screencap -p > ekran/92-misafir-suffe.png
timeout 30 adb logcat -d > /tmp/lc.txt; grep -iE "mitturkeyhack|fatal|died|lowmemory|lmkd|chromium|erkam|crash" /tmp/lc.txt | tail -160 > ekran/gunluk.txt; grep -E "FATAL EXCEPTION|ANR in com.mitturkeyhack|Process: com.mitturkeyhack" /tmp/lc.txt | wc -l | sed 's/^/gerçek sürüm çökme: /' | tee -a ekran/sonuc.txt
adb uninstall $P; sleep 5
for i in 1 2 3; do timeout 90 adb install -r apk/ornek.apk && break; sleep 10; done; adb shell pm grant $P android.permission.POST_NOTIFICATIONS || true
adb logcat -c; adb shell am start -W -n $P/.MainActivity | grep -E "TotalTime|Status"
timeout 420 node ci/emulator-cdp.js 2>&1 | tee -a ekran/sonuc.txt
timeout 40 adb logcat -d > /tmp/lc2.txt; grep -iE 'mitturkeyhack|fatal|died|lowmemory|lmkd|killing|chromium|libc  |DEBUG  |tombstone|crash|am_proc|am_kill|WIN DEATH|gone' /tmp/lc2.txt | tail -400 > ekran/gunluk2.txt; adb logcat -b events -d 2>/dev/null | grep -E 'am_(kill|proc_died|crash|anr|low_memory)|wm_(finish|destroy)' | tail -60 >> ekran/gunluk2.txt
timeout 30 adb logcat -d | grep -E "FATAL EXCEPTION|ANR in com.mitturkeyhack|Process: com.mitturkeyhack" | tail -40 > ekran/cokme.txt; echo "çökme satırı: $(wc -l < ekran/cokme.txt)" | tee -a ekran/sonuc.txt
exit 0
