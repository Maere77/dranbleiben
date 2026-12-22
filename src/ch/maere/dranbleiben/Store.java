package ch.maere.dranbleiben;

import android.content.Context;
import android.content.SharedPreferences;
import org.json.JSONException;
import org.json.JSONObject;

final class Store {
    private Store() {}

    private static SharedPreferences prefs(Context context) {
        return context.getSharedPreferences("dranbleiben", Context.MODE_PRIVATE);
    }

    static synchronized String raw(Context context) {
        return prefs(context).getString("state", "");
    }

    static synchronized void save(Context context, String json) {
        prefs(context).edit().putString("state", json).commit();
    }

    static JSONObject read(Context context) {
        try {
            return new JSONObject(raw(context));
        } catch (JSONException e) {
            return new JSONObject();
        }
    }
}
