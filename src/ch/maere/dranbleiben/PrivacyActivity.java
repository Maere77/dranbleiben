package ch.maere.dranbleiben;

import android.app.Activity;
import android.os.Bundle;
import android.widget.TextView;

/** Health Connect verlangt eine Seite, die erklärt, wozu die App die Schritte liest. */
public final class PrivacyActivity extends Activity {
    @Override
    protected void onCreate(Bundle saved) {
        super.onCreate(saved);
        int space = Math.round(24 * getResources().getDisplayMetrics().density);
        TextView text = new TextView(this);
        text.setText(R.string.privacy);
        text.setTextColor(0xFFFFFFFF);
        text.setTextSize(18);
        text.setPadding(space, space, space, space);
        setContentView(text);
    }
}
