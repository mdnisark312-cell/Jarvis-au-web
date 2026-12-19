# Building the Native Android APK (Capacitor)

Because web browsers cannot query installed Android packages (`PackageManager`), follow these steps on a computer with **Node.js** and **Android Studio** to build and test on a real Android device:

1. **Install Capacitor & add the Android platform:**
   ```bash
   npm install @capacitor/core @capacitor/cli @capacitor/android
   npm run build
   npx cap add android
   ```
2. **Copy the native plugin into the Android project:**
   - Copy `android-native/JarvisAppLauncherPlugin.java` to:
     `android/app/src/main/java/com/jarvisai/assistant/JarvisAppLauncherPlugin.java`
   - Register it in `MainActivity.java`:
     ```java
     import android.os.Bundle;
     import com.getcapacitor.BridgeActivity;

     public class MainActivity extends BridgeActivity {
         @Override
         public void onCreate(Bundle savedInstanceState) {
             registerPlugin(JarvisAppLauncherPlugin.class);
             super.onCreate(savedInstanceState);
         }
     }
     ```
3. **Add Android 11+ `<queries>` declarations & foreground wake service:**
   - Copy the `<queries>` block from `android-native/AndroidManifest.queries.xml` inside `<manifest>` in `android/app/src/main/AndroidManifest.xml`.
   - Copy `android-native/JarvisWakeForegroundService.java` into the same package folder (`com.jarvisai.assistant`).
   - Add these permissions and service entry in `AndroidManifest.xml`:
     ```xml
     <uses-permission android:name="android.permission.RECORD_AUDIO" />
     <uses-permission android:name="android.permission.INTERNET" />
     <uses-permission android:name="android.permission.FOREGROUND_SERVICE" />
     <uses-permission android:name="android.permission.FOREGROUND_SERVICE_MICROPHONE" />
     <uses-permission android:name="android.permission.POST_NOTIFICATIONS" />

     <!-- inside <application> -->
     <service
         android:name=".JarvisWakeForegroundService"
         android:exported="false"
         android:foregroundServiceType="microphone" />
     ```
4. **Sync, open in Android Studio, and test on a real Android phone:**
   ```bash
   npx cap sync android
   npx cap open android
   ```
   Connect an Android phone with USB debugging enabled and run the app from Android Studio.
