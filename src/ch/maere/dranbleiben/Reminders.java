package ch.maere.dranbleiben;

import android.app.AlarmManager;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.os.Build;
import java.util.TimeZone;
import org.json.JSONArray;
import org.json.JSONObject;

final class Reminders {
    static final String FIRE = "ch.maere.dranbleiben.FIRE";
    static final String SNOOZED = "ch.maere.dranbleiben.SNOOZED";
    static final String TEST = "ch.maere.dranbleiben.TEST";
    static final String DONE = "ch.maere.dranbleiben.DONE";
    static final String TIMER = "ch.maere.dranbleiben.TIMER";
    static final String LATER = "ch.maere.dranbleiben.LATER";
    static final long SNOOZE_MILLIS = 30 * 60 * 1000L;

    private static final String CHANNEL = "reminder";
    private static final int NOTIFICATION = 1;
    private static final int TIMER_NOTIFICATION = 2;
    private static final int MAX_REMINDERS = 4;

    private Reminders() {}

    /** Setzt alle Alarme neu. Mehrfaches Aufrufen ist unschädlich. */
    static void schedule(Context context) {
        AlarmManager alarms = context.getSystemService(AlarmManager.class);
        JSONArray list = Store.read(context).optJSONArray("reminders");
        long now = System.currentTimeMillis();
        for (int i = 0; i < MAX_REMINDERS; i++) {
            PendingIntent pending = broadcast(context, FIRE, 10 + i);
            alarms.cancel(pending);
            JSONObject r = list == null ? null : list.optJSONObject(i);
            if (r != null && r.optBoolean("on")) {
                setAlarm(alarms, Logic.nextTrigger(now, r.optInt("h"), r.optInt("m"), TimeZone.getDefault()), pending);
            }
        }
    }

    static void in(Context context, String action, long delay) {
        int code = TIMER.equals(action) ? 32 : TEST.equals(action) ? 31 : 30;
        setAlarm(context.getSystemService(AlarmManager.class), System.currentTimeMillis() + delay,
                broadcast(context, action, code));
    }

    private static void setAlarm(AlarmManager alarms, long at, PendingIntent pending) {
        if (Build.VERSION.SDK_INT < 31 || alarms.canScheduleExactAlarms()) {
            alarms.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, pending);
        } else {
            alarms.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, pending);
        }
    }

    private static PendingIntent broadcast(Context context, String action, int code) {
        Intent intent = new Intent(context, ReminderReceiver.class).setAction(action);
        return PendingIntent.getBroadcast(context, code, intent,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    private static NotificationManager manager(Context context) {
        NotificationManager manager = context.getSystemService(NotificationManager.class);
        NotificationChannel channel =
                new NotificationChannel(CHANNEL, "Workout-Erinnerungen", NotificationManager.IMPORTANCE_HIGH);
        channel.enableVibration(true);
        manager.createNotificationChannel(channel);
        return manager;
    }

    private static PendingIntent openApp(Context context) {
        Intent open = new Intent(context, MainActivity.class).setAction(Intent.ACTION_MAIN)
                .addCategory(Intent.CATEGORY_LAUNCHER);
        return PendingIntent.getActivity(context, 0, open,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    /** Meldet das Ende einer langen Zeit, etwa beim Laufen mit gesperrtem Handy. */
    static void showTimer(Context context) {
        manager(context).notify(TIMER_NOTIFICATION, new Notification.Builder(context, CHANNEL)
                .setSmallIcon(R.drawable.ic_notify)
                .setColor(context.getColor(R.color.track))
                .setContentTitle("Zeit ist um")
                .setContentText("Öffne die App für den nächsten Satz.")
                .setCategory(Notification.CATEGORY_ALARM)
                .setAutoCancel(true)
                .setContentIntent(openApp(context))
                .build());
    }

    static void clearTimer(Context context) {
        context.getSystemService(AlarmManager.class).cancel(broadcast(context, TIMER, 32));
        context.getSystemService(NotificationManager.class).cancel(TIMER_NOTIFICATION);
    }

    static void show(Context context, boolean test) {
        NotificationManager manager = manager(context);

        JSONObject state = Store.read(context);
        String day = Logic.day(System.currentTimeMillis(), TimeZone.getDefault());
        JSONObject workout = Logic.pick(state, day);
        String title = "Klau dem Schweinehund die Kraft";
        String text = (workout == null ? "" : workout.optString("title") + "\n") + Logic.summary(workout)
                + (Logic.liftDue(state, day) ? "\nDein monatlicher Krafttest ist fällig." : "");
        Notification.Builder builder = new Notification.Builder(context, CHANNEL)
                .setSmallIcon(R.drawable.ic_notify)
                .setColor(context.getColor(R.color.track))
                .setContentTitle(test ? "Test: " + title : title)
                .setContentText(text.replace('\n', ';').replace(";", "; "))
                .setStyle(new Notification.BigTextStyle().bigText(text))
                .setCategory(Notification.CATEGORY_REMINDER)
                .setAutoCancel(true)
                .setContentIntent(openApp(context));
        if (!test) {
            builder.addAction(new Notification.Action.Builder(null, "Gemacht", broadcast(context, DONE, 20)).build());
            builder.addAction(new Notification.Action.Builder(null, "In 30 Min.", broadcast(context, LATER, 21)).build());
        }
        manager.notify(NOTIFICATION, builder.build());
    }

    static void clear(Context context) {
        context.getSystemService(NotificationManager.class).cancel(NOTIFICATION);
        context.getSystemService(AlarmManager.class).cancel(broadcast(context, SNOOZED, 30));
    }
}
