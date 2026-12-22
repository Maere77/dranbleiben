package ch.maere.dranbleiben;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import java.util.TimeZone;
import org.json.JSONException;
import org.json.JSONObject;

public final class ReminderReceiver extends BroadcastReceiver {
    @Override
    public void onReceive(Context context, Intent intent) {
        String action = intent.getAction();
        long now = System.currentTimeMillis();
        String today = Logic.day(now, TimeZone.getDefault());
        if (Reminders.FIRE.equals(action) || Reminders.SNOOZED.equals(action)) {
            if (!Logic.isDone(Store.read(context), today)) {
                Reminders.show(context, false);
            }
            Reminders.schedule(context);
        } else if (Reminders.TIMER.equals(action)) {
            if (!MainActivity.visible) {
                Reminders.showTimer(context);
            }
        } else if (Reminders.TEST.equals(action)) {
            Reminders.show(context, true);
        } else if (Reminders.LATER.equals(action)) {
            Reminders.clear(context);
            Reminders.in(context, Reminders.SNOOZED, Reminders.SNOOZE_MILLIS);
        } else if (Reminders.DONE.equals(action)) {
            JSONObject state = Store.read(context);
            try {
                Logic.markDone(state, today, now);
                Store.save(context, state.toString());
            } catch (JSONException e) {
                throw new IllegalStateException(e);
            }
            Reminders.clear(context);
            MainActivity.reload();
        }
    }
}
