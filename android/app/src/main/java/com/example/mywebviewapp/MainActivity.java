package com.example.mywebviewapp;

import android.Manifest;
import android.app.Activity;
import android.app.AlertDialog;
import android.app.DownloadManager;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.content.pm.PackageManager;
import android.database.Cursor;
import android.net.ConnectivityManager;
import android.net.NetworkInfo;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Environment;
import android.provider.MediaStore;
import android.provider.OpenableColumns;
import android.util.Log;
import android.view.View;
import android.webkit.CookieManager;
import android.webkit.JavascriptInterface;
import android.webkit.MimeTypeMap;
import android.webkit.URLUtil;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Button;
import android.widget.RelativeLayout;
import android.widget.Toast;

import androidx.annotation.NonNull;
import androidx.appcompat.app.AppCompatActivity;
import androidx.core.app.ActivityCompat;
import androidx.core.content.ContextCompat;
import androidx.core.content.FileProvider;
import androidx.localbroadcastmanager.content.LocalBroadcastManager;

import com.google.firebase.messaging.FirebaseMessaging;
import com.google.firebase.inappmessaging.FirebaseInAppMessaging;
import com.google.firebase.installations.FirebaseInstallations;

import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.text.SimpleDateFormat;
import java.util.ArrayList;
import java.util.Date;

public class MainActivity extends AppCompatActivity {

    private static final int REQUEST_CODE_CAMERA = 102;
    private static final int REQUEST_CODE_POST_NOTIFICATIONS = 103;
    private static final int REQUEST_CODE_WRITE_EXTERNAL_STORAGE = 104;
    private static final int FILECHOOSER_RESULTCODE = 1;
    private static final String NOTIFICATION_CHANNEL_ID = "FCM_CHANNEL";
    private static final String TAG = "MainActivity";

    private ValueCallback<Uri[]> mUploadMessage;
    private String mCameraPhotoPath;
    private WebChromeClient.FileChooserParams mFileChooserParams;
    private WebView myWebView;
    private RelativeLayout noInternetLayout;
    private Button retryButton;
    private static boolean isAppInForeground = false;

    private String fcmToken = null;
    private boolean isWebAppReady = false;

    private String mPendingDownloadUrl;
    private String mPendingDownloadUserAgent;
    private String mPendingDownloadContentDisposition;
    private String mPendingDownloadMimetype;

    private BroadcastReceiver fcmMessageReceiver = new BroadcastReceiver() {
        @Override
        public void onReceive(Context context, Intent intent) {
            String title = intent.getStringExtra("title");
            String body = intent.getStringExtra("body");
            String escapedTitle = title != null ? title.replace("'", "\'") : "";
            String escapedBody = body != null ? body.replace("'", "\'") : "";
            myWebView.evaluateJavascript("javascript: if(window.showInAppNotification) { window.showInAppNotification('" + escapedTitle + "', '" + escapedBody + "'); }", null);
        }
    };

    private BroadcastReceiver tokenReceiver = new BroadcastReceiver() {
        @Override
        public void onReceive(Context context, Intent intent) {
            String token = intent.getStringExtra("token");
            Log.d(TAG, "Received token update via broadcast: " + token);
            fcmToken = token;
            if (isWebAppReady) {
                sendTokenToWebView(fcmToken);
            }
        }
    };

    @Override
    protected void onSaveInstanceState(Bundle outState) {
        super.onSaveInstanceState(outState);
        outState.putString("camera_photo_path", mCameraPhotoPath);
    }

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        if (savedInstanceState != null) {
            mCameraPhotoPath = savedInstanceState.getString("camera_photo_path");
        }
        setContentView(R.layout.activity_main);

        myWebView = (WebView) findViewById(R.id.webview);
        noInternetLayout = (RelativeLayout) findViewById(R.id.no_internet_layout);
        retryButton = (Button) findViewById(R.id.retry_button);

        retryButton.setOnClickListener(v -> checkInternetConnection());

        checkInternetConnection();

        createNotificationChannel();
        requestNotificationPermission();

        WebSettings webSettings = myWebView.getSettings();
        webSettings.setJavaScriptEnabled(true);
        webSettings.setDomStorageEnabled(true);
        webSettings.setAllowFileAccess(true);
        webSettings.setCacheMode(WebSettings.LOAD_DEFAULT);
        myWebView.addJavascriptInterface(new WebAppInterface(this), "Android");
        
