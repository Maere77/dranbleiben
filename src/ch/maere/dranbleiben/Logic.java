package ch.maere.dranbleiben;

import java.text.SimpleDateFormat;
import java.util.Calendar;
import java.util.Date;
import java.util.Iterator;
import java.util.Locale;
import java.util.TimeZone;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

/** Reine Logik ohne Android-Abhängigkeiten. Die Auswahlregel in pick() steht gleich in assets/core.js. */
final class Logic {
    private Logic() {}

    static String day(long millis, TimeZone zone) {
        SimpleDateFormat format = new SimpleDateFormat("yyyy-MM-dd", Locale.ROOT);
        format.setTimeZone(zone);
        return format.format(new Date(millis));
    }

    /** Nächster Zeitpunkt strikt nach now, an dem es h:m Uhr ist. */
    static long nextTrigger(long now, int h, int m, TimeZone zone) {
        Calendar c = Calendar.getInstance(zone);
        c.setTimeInMillis(now);
        c.set(Calendar.HOUR_OF_DAY, h);
        c.set(Calendar.MINUTE, m);
        c.set(Calendar.SECOND, 0);
        c.set(Calendar.MILLISECOND, 0);
        if (c.getTimeInMillis() <= now) {
            c.add(Calendar.DAY_OF_MONTH, 1);
        }
        return c.getTimeInMillis();
    }

    static boolean isDone(JSONObject state, String day) {
        JSONObject log = state.optJSONObject("log");
        return log != null && log.has(day);
    }

    /** Das Workout des Tages: bewusst gewählt, sonst das am längsten nicht gemachte. */
    static JSONObject pick(JSONObject state, String day) {
        JSONArray workouts = state.optJSONArray("workouts");
        if (workouts == null) {
            return null;
        }
        JSONObject override = state.optJSONObject("override");
        String chosen = override != null && day.equals(override.optString("date")) ? override.optString("id") : null;
        JSONObject best = null;
        String bestLast = null;
        for (int i = 0; i < workouts.length(); i++) {
            JSONObject w = workouts.optJSONObject(i);
            if (w == null) {
                continue;
            }
            if (chosen != null && chosen.equals(w.optString("id"))) {
                return w;
            }
            if (!w.optBoolean("active", true)) {
                continue;
            }
            String last = lastDone(state, w.optString("id"));
            if (best == null || last.compareTo(bestLast) < 0) {
                best = w;
                bestLast = last;
            }
        }
        return best;
    }

    private static String lastDone(JSONObject state, String id) {
        String last = "";
        JSONObject log = state.optJSONObject("log");
        if (log == null) {
            return last;
        }
        for (Iterator<String> it = log.keys(); it.hasNext(); ) {
            String day = it.next();
            JSONObject entry = log.optJSONObject(day);
            if (entry != null && id.equals(entry.optString("id")) && day.compareTo(last) > 0) {
                last = day;
            }
        }
        return last;
    }

    static void markDone(JSONObject state, String day, long now) throws JSONException {
        if (isDone(state, day)) {
            return;
        }
        JSONObject log = state.optJSONObject("log");
        if (log == null) {
            log = new JSONObject();
            state.put("log", log);
        }
        JSONObject w = pick(state, day);
        JSONObject entry = new JSONObject();
        entry.put("id", w == null ? "" : w.optString("id"));
        entry.put("title", w == null ? "Workout" : w.optString("title"));
        entry.put("ts", now);
        if (w != null && w.optJSONArray("ex") != null) {
            entry.put("ex", performed(state, w.getJSONArray("ex")));
        }
        log.put(day, entry);
    }

    /** Übungen mit den gerade benutzten Gewichten. Gleich in Core.performed(). */
    private static JSONArray performed(JSONObject state, JSONArray ex) throws JSONException {
        JSONArray list = new JSONArray(ex.toString());
        JSONObject weights = state.optJSONObject("kg");
        for (int i = 0; weights != null && i < list.length(); i++) {
            JSONObject e = list.getJSONObject(i);
            double kg = weights.optDouble(e.optString("n"), 0);
            if (kg > 0) {
                e.put("kg", kg);
            }
        }
        return list;
    }

    /** Der monatliche Krafttest ist fällig. Vor dem ersten Test erinnert nur die App selbst daran. */
    static boolean liftDue(JSONObject state, String day) {
        String next = state.optString("nextLift");
        return !next.isEmpty() && day.compareTo(next) >= 0;
    }

    static String summary(JSONObject workout) {
        JSONArray ex = workout == null ? null : workout.optJSONArray("ex");
        if (ex == null || ex.length() == 0) {
            return "Tippe, um das Workout zu öffnen.";
        }
        StringBuilder out = new StringBuilder();
        for (int i = 0; i < ex.length(); i++) {
            JSONObject e = ex.optJSONObject(i);
            if (e == null) {
                continue;
            }
            if (out.length() > 0) {
                out.append('\n');
            }
            int amount = e.optInt("r", 1);
            boolean time = "s".equals(e.optString("u"));
            boolean minutes = time && amount >= 120 && amount % 60 == 0;
            out.append(e.optString("n")).append(", ").append(e.optInt("s", 1)).append(" × ")
                    .append(minutes ? amount / 60 : amount).append(minutes ? " Min." : time ? " Sek." : "");
        }
        return out.toString();
    }
}
