#!/usr/bin/env bash
set -u; mkdir -p ekran; P=com.mitturkeyhack.erkam
adb shell settings put secure show_ime_with_hard_keyboard 1
adb shell settings put global hide_error_dialogs 1; adb shell am force-stop com.google.android.apps.nexuslauncher || true; adb shell am broadcast -a android.intent.action.CLOSE_SYSTEM_DIALOGS >/dev/null 2>&1 || true
sleep 5
for i in 1 2 3; do timeout 90 adb install -r apk/ornek.apk && break; sleep 10; done; adb shell pm grant $P android.permission.POST_NOTIFICATIONS || true
adb logcat -G 8M; adb logcat -c; adb shell am start -W -n $P/.MainActivity | grep -E "TotalTime|Status"
timeout 960 node ci/emulator-sekme.js 2>&1 | tee -a ekran/sonuc.txt
timeout 40 adb logcat -d > /tmp/lc2.txt; grep -iE 'mitturkeyhack|fatal|died|lowmemory|lmkd|killing|chromium|libc  |DEBUG  |tombstone|crash|gone' /tmp/lc2.txt | tail -400 > ekran/gunluk2.txt; timeout 20 adb logcat -b events -d | grep -E 'am_(kill|proc_died|crash|anr|low_memory)|wm_(finish|destroy)' | tail -60 >> ekran/gunluk2.txt; timeout 20 adb shell dumpsys activity exit-info com.mitturkeyhack.erkam | head -60 >> ekran/gunluk2.txt
timeout 30 adb logcat -d | grep -E "FATAL EXCEPTION|ANR in com.mitturkeyhack|Process: com.mitturkeyhack" | tail -40 > ekran/cokme.txt; echo "çökme satırı: $(wc -l < ekran/cokme.txt)" | tee -a ekran/sonuc.txt
exit 0