        myWebView.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView view, String url) {
                if (url.startsWith("tel:")) {
                    Intent intent = new Intent(Intent.ACTION_DIAL, Uri.parse(url));
                    startActivity(intent);
                    return true;
                }
                return super.shouldOverrideUrlLoading(view, url);
            }

            @Override
            public void onPageFinished(WebView view, String url) {
                super.onPageFinished(view, url);
                Log.d(TAG, "onPageFinished: " + url);
                isWebAppReady = true;
                if (fcmToken != null) {
                    sendTokenToWebView(fcmToken);
                }
            }
        });

        myWebView.setWebChromeClient(new WebChromeClient() {
            public boolean onShowFileChooser(WebView webView, ValueCallback<Uri[]> filePathCallback, WebChromeClient.FileChooserParams fileChooserParams) {
                if (mUploadMessage != null) {
                    mUploadMessage.onReceiveValue(null);
                    mUploadMessage = null;
                }
                mUploadMessage = filePathCallback;
                mFileChooserParams = fileChooserParams;

                if (ContextCompat.checkSelfPermission(MainActivity.this, Manifest.permission.CAMERA) == PackageManager.PERMISSION_GRANTED) {
                    launchFileChooser(fileChooserParams);
                } else {
                    requestCameraPermission();
                }
                return true;
            }
        });

        LocalBroadcastManager.getInstance(this).registerReceiver(fcmMessageReceiver, new IntentFilter("FCM_MESSAGE"));
        LocalBroadcastManager.getInstance(this).registerReceiver(tokenReceiver, new IntentFilter("FCM_TOKEN_UPDATE"));

        fetchInitialToken();
        getAndLogInstallationId(); // Get and log the FID
    }

    private void getAndLogInstallationId() {
        FirebaseInstallations.getInstance().getId().addOnCompleteListener(task -> {
            if (task.isSuccessful()) {
                Log.d(TAG, "##################################################");
                Log.d(TAG, "Firebase Installation ID: " + task.getResult());
                Log.d(TAG, "##################################################");

                // Enable test mode now that we have the ID
                FirebaseInAppMessaging.getInstance().setMessagesSuppressed(false);

            } else {
                Log.e(TAG, "Unable to get Firebase Installation ID");
            }
        });
    }

    private void fetchInitialToken() {
        FirebaseMessaging.getInstance().getToken()
            .addOnCompleteListener(task -> {
                if (task.isSuccessful()) {
                    fcmToken = task.getResult();
                    Log.d(TAG, "Initial FCM token fetched and stored: " + fcmToken);
                    if (isWebAppReady) {
                        sendTokenToWebView(fcmToken);
                    }
                } else {
                    Log.w(TAG, "Fetching FCM registration token failed", task.getException());
                }
            });
    }

    private void sendTokenToWebView(final String token) {
        myWebView.post(() -> {
            if (token != null && !token.isEmpty()) {
                Log.d(TAG, "Executing JS: window.receiveFCMToken(...)");
                myWebView.evaluateJavascript("javascript:window.receiveFCMToken('" + token + "');", null);
            }
        });
    }

    private void checkInternetConnection() {
        ConnectivityManager connectivityManager = (ConnectivityManager) getSystemService(Context.CONNECTIVITY_SERVICE);
        NetworkInfo activeNetwork = connectivityManager.getActiveNetworkInfo();
        boolean isConnected = activeNetwork != null && activeNetwork.isConnectedOrConnecting();

        if (isConnected) {
            myWebView.clearCache(true);
            myWebView.setVisibility(View.VISIBLE);
            noInternetLayout.setVisibility(View.GONE);
            myWebView.loadUrl("https://my-mantraess-app.web.app/?showTutorial=true");
        } else {
            myWebView.setVisibility(View.GONE);
            noInternetLayout.setVisibility(View.VISIBLE);
        }
    }

    private void createNotificationChannel() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            CharSequence name = "App Notifications";
            String description = "Channel for app notifications";
            int importance = NotificationManager.IMPORTANCE_DEFAULT;
            NotificationChannel channel = new NotificationChannel(NOTIFICATION_CHANNEL_ID, name, importance);
            channel.setDescription(description);
            NotificationManager notificationManager = getSystemService(NotificationManager.class);
            notificationManager.createNotificationChannel(channel);
        }
    }

    private void requestNotificationPermission() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            if (ContextCompat.checkSelfPermission(this, Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) {
                ActivityCompat.requestPermissions(this, new String[]{Manifest.permission.POST_NOTIFICATIONS}, REQUEST_CODE_POST_NOTIFICATIONS);
            }
        }
    }

    @Override
    protected void onResume() {
        super.onResume();
        isAppInForeground = true;
    }

    @Override
    protected void onRestart() {
        super.onRestart();
    }

    @Override
    protected void onPause() {
        super.onPause();
        isAppInForeground = false;
    }

    @Override
    protected void onDestroy() {
        LocalBroadcastManager.getInstance(this).unregisterReceiver(fcmMessageReceiver);
        LocalBroadcastManager.getInstance(this).unregisterReceiver(tokenReceiver);
        super.onDestroy();
    }

    public static boolean isAppInForeground() {
        return isAppInForeground;
    }

    private void launchFileChooser(WebChromeClient.FileChooserParams fileChooserParams) {
        Intent contentSelectionIntent = fileChooserParams.createIntent();
        if (contentSelectionIntent.getAction() == null || !contentSelectionIntent.getAction().equals(Intent.ACTION_GET_CONTENT)) {
            contentSelectionIntent.setAction(Intent.ACTION_GET_CONTENT);
        }
        contentSelectionIntent.addCategory(Intent.CATEGORY_OPENABLE);

        ArrayList<Intent> extraIntents = new ArrayList<>();
        boolean hasImageAcceptType = false;
        if (fileChooserParams.getAcceptTypes() != null) {
            for (String type : fileChooserParams.getAcceptTypes()) {
                if (type.startsWith("image/")) {
                    hasImageAcceptType = true;
                    break;
                }
            }
        }
        if (fileChooserParams.getAcceptTypes() == null || fileChooserParams.getAcceptTypes().length == 0 || hasImageAcceptType) {
            Intent takePictureIntent = new Intent(MediaStore.ACTION_IMAGE_CAPTURE);
            if (takePictureIntent.resolveActivity(getPackageManager()) != null) {
                File photoFile = null;
                try {
                    photoFile = createImageFile();
                } catch (IOException ex) {
                    Log.e("MainActivity", "Error occurred while creating the File for camera", ex);
                }

                if (photoFile != null) {
                    mCameraPhotoPath = photoFile.getAbsolutePath();
                    Uri photoURI = FileProvider.getUriForFile(MainActivity.this,
                            "com.example.mywebviewapp.fileprovider",
                            photoFile);
                    takePictureIntent.putExtra(MediaStore.EXTRA_OUTPUT, photoURI);
                } else {
                    takePictureIntent = null;
                }
                if (takePictureIntent != null) {
                   extraIntents.add(takePictureIntent);
                }
            }
        }

        Intent chooserIntent = new Intent(Intent.ACTION_CHOOSER);
        chooserIntent.putExtra(Intent.EXTRA_INTENT, contentSelectionIntent);
        chooserIntent.putExtra(Intent.EXTRA_TITLE, "Select File");
        if (!extraIntents.isEmpty()) {
            chooserIntent.putExtra(Intent.EXTRA_INITIAL_INTENTS, extraIntents.toArray(new Intent[0]));
        }

        try {
            startActivityForResult(chooserIntent, FILECHOOSER_RESULTCODE);
        } catch (android.content.ActivityNotFoundException e) {
            Log.e("MainActivity", "Cannot open file chooser", e);
            Toast.makeText(this, "Cannot open file chooser", Toast.LENGTH_LONG).show();
            if (mUploadMessage != null) {
                mUploadMessage.onReceiveValue(null);
                mUploadMessage = null;
            }
        }
    }

    private File createImageFile() throws IOException {
        String timeStamp = new SimpleDateFormat("yyyyMMdd_HHmmss").format(new Date());
        String imageFileName = "JPEG_" + timeStamp + "_";
        File storageDir = getExternalFilesDir(Environment.DIRECTORY_PICTURES);
        File image = File.createTempFile(imageFileName, ".jpg", storageDir);
        return image;
    }

    private String getFileName(Uri uri) {
        String result = null;
        if (uri.getScheme().equals("content")) {
            Cursor cursor = getContentResolver().query(uri, null, null, null, null);
            try {
                if (cursor != null && cursor.moveToFirst()) {
                    int nameIndex = cursor.getColumnIndex(OpenableColumns.DISPLAY_NAME);
                    if (nameIndex != -1) {
                        result = cursor.getString(nameIndex);
                    }
                }
            } finally {
                if (cursor != null) {
                    cursor.close();
                }
            }
        }
        if (result == null) {
            result = uri.getPath();
            int cut = result.lastIndexOf('/');
            if (cut != -1) {
                result = result.substring(cut + 1);
            }
        }
        return result;
    }

    private File copyUriToTempFile(Uri uri, String fileName) throws IOException {
        InputStream inputStream = null;
        OutputStream outputStream = null;
        File tempFile = null;

        try {
            inputStream = getContentResolver().openInputStream(uri);
            if (inputStream == null) {
                throw new IOException("Unable to open input stream for URI: " + uri);
            }
            tempFile = new File(getCacheDir(), fileName);
            outputStream = new FileOutputStream(tempFile);
            byte[] buffer = new byte[4096];
            int bytesRead;
            while ((bytesRead = inputStream.read(buffer)) != -1) {
                outputStream.write(buffer, 0, bytesRead);
            }
            return tempFile;
        } finally {
            if (inputStream != null) {
                try {
                    inputStream.close();
                } catch (IOException e) {
                    Log.e("MainActivity", "Error closing input stream", e);
                }
            }
            if (outputStream != null) {
                try {
                    outputStream.close();
                } catch (IOException e) {
                    Log.e("MainActivity", "Error closing output stream", e);
                }
            }
        }
    }

    @Override
    public void onActivityResult(int requestCode, int resultCode, Intent data) {
        super.onActivityResult(requestCode, resultCode, data);
        if (requestCode == FILECHOOSER_RESULTCODE) {
            if (null == mUploadMessage) {
                return;
            }
            Uri[] results = null;
            if (resultCode == Activity.RESULT_OK) {
                if (data == null || data.getData() == null) { // Camera
                    if (mCameraPhotoPath != null) {
                        File cameraFile = new File(mCameraPhotoPath);
                        if (cameraFile.exists()) {
                           results = new Uri[]{Uri.fromFile(cameraFile)};
                        } 
                    }
                } else { // Gallery or other file picker
                    Uri contentUri = data.getData();
                    if (contentUri != null) {
                        String fileName = getFileName(contentUri);
                        try {
                            File tempFile = copyUriToTempFile(contentUri, fileName);
                            results = new Uri[]{Uri.fromFile(tempFile)};
                        } catch (IOException e) {
                            Toast.makeText(this, "Failed to process selected file", Toast.LENGTH_LONG).show();
                            Log.e("MainActivity", "Error copying selected file to temp file", e);
                        }
                    }
                }
            }
            mUploadMessage.onReceiveValue(results);
            mUploadMessage = null;
            mFileChooserParams = null;
        }
    }

    private void requestCameraPermission() {
        if (ActivityCompat.shouldShowRequestPermissionRationale(this, Manifest.permission.CAMERA)) {
            new AlertDialog.Builder(this)
                    .setTitle("Camera Permission Needed")
                    .setMessage("This app needs Camera access to allow you to capture photos for upload.")
                    .setPositiveButton("OK", (dialog, which) -> {
                        ActivityCompat.requestPermissions(MainActivity.this,
                                new String[]{Manifest.permission.CAMERA},
                                REQUEST_CODE_CAMERA);
                    })
                    .setNegativeButton("Cancel", (dialog, which) -> {
                        dialog.dismiss();
                        if (mUploadMessage != null) {
                            mUploadMessage.onReceiveValue(null);
                            mUploadMessage = null;
                        }
                        mFileChooserParams = null;
                    })
                    .create()
                    .show();
        } else {
            ActivityCompat.requestPermissions(this,
                    new String[]{Manifest.permission.CAMERA},
                    REQUEST_CODE_CAMERA);
        }
    }

    private void proceedWithDownload() {
        if (mPendingDownloadUrl == null) {
            Log.e(TAG, "proceedWithDownload called but mPendingDownloadUrl is null");
            return;
        }
        Log.d(TAG, "Proceeding with download for: " + mPendingDownloadUrl);

        DownloadManager.Request request = new DownloadManager.Request(Uri.parse(mPendingDownloadUrl));
        request.setMimeType(mPendingDownloadMimetype);
        String cookies = CookieManager.getInstance().getCookie(mPendingDownloadUrl);
        request.addRequestHeader("cookie", cookies);
        request.addRequestHeader("User-Agent", mPendingDownloadUserAgent);
        request.setDescription("Downloading file...");
        String fileName = URLUtil.guessFileName(mPendingDownloadUrl, mPendingDownloadContentDisposition, mPendingDownloadMimetype);
        request.setTitle(fileName);
        request.setNotificationVisibility(DownloadManager.Request.VISIBILITY_VISIBLE_NOTIFY_COMPLETED);
        request.setDestinationInExternalPublicDir(Environment.DIRECTORY_DOWNLOADS, fileName);
        DownloadManager dm = (DownloadManager) getSystemService(DOWNLOAD_SERVICE);
        if (dm != null) {
            dm.enqueue(request);
        } else {
            Log.e(TAG, "DownloadManager is null");
        }

        // Clear pending download info
        mPendingDownloadUrl = null;
        mPendingDownloadUserAgent = null;
        mPendingDownloadContentDisposition = null;
        mPendingDownloadMimetype = null;
    }

    @Override
    public void onRequestPermissionsResult(int requestCode, @NonNull String[] permissions, @NonNull int[] grantResults) {
        super.onRequestPermissionsResult(requestCode, permissions, grantResults);
        if (requestCode == REQUEST_CODE_CAMERA) {
            if (grantResults.length > 0 && grantResults[0] == PackageManager.PERMISSION_GRANTED) {
                if (mFileChooserParams != null) {
                    launchFileChooser(mFileChooserParams);
                } else {
                     if(mUploadMessage != null) {
                        mUploadMessage.onReceiveValue(null);
                        mUploadMessage = null;
                     }
                }
            } else {
                if (mUploadMessage != null) {
                    mUploadMessage.onReceiveValue(null);
                    mUploadMessage = null;
                }
                mFileChooserParams = null;
            }
        } else if (requestCode == REQUEST_CODE_POST_NOTIFICATIONS) {
            if (grantResults.length > 0 && grantResults[0] == PackageManager.PERMISSION_GRANTED) {
                // Permission granted
            } else {
                Toast.makeText(this, "Notification permission denied. You may miss important updates.", Toast.LENGTH_LONG).show();
            }
        } else if (requestCode == REQUEST_CODE_WRITE_EXTERNAL_STORAGE) {
            if (grantResults.length > 0 && grantResults[0] == PackageManager.PERMISSION_GRANTED) {
                Log.d(TAG, "WRITE_EXTERNAL_STORAGE permission granted.");
                proceedWithDownload();
            } else {
                Log.d(TAG, "WRITE_EXTERNAL_STORAGE permission denied.");
                Toast.makeText(this, "Storage permission is required to download files.", Toast.LENGTH_LONG).show();
                // Clear pending download info if permission is denied
                mPendingDownloadUrl = null;
                mPendingDownloadUserAgent = null;
                mPendingDownloadContentDisposition = null;
                mPendingDownloadMimetype = null;
            }
        }
    }

    public class WebAppInterface {
        Context mContext;

        WebAppInterface(Context c) {
            mContext = c;
        }

        @JavascriptInterface
        public void onWebAppReady() {
            Log.d(TAG, "Web app is ready. Sending token if available.");
            isWebAppReady = true;
            if (fcmToken != null) {
                sendTokenToWebView(fcmToken);
            }
        }

        @JavascriptInterface
        public void showTutorial() {
            runOnUiThread(() -> {
                myWebView.loadUrl("https://my-mantraess-app.web.app/?showTutorial=true");
            });
        }

        @JavascriptInterface
        public void downloadFile(String url, String filename) {
            Log.d(TAG, "downloadFile call received for url: " + url);
            runOnUiThread(() -> {
                Log.d(TAG, "downloadFile running on UI thread for url: " + url);
                String guessedMimeType = null;
                String extension = MimeTypeMap.getFileExtensionFromUrl(url);
                if (extension != null) {
                    guessedMimeType = MimeTypeMap.getSingleton().getMimeTypeFromExtension(extension);
                }

                mPendingDownloadUrl = url;
                mPendingDownloadUserAgent = myWebView.getSettings().getUserAgentString();
                mPendingDownloadContentDisposition = "attachment; filename=\"" + filename + "\"";
                mPendingDownloadMimetype = guessedMimeType;

                if (Build.VERSION.SDK_INT < Build.VERSION_CODES.Q) {
                    if (ContextCompat.checkSelfPermission(MainActivity.this, Manifest.permission.WRITE_EXTERNAL_STORAGE) != PackageManager.PERMISSION_GRANTED) {
                        ActivityCompat.requestPermissions(MainActivity.this, new String[]{Manifest.permission.WRITE_EXTERNAL_STORAGE}, REQUEST_CODE_WRITE_EXTERNAL_STORAGE);
                    } else {
                        proceedWithDownload();
                    }
                } else {
                    proceedWithDownload();
                }
            });
        }

        @JavascriptInterface
        public void showToast(String message) {
            runOnUiThread(() -> Toast.makeText(mContext, message, Toast.LENGTH_SHORT).show());
        }
    }
}
