package com.example.mywebviewapp;

import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.media.RingtoneManager;
import android.net.Uri;
import android.os.Build;
import android.util.Log;

import androidx.core.app.NotificationCompat;
import androidx.localbroadcastmanager.content.LocalBroadcastManager;

import com.google.firebase.messaging.FirebaseMessagingService;
import com.google.firebase.messaging.RemoteMessage;

import java.util.Map;
import java.util.concurrent.atomic.AtomicInteger;

public class MyFirebaseMessagingService extends FirebaseMessagingService {

    private static final String TAG = "MyFirebaseMsgService";
    private final static AtomicInteger c = new AtomicInteger(0);

    @Override
    public void onNewToken(String token) {
        Log.d(TAG, "Refreshed token: " + token);
        sendTokenToActivity(token);
    }

    @Override
    public void onMessageReceived(RemoteMessage remoteMessage) {
        Log.d(TAG, "From: " + remoteMessage.getFrom());

        String title = null;
        String body = null;

        // Case 1: Message has a notification payload (sent from Firebase Console)
        if (remoteMessage.getNotification() != null) {
            title = remoteMessage.getNotification().getTitle();
            body = remoteMessage.getNotification().getBody();
            Log.d(TAG, "Message Notification Payload: title=\"" + title + "\", body=\"" + body + "\"");
        }
        // Case 2: Message has a data payload (sent from your Cloud Function)
        else if (remoteMessage.getData().size() > 0) {
            Map<String, String> data = remoteMessage.getData();
            title = data.get("title");
            body = data.get("body");
            Log.d(TAG, "Message Data Payload: title=\"" + title + "\", body=\"" + body + "\"");
        }

        if (title != null && body != null) {
            if (MainActivity.isAppInForeground()) {
                Intent intent = new Intent("FCM_MESSAGE");
                intent.putExtra("title", title);
                intent.putExtra("body", body);
                LocalBroadcastManager.getInstance(this).sendBroadcast(intent);
                Log.d(TAG, "App is in foreground, sending broadcast to MainActivity.");
            } else {
                sendNotification(title, body);
            }
        } else {
            Log.d(TAG, "Received a message that could not be processed.");
        }
    }

    private void sendNotification(String messageTitle, String messageBody) {
        Intent intent = new Intent(this, MainActivity.class);
        intent.addFlags(Intent.FLAG_ACTIVITY_CLEAR_TOP | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        
        int requestCode = c.incrementAndGet();
        PendingIntent pendingIntent = PendingIntent.getActivity(this, requestCode, intent,
                PendingIntent.FLAG_IMMUTABLE);

        String channelId = "fcm_default_channel";
        Uri defaultSoundUri = RingtoneManager.getDefaultUri(RingtoneManager.TYPE_NOTIFICATION);
        
        String finalTitle = "Mantra -- " + messageTitle;

        NotificationCompat.Builder notificationBuilder =
                new NotificationCompat.Builder(this, channelId)
                        .setSmallIcon(R.mipmap.ic_launcher)
                        .setContentTitle(finalTitle)
                        .setContentText(messageBody)
                        .setAutoCancel(true)
                        .setSound(defaultSoundUri)
                        .setPriority(NotificationCompat.PRIORITY_HIGH)
                        .setContentIntent(pendingIntent);

        NotificationManager notificationManager =
                (NotificationManager) getSystemService(Context.NOTIFICATION_SERVICE);

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            NotificationChannel channel = new NotificationChannel(channelId,
                    "Default Channel",
                    NotificationManager.IMPORTANCE_HIGH);
            notificationManager.createNotificationChannel(channel);
        }

        int notificationId = c.incrementAndGet();
        Log.d(TAG, "Showing notification with ID: " + notificationId);
        notificationManager.notify(notificationId, notificationBuilder.build());
        Log.d(TAG, "Notification sent to system tray.");
    }

    private void sendTokenToActivity(String token) {
        Intent intent = new Intent("FCM_TOKEN_UPDATE");
        intent.putExtra("token", token);
        LocalBroadcastManager.getInstance(this).sendBroadcast(intent);
    }
}
