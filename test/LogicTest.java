package ch.maere.dranbleiben;

import java.util.TimeZone;
import org.json.JSONObject;

public final class LogicTest {
    static void eq(Object a, Object b) {
        if (!a.equals(b)) throw new AssertionError(a + " != " + b);
    }
    public static void main(String[] args) throws Exception {
        TimeZone z = TimeZone.getTimeZone("Europe/Zurich");
        long now = java.time.Instant.parse("2026-12-21T23:30:00Z").toEpochMilli();
        eq(Logic.day(now, z), "2026-12-22");
        eq(java.time.Instant.ofEpochMilli(Logic.nextTrigger(now, 7, 30, z)).toString(), "2026-12-22T06:30:00Z");
        eq(java.time.Instant.ofEpochMilli(Logic.nextTrigger(now, 0, 30, z)).toString(), "2026-12-22T23:30:00Z");
        long dst = java.time.Instant.parse("2027-03-27T12:00:00Z").toEpochMilli();
        eq(java.time.Instant.ofEpochMilli(Logic.nextTrigger(dst, 7, 30, z)).toString(), "2027-03-28T05:30:00Z");
        JSONObject s = new JSONObject(args[0]);
        String[] want = args[1].split(",");
        for (int i = 0; i < want.length; i++) {
            String d = "2027-01-0" + (i + 1);
            eq(Logic.pick(s, d).getString("id"), want[i]);
            Logic.markDone(s, d, 1);
            eq(Logic.isDone(s, d), true);
        }
        s.put("override", new JSONObject("{\"date\":\"2027-02-01\",\"id\":\"start-bauch\"}"));
        eq(Logic.pick(s, "2027-02-01").getString("id"), "start-bauch");
        eq(Logic.summary(Logic.pick(s, "2027-02-01")).split("\n")[1], "Hollow Hold, 3 × 20 Sek.");
        eq(Logic.pick(new JSONObject(), "x") == null, true);
        Logic.markDone(new JSONObject(), "2027-01-01", 1);
        JSONObject k = new JSONObject("{\"nextLift\":\"2027-01-19\",\"kg\":{\"A\":52.5},\"workouts\":[{\"id\":\"w\",\"ex\":[{\"n\":\"A\",\"s\":3},{\"n\":\"B\",\"s\":2}]}]}");
        eq(Logic.liftDue(k, "2027-01-18"), false);
        eq(Logic.liftDue(k, "2027-01-19"), true);
        eq(Logic.liftDue(new JSONObject(), "2027-01-19"), false);
        Logic.markDone(k, "2027-01-01", 1);
        org.json.JSONArray ex = k.getJSONObject("log").getJSONObject("2027-01-01").getJSONArray("ex");
        eq(ex.getJSONObject(0).getDouble("kg"), 52.5);
        eq(ex.getJSONObject(1).has("kg"), false);
        System.out.println("Logic ok");
    }
}
