package com.jarvisai.assistant;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.Service;
import android.content.Intent;
import android.content.pm.ServiceInfo;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.IBinder;
import android.os.Looper;
import android.speech.RecognitionListener;
import android.speech.RecognizerIntent;
import android.speech.SpeechRecognizer;
import androidx.core.app.NotificationCompat;
import java.util.ArrayList;
import java.util.Locale;

/**
 * Foreground service with microphone type for always-on "Hey Jarvis" wake word
 * detection on Android when packaged with Capacitor.
 */
public class JarvisWakeForegroundService extends Service {
    public static final String CHANNEL_ID = "jarvis_wake_channel";
    public static final int NOTIFICATION_ID = 1042;
    public static final String ACTION_WAKE_DETECTED = "com.jarvisai.assistant.WAKE_DETECTED";

    private SpeechRecognizer speechRecognizer;
    private Handler mainHandler;
    private boolean isRunning = false;
    private long lastWakeTimestamp = 0L;

    @Override
    public void onCreate() {
        super.onCreate();
        mainHandler = new Handler(Looper.getMainLooper());
        createNotificationChannel();
    }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        Notification notification = new NotificationCompat.Builder(this, CHANNEL_ID)
                .setContentTitle("Jarvis AI Active")
                .setContentText("Listening for \"Hey Jarvis\"...")
                .setSmallIcon(android.R.drawable.ic_btn_speak_now)
                .setOngoing(true)
                .setPriority(NotificationCompat.PRIORITY_LOW)
                .build();

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            startForeground(
                    NOTIFICATION_ID,
                    notification,
                    ServiceInfo.FOREGROUND_SERVICE_TYPE_MICROPHONE
            );
        } else {
            startForeground(NOTIFICATION_ID, notification);
        }

        isRunning = true;
        mainHandler.post(this::startWakeListening);
        return START_STICKY;
    }

    private void startWakeListening() {
        if (!isRunning || !SpeechRecognizer.isRecognitionAvailable(this)) {
            return;
        }

        destroyRecognizer();
        speechRecognizer = SpeechRecognizer.createSpeechRecognizer(this);
        speechRecognizer.setRecognitionListener(new RecognitionListener() {
            @Override public void onReadyForSpeech(Bundle params) {}
            @Override public void onBeginningOfSpeech() {}
            @Override public void onRmsChanged(float rmsdB) {}
            @Override public void onBufferReceived(byte[] buffer) {}
            @Override public void onEndOfSpeech() {}
            @Override public void onEvent(int eventType, Bundle params) {}

            @Override
            public void onError(int error) {
                scheduleRestart(800);
            }

            @Override
            public void onResults(Bundle results) {
                inspectMatches(results);
                scheduleRestart(350);
            }

            @Override
            public void onPartialResults(Bundle partialResults) {
                inspectMatches(partialResults);
            }
        });

        Intent recognizerIntent = new Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH);
        recognizerIntent.putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM);
        recognizerIntent.putExtra(RecognizerIntent.EXTRA_LANGUAGE, "en-IN");
        recognizerIntent.putExtra(RecognizerIntent.EXTRA_PARTIAL_RESULTS, true);
        speechRecognizer.startListening(recognizerIntent);
    }

    private void inspectMatches(Bundle bundle) {
        if (bundle == null) return;
        ArrayList<String> matches = bundle.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION);
        if (matches == null) return;

        long now = System.currentTimeMillis();
        if (now - lastWakeTimestamp < 2500L) return;

        for (String phrase : matches) {
            String lower = phrase.toLowerCase(Locale.ROOT);
            if (
                    lower.contains("hey jarvis ai")
                            || lower.contains("hey jarvis")
                            || lower.contains("jarvis")
                            || lower.contains("हे जार्विस")
                            || lower.contains("जार्विस")
            ) {
                lastWakeTimestamp = now;
                Intent wakeIntent = new Intent(ACTION_WAKE_DETECTED);
                wakeIntent.putExtra("transcript", phrase);
                sendBroadcast(wakeIntent);

                Intent bringToFront = getPackageManager().getLaunchIntentForPackage(getPackageName());
                if (bringToFront != null) {
                    bringToFront.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP);
                    startActivity(bringToFront);
                }
                break;
            }
        }
    }

    private void scheduleRestart(long delayMs) {
        if (!isRunning) return;
        mainHandler.postDelayed(this::startWakeListening, delayMs);
    }

    private void destroyRecognizer() {
        if (speechRecognizer != null) {
            try {
                speechRecognizer.cancel();
                speechRecognizer.destroy();
            } catch (Exception ignored) {}
            speechRecognizer = null;
        }
    }

    private void createNotificationChannel() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            NotificationChannel channel = new NotificationChannel(
                    CHANNEL_ID,
                    "Jarvis Wake Word Service",
                    NotificationManager.IMPORTANCE_LOW
            );
            channel.setDescription("Keeps microphone active for Hey Jarvis wake word detection.");
            NotificationManager manager = getSystemService(NotificationManager.class);
            if (manager != null) {
                manager.createNotificationChannel(channel);
            }
        }
    }

    @Override
    public void onDestroy() {
        isRunning = false;
        mainHandler.removeCallbacksAndMessages(null);
        destroyRecognizer();
        super.onDestroy();
    }

    @Override
    public IBinder onBind(Intent intent) {
        return null;
    }
}
