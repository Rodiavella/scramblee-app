package expo.modules.stepshistory

import com.google.android.gms.common.ConnectionResult
import com.google.android.gms.common.GoogleApiAvailability
import com.google.android.gms.fitness.FitnessLocal
import com.google.android.gms.fitness.LocalRecordingClient
import com.google.android.gms.fitness.data.LocalDataType
import com.google.android.gms.fitness.data.LocalField
import com.google.android.gms.fitness.request.LocalDataReadRequest
import expo.modules.kotlin.Promise
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import java.util.concurrent.TimeUnit

/**
 * The one thing expo-sensors' Pedometer explicitly doesn't support on
 * Android: reading a step count for an arbitrary past date range.
 * Everything else (permission, live watchStepCount via the raw
 * TYPE_STEP_COUNTER sensor, isAvailableAsync for the sensor itself) is
 * already handled by expo-sensors on both platforms — see
 * src/steps/pedometer.ts, which is the only TS file that talks to this
 * module and the only place that needs to know it exists.
 *
 * Uses the Recording API on mobile (play-services-fitness's
 * LocalRecordingClient), not the deprecated Google Fit History API —
 * accountless, data stored on-device, up to 10 days retained while a
 * subscription stays active.
 */
class StepsHistoryModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("StepsHistory")

    AsyncFunction("isAvailableAsync") { promise: Promise ->
      val context = appContext.reactContext
      if (context == null) {
        promise.resolve(false)
        return@AsyncFunction
      }
      val code = GoogleApiAvailability.getInstance()
        .isGooglePlayServicesAvailable(context, LocalRecordingClient.LOCAL_RECORDING_CLIENT_MIN_VERSION_CODE)
      promise.resolve(code == ConnectionResult.SUCCESS)
    }

    AsyncFunction("getStepCountAsync") { startMillis: Double, endMillis: Double, promise: Promise ->
      val context = appContext.reactContext
      if (context == null) {
        promise.reject("ERR_STEPS_HISTORY_NO_CONTEXT", "React context is unavailable.", null)
        return@AsyncFunction
      }
      val client = FitnessLocal.getLocalRecordingClient(context)
      client.subscribe(LocalDataType.TYPE_STEP_COUNT_DELTA)
        .addOnSuccessListener {
          val readRequest = LocalDataReadRequest.Builder()
            .aggregate(LocalDataType.TYPE_STEP_COUNT_DELTA)
            .bucketByTime(1, TimeUnit.DAYS)
            .setTimeRange(startMillis.toLong(), endMillis.toLong(), TimeUnit.MILLISECONDS)
            .build()

          client.readData(readRequest)
            .addOnSuccessListener { response ->
              var total = 0
              for (bucket in response.buckets) {
                for (dataSet in bucket.dataSets) {
                  for (dataPoint in dataSet.dataPoints) {
                    total += dataPoint.getValue(LocalField.FIELD_STEPS).asInt()
                  }
                }
              }
              promise.resolve(total)
            }
            .addOnFailureListener { e -> promise.reject("ERR_STEPS_HISTORY_READ", e.message, e) }
        }
        .addOnFailureListener { e -> promise.reject("ERR_STEPS_HISTORY_SUBSCRIBE", e.message, e) }
    }
  }
}
