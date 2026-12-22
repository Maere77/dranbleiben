package ch.maere.dranbleiben;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.net.URLEncoder;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import org.json.JSONException;
import org.json.JSONObject;

/** Holt Beschreibung und Konto zu einem TikTok-Link. Das Video selbst wird nicht ausgewertet. */
final class TikTok {
    private static final int MAX_BYTES = 3 * 1024 * 1024;
    private static final Pattern DESC = Pattern.compile("\"desc\":(\"(?:[^\"\\\\]|\\\\.){1,4000}\")");

    private TikTok() {}

    static boolean isTikTok(String link) {
        try {
            URL url = new URL(link);
            String host = url.getHost().toLowerCase(java.util.Locale.ROOT);
            return "https".equals(url.getProtocol()) && (host.equals("tiktok.com") || host.endsWith(".tiktok.com"));
        } catch (IOException e) {
            return false;
        }
    }

    static JSONObject lookup(String link) throws IOException, JSONException {
        String full = resolve(link);
        JSONObject out = new JSONObject();
        out.put("url", full);
        try {
            JSONObject o = new JSONObject(get("https://www.tiktok.com/oembed?url=" + URLEncoder.encode(full, "UTF-8")));
            out.put("caption", o.optString("title"));
            out.put("author", o.optString("author_name"));
        } catch (IOException | JSONException e) {
            // Unten folgt der zweite Weg über die Videoseite.
        }
        if (out.optString("caption").isEmpty()) {
            Matcher m = DESC.matcher(get(full));
            if (m.find()) {
                out.put("caption", new org.json.JSONArray("[" + m.group(1) + "]").getString(0));
            }
        }
        return out;
    }

    /** Folgt den Weiterleitungen der Kurzlinks (vm.tiktok.com), bleibt dabei aber auf TikTok. */
    private static String resolve(String link) throws IOException {
        String current = link;
        for (int i = 0; i < 5 && !current.contains("/video/") && !current.contains("/photo/"); i++) {
            HttpURLConnection c = open(current);
            c.setInstanceFollowRedirects(false);
            try {
                String location = c.getResponseCode() / 100 == 3 ? c.getHeaderField("Location") : null;
                if (location == null) {
                    break;
                }
                String next = new URL(new URL(current), location).toString();
                if (!isTikTok(next)) {
                    break;
                }
                current = next;
            } finally {
                c.disconnect();
            }
        }
        int query = current.indexOf('?');
        return query < 0 ? current : current.substring(0, query);
    }

    private static HttpURLConnection open(String url) throws IOException {
        HttpURLConnection c = (HttpURLConnection) new URL(url).openConnection();
        c.setConnectTimeout(8000);
        c.setReadTimeout(8000);
        c.setRequestProperty("User-Agent", "Mozilla/5.0 (Linux; Android 16) AppleWebKit/537.36 Chrome/140.0 Mobile Safari/537.36");
        c.setRequestProperty("Accept-Language", "de,en;q=0.8");
        return c;
    }

    private static String get(String url) throws IOException {
        HttpURLConnection c = open(url);
        try {
            if (c.getResponseCode() != 200) {
                throw new IOException("HTTP " + c.getResponseCode());
            }
            InputStream in = c.getInputStream();
            ByteArrayOutputStream out = new ByteArrayOutputStream();
            byte[] buffer = new byte[16384];
            int n;
            while ((n = in.read(buffer)) > 0 && out.size() < MAX_BYTES) {
                out.write(buffer, 0, n);
            }
            return out.toString("UTF-8");
        } finally {
            c.disconnect();
        }
    }
}
