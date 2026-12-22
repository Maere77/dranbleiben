package ch.maere.dranbleiben;

import android.content.Context;
import android.content.pm.PackageManager;
import android.health.connect.AggregateRecordsRequest;
import android.health.connect.AggregateRecordsResponse;
import android.health.connect.HealthConnectException;
import android.health.connect.HealthConnectManager;
import android.health.connect.TimeInstantRangeFilter;
import android.health.connect.datatypes.StepsRecord;
import android.os.OutcomeReceiver;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;

/**
 * Liest Schritte aus Health Connect. Dorthin schreiben Samsung Health und Android selbst,
 * doppelte Schritte rechnet Health Connect heraus. Nur ab Android 14 verwenden.
 */
final class Steps {
    static final String PERMISSION = "android.permission.health.READ_STEPS";

    interface Callback {
        /** count ist -1, wenn das Lesen fehlschlug. */
        void onSteps(long count);
    }

    private Steps() {}

    static boolean allowed(Context context) {
        return context.checkSelfPermission(PERMISSION) == PackageManager.PERMISSION_GRANTED;
    }

    static void today(Context context, Callback callback) {
        between(context, LocalDate.now().atStartOfDay(ZoneId.systemDefault()).toInstant(), Instant.now(), callback);
    }

    static void between(Context context, Instant start, Instant end, final Callback callback) {
        HealthConnectManager manager = context.getSystemService(HealthConnectManager.class);
        if (manager == null) {
            callback.onSteps(-1);
            return;
        }
        AggregateRecordsRequest<Long> request = new AggregateRecordsRequest.Builder<Long>(
                new TimeInstantRangeFilter.Builder().setStartTime(start).setEndTime(end).build())
                .addAggregationType(StepsRecord.STEPS_COUNT_TOTAL)
                .build();
        manager.aggregate(request, context.getMainExecutor(),
                new OutcomeReceiver<AggregateRecordsResponse<Long>, HealthConnectException>() {
                    @Override
                    public void onResult(AggregateRecordsResponse<Long> response) {
                        Long count = response.get(StepsRecord.STEPS_COUNT_TOTAL);
                        callback.onSteps(count == null ? 0 : count);
                    }

                    @Override
                    public void onError(HealthConnectException e) {
                        callback.onSteps(-1);
                    }
                });
    }
}
