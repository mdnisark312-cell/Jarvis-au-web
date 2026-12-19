# Jarvis AI — Android Companion App Setup & Debug APK Guide

This folder contains the complete native **Kotlin + Android AccessibilityService** companion app source code for **Jarvis AI Full Phone Control**.

> **Important Build Note:** A cloud web server cannot compile an Android `.apk` binary because Android SDK / Gradle are not installed inside the web container. Build the debug APK locally in **Android Studio** or with the Android command-line tools below.

---

## 1. Build the Debug APK

### Option A: Android Studio (Recommended)
1. Open **Android Studio** (Koala / Ladybug or newer).
2. Click **Open** and choose the `android-companion/` folder from this project.
3. Wait for Gradle Sync to finish (uses `compileSdk = 35`, `minSdk = 26`).
4. Go to **Build → Build Bundle(s) / APK(s) → Build APK(s)**.
5. Your debug APK will be created at:
   `android-companion/app/build/outputs/apk/debug/app-debug.apk`

### Option B: Command Line (with JDK 17 + Android SDK)
```bash
cd android-companion
./gradlew assembleDebug
```
Install directly over USB (with USB debugging enabled):
```bash
adb install -r app/build/outputs/apk/debug/app-debug.apk
```

---

## 2. Pair the Android Phone with Your Jarvis Website

1. Open your **Jarvis AI website** in Chrome and open the **Automation** tab.
2. Click **Generate Pairing Code** to create a single-use 6-digit code (expires in 10 minutes).
3. Copy the **Server URL** shown on the website.
4. Open **Jarvis Companion** on your Android phone.
5. Paste the **Server URL** and enter the **6-digit Pairing Code**.
6. Tap **Pair Device**. The website header immediately switches to **Phone ON** with a live connection stream.

---

## 3. Enable AccessibilityService (Required for Taps & Typing)

1. Inside **Jarvis Companion**, tap **Enable Accessibility Service**.
2. In Android **Settings → Accessibility → Downloaded apps**, select **Jarvis Companion Automation**.
3. Turn it **ON** and confirm Android's system disclosure dialog.
   *(On Android 13+/14+ sideloaded APKs: if greyed out, open App Info → ⋮ menu → **Allow restricted settings** first, then return to Accessibility.)*

---

## 4. Security & Privacy Guarantees

- **No Gemini API keys** are ever included in or sent to the Android app.
- **Dedicated Bearer Token** is issued only after claiming a single-use 6-digit pairing code (rate-limited to 5 attempts).
- **No silent monitoring**: `JarvisAccessibilityService` ignores screen events unless acting on an explicit command from your paired session.
- **Mandatory approvals**: Sensitive actions (`send_message`, `make_call`, `delete_item`, `payment`) pause on the website until you explicitly approve them.
- **Instant Disconnect**: Tap **Disconnect** on either the website or the phone app to revoke tokens immediately.
