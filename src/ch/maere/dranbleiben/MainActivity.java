package ch.maere.dranbleiben;

import android.Manifest;
import android.app.Activity;
import android.app.NotificationManager;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.PowerManager;
import android.provider.Settings;
import android.webkit.JavascriptInterface;
import android.webkit.WebResourceRequest;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import java.io.IOException;
import java.lang.ref.WeakReference;
import java.time.Instant;
import org.json.JSONException;
import org.json.JSONObject;

public final class MainActivity extends Activity {
    private static final String PAGE = "file:///android_asset/index.html";
    private static WeakReference<MainActivity> current = new WeakReference<MainActivity>(null);

    static boolean visible;

    private WebView web;
    private String pendingShare = "";

    @Override
    protected void onCreate(Bundle saved) {
        super.onCreate(saved);
        current = new WeakReference<MainActivity>(this);
        web = new WebView(this);
        web.setBackgroundColor(getColor(R.color.floor));
        web.getSettings().setJavaScriptEnabled(true);
        web.getSettings().setTextZoom(100);
        web.setOverScrollMode(WebView.OVER_SCROLL_NEVER);
        web.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                return !PAGE.equals(request.getUrl().toString());
            }
        });
        web.addJavascriptInterface(new Bridge(), "Native");
        setContentView(web);
        if (saved == null) {
            takeShare(getIntent());
        }
        web.loadUrl(PAGE);
        Reminders.schedule(this);
        if (saved == null && Build.VERSION.SDK_INT >= 33
                && checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) {
            requestPermissions(new String[] {Manifest.permission.POST_NOTIFICATIONS}, 1);
        }
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        takeShare(intent);
        call("onShare", null);
    }

    @Override
    protected void onResume() {
        super.onResume();
        visible = true;
        call("onResume", null);
    }

    @Override
    protected void onPause() {
        visible = false;
        super.onPause();
    }

    @Override
    public void onRequestPermissionsResult(int code, String[] permissions, int[] results) {
        call("onResume", null);
        if (code == 2 && !Steps.allowed(this)) {
            call("onStepsDenied", null);
        }
    }

    @Override
    public void onBackPressed() {
        web.evaluateJavascript("window.App ? App.onBack() : false", new android.webkit.ValueCallback<String>() {
            @Override
            public void onReceiveValue(String handled) {
                if (!"true".equals(handled)) {
                    moveTaskToBack(true);
                }
            }
        });
    }

    @Override
    protected void onDestroy() {
        web.destroy();
        web = null;
        super.onDestroy();
    }

    static void reload() {
        MainActivity activity = current.get();
        if (activity != null) {
            activity.call("onResume", null);
        }
    }

    private synchronized void takeShare(Intent intent) {
        if (Intent.ACTION_SEND.equals(intent.getAction())
                && (intent.getFlags() & Intent.FLAG_ACTIVITY_LAUNCHED_FROM_HISTORY) == 0) {
            String text = intent.getStringExtra(Intent.EXTRA_TEXT);
            pendingShare = text == null ? "" : text;
        }
    }

    private void call(String function, JSONObject argument) {
        if (web != null) {
            String json = argument == null ? "" : argument.toString().replace("\u2028", " ").replace("\u2029", " ");
            web.evaluateJavascript("window.App && App." + function + "(" + json + ")", null);
        }
    }

    private void open(Intent intent) {
        try {
            startActivity(intent);
        } catch (ActivityNotFoundException e) {
            startActivity(new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, packageUri()));
        }
    }

    private Uri packageUri() {
        return Uri.parse("package:" + getPackageName());
    }

    private final class Bridge {
        @JavascriptInterface
        public String load() {
            return Store.raw(MainActivity.this);
        }

        @JavascriptInterface
        public void save(String json) {
            Store.save(MainActivity.this, json);
            Reminders.schedule(MainActivity.this);
        }

        @JavascriptInterface
        public void clearReminder() {
            Reminders.clear(MainActivity.this);
        }

        @JavascriptInterface
        public void testReminder() {
            Reminders.in(MainActivity.this, Reminders.TEST, 10000);
        }

        @JavascriptInterface
        public String takeShared() {
            synchronized (MainActivity.this) {
                String text = pendingShare;
                pendingShare = "";
                return text;
            }
        }

        @JavascriptInterface
        public boolean notificationsAllowed() {
            return getSystemService(NotificationManager.class).areNotificationsEnabled();
        }

        @JavascriptInterface
        public boolean batteryUnrestricted() {
            return getSystemService(PowerManager.class).isIgnoringBatteryOptimizations(getPackageName());
        }

        @JavascriptInterface
        public void openNotificationSettings() {
            open(new Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS)
                    .putExtra(Settings.EXTRA_APP_PACKAGE, getPackageName()));
        }

        @JavascriptInterface
        public void allowBattery() {
            open(new Intent(Settings.ACTION_REQUEST_IGNORE_BATTERY_OPTIMIZATIONS, packageUri()));
        }

        /** "none": Handy zu alt, "ask": Erlaubnis fehlt, "ok": lesbar. */
        @JavascriptInterface
        public String stepsStatus() {
            return Build.VERSION.SDK_INT < 34 ? "none" : Steps.allowed(MainActivity.this) ? "ok" : "ask";
        }

        @JavascriptInterface
        public void askSteps() {
            runOnUiThread(new Runnable() {
                @Override
                public void run() {
                    requestPermissions(new String[] {Steps.PERMISSION}, 2);
                }
            });
        }

        @JavascriptInterface
        public void openHealthConnect() {
            open(new Intent("android.health.connect.action.HEALTH_HOME_SETTINGS"));
        }

        @JavascriptInterface
        public void readSteps() {
            if (!"ok".equals(stepsStatus())) {
                return;
            }
            Steps.today(MainActivity.this, answer("onSteps"));
        }

        /** Schritte zwischen zwei Zeitpunkten in Millisekunden, für den Rückblick. */
        @JavascriptInterface
        public void readStepsBetween(double from, double to) {
            if ("ok".equals(stepsStatus())) {
                Steps.between(MainActivity.this, Instant.ofEpochMilli((long) from), Instant.ofEpochMilli((long) to),
                        answer("onStepsBetween"));
            }
        }

        private Steps.Callback answer(final String function) {
            return new Steps.Callback() {
                @Override
                public void onSteps(long count) {
                    try {
                        call(function, new JSONObject().put("count", count));
                    } catch (JSONException e) {
                        throw new IllegalStateException(e);
                    }
                }
            };
        }

        @JavascriptInterface
        public void timerAlert(int seconds) {
            Reminders.in(MainActivity.this, Reminders.TIMER, seconds * 1000L);
        }

        @JavascriptInterface
        public void clearTimerAlert() {
            Reminders.clearTimer(MainActivity.this);
        }

        @JavascriptInterface
        public void keepAwake(final boolean on) {
            runOnUiThread(new Runnable() {
                @Override
                public void run() {
                    if (web != null) {
                        web.setKeepScreenOn(on);
                    }
                }
            });
        }

        @JavascriptInterface
        public void openVideo(String link) {
            if (TikTok.isTikTok(link)) {
                open(new Intent(Intent.ACTION_VIEW, Uri.parse(link)));
            }
        }

        @JavascriptInterface
        public void lookup(final String link) {
            if (!TikTok.isTikTok(link)) {
                return;
            }
            new Thread(new Runnable() {
                @Override
                public void run() {
                    JSONObject result = new JSONObject();
                    try {
                        try {
                            result = TikTok.lookup(link);
                        } catch (IOException e) {
                            result.put("error", true);
                        }
                        result.put("asked", link);
                    } catch (JSONException e) {
                        throw new IllegalStateException(e);
                    }
                    final JSONObject done = result;
                    runOnUiThread(new Runnable() {
                        @Override
                        public void run() {
                            call("onLookup", done);
                        }
                    });
                }
            }).start();
        }
    }
}
