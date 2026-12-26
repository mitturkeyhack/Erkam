#!/usr/bin/env bash
set -u; mkdir -p ekran; P=com.mitturkeyhack.erkam
adb shell settings put secure show_ime_with_hard_keyboard 1
adb shell settings put global hide_error_dialogs 1; adb shell am force-stop com.google.android.apps.nexuslauncher || true; adb shell am broadcast -a android.intent.action.CLOSE_SYSTEM_DIALOGS >/dev/null 2>&1 || true
sleep 5
for i in 1 2 3; do timeout 90 adb install -r apk/ornek.apk && break; sleep 10; done; adb shell pm grant $P android.permission.POST_NOTIFICATIONS || true
adb logcat -c; adb shell am start -W -n $P/.MainActivity | grep -E "TotalTime|Status"
timeout 780 node ci/emulator-klavye.js 2>&1 | tee -a ekran/sonuc.txt
adb uninstall $P >/dev/null 2>&1 || true
echo "eski: $(adb install apk/eski.apk 2>&1 | tail -1) $(adb shell dumpsys package $P | grep -m1 versionName)" | tee -a ekran/sonuc.txt
echo "üstüne: $(adb install -r apk/Erkam.apk 2>&1 | tail -1) $(adb shell dumpsys package $P | grep -m1 versionName)" | tee -a ekran/sonuc.txt
adb shell am start -W -n $P/.MainActivity | grep Status | tee -a ekran/sonuc.txt; sleep 14; adb exec-out screencap -p > ekran/yayin.png; echo "çalışıyor: $(adb shell pidof $P)" | tee -a ekran/sonuc.txt
timeout 30 adb logcat -d | grep -E "FATAL EXCEPTION|ANR in com.mitturkeyhack|Process: com.mitturkeyhack" | tail -40 > ekran/cokme.txt; echo "çökme satırı: $(wc -l < ekran/cokme.txt)" | tee -a ekran/sonuc.txt
exit 0
