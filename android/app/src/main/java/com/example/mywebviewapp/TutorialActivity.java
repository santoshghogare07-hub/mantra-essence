package com.example.mywebviewapp;

import android.os.Bundle;
import android.webkit.WebView;

import androidx.appcompat.app.AppCompatActivity;

public class TutorialActivity extends AppCompatActivity {

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        setContentView(R.layout.activity_tutorial);

        WebView tutorialWebView = findViewById(R.id.tutorial_webview);
        tutorialWebView.getSettings().setJavaScriptEnabled(true);
        tutorialWebView.loadUrl("file:///android_asset/tutorial.html");
    }
}
