package ch.maere.dranbleiben;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

/** Alarme gehen bei Neustart, Update und Zeitwechsel verloren und werden hier neu gesetzt. */
public final class SystemReceiver extends BroadcastReceiver {
    @Override
    public void onReceive(Context context, Intent intent) {
        Reminders.schedule(context);
    }
}
