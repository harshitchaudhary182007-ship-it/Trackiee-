package app.trackiee.climb;

import android.app.Activity;
import android.annotation.SuppressLint;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.graphics.Color;
import android.net.Uri;
import android.os.Bundle;
import android.view.View;
import android.webkit.CookieManager;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.widget.ProgressBar;
import android.widget.TextView;

public final class MainActivity extends Activity {
    private static final String HOME = "https://trackiee-climb-27.lumina-shop.workers.dev/";
    private WebView web;
    private ProgressBar progress;
    private FrameLayout root;
    private TextView offline;

    @SuppressLint("SetJavaScriptEnabled")
    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        getWindow().setStatusBarColor(Color.rgb(237,246,255));
        getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR);
        getWindow().setNavigationBarColor(Color.rgb(237,246,255));
        root = new FrameLayout(this);
        root.setBackgroundColor(Color.rgb(237,246,255));
        // Android 15+ lays apps out behind the system bars. Keep the WebView's
        // content below the status bar and above the navigation bar so the
        // Trackiee header and bottom tabs remain fully tappable.
        root.setOnApplyWindowInsetsListener((view, insets) -> {
            view.setPadding(
                insets.getSystemWindowInsetLeft(),
                insets.getSystemWindowInsetTop(),
                insets.getSystemWindowInsetRight(),
                insets.getSystemWindowInsetBottom()
            );
            return insets;
        });
        web = new WebView(this);
        web.setBackgroundColor(Color.rgb(237,246,255));
        WebSettings settings = web.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setDatabaseEnabled(true);
        settings.setLoadsImagesAutomatically(true);
        settings.setCacheMode(WebSettings.LOAD_DEFAULT);
        settings.setSupportZoom(false);
        settings.setBuiltInZoomControls(false);
        settings.setDisplayZoomControls(false);
        settings.setTextZoom(100);
        settings.setMediaPlaybackRequiresUserGesture(true);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        CookieManager.getInstance().setAcceptCookie(true);
        CookieManager.getInstance().setAcceptThirdPartyCookies(web, true);
        web.setWebChromeClient(new WebChromeClient() {
            @Override public void onProgressChanged(WebView view, int value) {
                progress.setProgress(value);
                if (value >= 100) progress.setVisibility(View.GONE);
            }
        });
        web.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                Uri uri = request.getUrl();
                if ("https".equals(uri.getScheme()) &&
                    ("trackiee-climb-27.lumina-shop.workers.dev".equals(uri.getHost()) ||
                     "trackiee-climb-27.firebaseapp.com".equals(uri.getHost()) ||
                     "accounts.google.com".equals(uri.getHost()) ||
                     "www.googleapis.com".equals(uri.getHost()) ||
                     "identitytoolkit.googleapis.com".equals(uri.getHost()) ||
                     "securetoken.googleapis.com".equals(uri.getHost()) ||
                     "oauth-redirect.googleusercontent.com".equals(uri.getHost()) ||
                     "fonts.googleapis.com".equals(uri.getHost()) ||
                     "fonts.gstatic.com".equals(uri.getHost()) ||
                     "www.gstatic.com".equals(uri.getHost()) ||
                     "www.googleapis.com".equals(uri.getHost()))) return false;
                try { startActivity(new Intent(Intent.ACTION_VIEW, uri)); }
                catch (ActivityNotFoundException ignored) {}
                return true;
            }
            @Override public void onPageFinished(WebView view, String url) {
                offline.setVisibility(View.GONE);
                web.setVisibility(View.VISIBLE);
            }
            @Override public void onReceivedError(WebView view, WebResourceRequest request, WebResourceError error) {
                if (request.isForMainFrame()) {
                    web.setVisibility(View.GONE);
                    offline.setVisibility(View.VISIBLE);
                }
            }
        });
        progress = new ProgressBar(this, null, android.R.attr.progressBarStyleHorizontal);
        progress.setMax(100);
        offline = new TextView(this);
        offline.setText("Trackiee needs an internet connection to open. Check your connection and tap here to retry.");
        offline.setTextColor(Color.rgb(10,37,73));
        offline.setTextSize(16);
        offline.setGravity(17);
        offline.setPadding(36,36,36,36);
        offline.setVisibility(View.GONE);
        offline.setOnClickListener(v -> open());
        root.addView(web, new FrameLayout.LayoutParams(-1,-1));
        FrameLayout.LayoutParams bar = new FrameLayout.LayoutParams(-1, 6);
        root.addView(progress, bar);
        root.addView(offline, new FrameLayout.LayoutParams(-1,-1));
        setContentView(root);
        root.requestApplyInsets();
        if (state == null) open(); else web.restoreState(state);
    }

    private void open() {
        web.setVisibility(View.VISIBLE);
        offline.setVisibility(View.GONE);
        progress.setVisibility(View.VISIBLE);
        web.loadUrl(HOME);
    }

    @Override protected void onSaveInstanceState(Bundle state) {
        web.saveState(state);
        super.onSaveInstanceState(state);
    }
    @Override public void onBackPressed() {
        if (web != null && web.canGoBack()) web.goBack(); else super.onBackPressed();
    }
    @Override protected void onDestroy() {
        if (web != null) { web.stopLoading(); web.destroy(); web = null; }
        super.onDestroy();
    }
}
