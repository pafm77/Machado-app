package com.example.data

import android.content.Context
import androidx.datastore.preferences.core.booleanPreferencesKey
import androidx.datastore.preferences.core.edit
import androidx.datastore.preferences.core.intPreferencesKey
import androidx.datastore.preferences.core.stringPreferencesKey
import androidx.datastore.preferences.core.stringSetPreferencesKey
import androidx.datastore.preferences.preferencesDataStore
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.flow.map

private val Context.notificationDataStore by preferencesDataStore(name = "machados_notification_prefs")

data class NotificationSettings(
    val enabled: Boolean = false,
    val hour: Int = 9,
    val minute: Int = 0,
    val notifyDeadlines: Boolean = true,
    val notifyBaby: Boolean = true,
    val notifyRenewals: Boolean = true,
    val notifyMonthlyReview: Boolean = true,
    val notifyCoupleDates: Boolean = true,
    val notifyDocuments: Boolean = true,
    val notifyMaintenance: Boolean = true,
    val scheduledCount: Int = 0,
) {
    val formattedTime: String
        get() = "%02d:%02d".format(hour.coerceIn(0, 23), minute.coerceIn(0, 59))
}

data class CachedScheduledAlarm(
    val requestCode: Int,
    val triggerAtMs: Long,
    val dedupKey: String,
    val title: String,
    val body: String,
)

class NotificationPreferences(private val context: Context) {

    private companion object {
        val KEY_ENABLED = booleanPreferencesKey("enabled")
        val KEY_HOUR = intPreferencesKey("hour")
        val KEY_MINUTE = intPreferencesKey("minute")
        val KEY_DEADLINES = booleanPreferencesKey("notify_deadlines")
        val KEY_BABY = booleanPreferencesKey("notify_baby")
        val KEY_RENEWALS = booleanPreferencesKey("notify_renewals")
        val KEY_MONTHLY = booleanPreferencesKey("notify_monthly")
        val KEY_COUPLE = booleanPreferencesKey("notify_couple")
        val KEY_DOCUMENTS = booleanPreferencesKey("notify_documents")
        val KEY_MAINTENANCE = booleanPreferencesKey("notify_maintenance")
        val KEY_SCHEDULED_COUNT = intPreferencesKey("scheduled_count")
        val KEY_SENT_KEYS = stringSetPreferencesKey("sent_dedup_keys")
        val KEY_ACTIVE_REQ_CODES = stringSetPreferencesKey("active_req_codes")
        val KEY_CACHED_ALARMS = stringPreferencesKey("cached_alarms_raw")
        const val FIELD_SEP = "\u001F"
        const val LINE_SEP = "\u001E"
    }

    val settings: Flow<NotificationSettings> = context.notificationDataStore.data.map { prefs ->
        NotificationSettings(
            enabled = prefs[KEY_ENABLED] ?: false,
            hour = (prefs[KEY_HOUR] ?: 9).coerceIn(0, 23),
            minute = (prefs[KEY_MINUTE] ?: 0).coerceIn(0, 59),
            notifyDeadlines = prefs[KEY_DEADLINES] ?: true,
            notifyBaby = prefs[KEY_BABY] ?: true,
            notifyRenewals = prefs[KEY_RENEWALS] ?: true,
            notifyMonthlyReview = prefs[KEY_MONTHLY] ?: true,
            notifyCoupleDates = prefs[KEY_COUPLE] ?: true,
            notifyDocuments = prefs[KEY_DOCUMENTS] ?: true,
            notifyMaintenance = prefs[KEY_MAINTENANCE] ?: true,
            scheduledCount = prefs[KEY_SCHEDULED_COUNT] ?: 0,
        )
    }

    suspend fun getSettingsOnce(): NotificationSettings = settings.first()

    suspend fun updateSettings(transform: (NotificationSettings) -> NotificationSettings) {
        context.notificationDataStore.edit { prefs ->
            val current = NotificationSettings(
                enabled = prefs[KEY_ENABLED] ?: false,
                hour = (prefs[KEY_HOUR] ?: 9).coerceIn(0, 23),
                minute = (prefs[KEY_MINUTE] ?: 0).coerceIn(0, 59),
                notifyDeadlines = prefs[KEY_DEADLINES] ?: true,
                notifyBaby = prefs[KEY_BABY] ?: true,
                notifyRenewals = prefs[KEY_RENEWALS] ?: true,
                notifyMonthlyReview = prefs[KEY_MONTHLY] ?: true,
                notifyCoupleDates = prefs[KEY_COUPLE] ?: true,
                notifyDocuments = prefs[KEY_DOCUMENTS] ?: true,
                notifyMaintenance = prefs[KEY_MAINTENANCE] ?: true,
                scheduledCount = prefs[KEY_SCHEDULED_COUNT] ?: 0,
            )
            val next = transform(current)
            prefs[KEY_ENABLED] = next.enabled
            prefs[KEY_HOUR] = next.hour.coerceIn(0, 23)
            prefs[KEY_MINUTE] = next.minute.coerceIn(0, 59)
            prefs[KEY_DEADLINES] = next.notifyDeadlines
            prefs[KEY_BABY] = next.notifyBaby
            prefs[KEY_RENEWALS] = next.notifyRenewals
            prefs[KEY_MONTHLY] = next.notifyMonthlyReview
            prefs[KEY_COUPLE] = next.notifyCoupleDates
            prefs[KEY_DOCUMENTS] = next.notifyDocuments
            prefs[KEY_MAINTENANCE] = next.notifyMaintenance
        }
    }

    suspend fun getSentKeys(): Set<String> =
        context.notificationDataStore.data.first()[KEY_SENT_KEYS] ?: emptySet()

    /**
     * Atomically checks whether [dedupKey] has already been delivered; returns true if new and records it.
     */
    suspend fun markSentIfNew(dedupKey: String): Boolean {
        if (dedupKey.isBlank()) return true
        var isNew = false
        context.notificationDataStore.edit { prefs ->
            val current = prefs[KEY_SENT_KEYS] ?: emptySet()
            if (dedupKey !in current) {
                isNew = true
                val updated = (current + dedupKey).toList().takeLast(250).toSet()
                prefs[KEY_SENT_KEYS] = updated
            }
        }
        return isNew
    }

    suspend fun getActiveRequestCodes(): Set<Int> {
        val raw = context.notificationDataStore.data.first()[KEY_ACTIVE_REQ_CODES] ?: emptySet()
        return raw.mapNotNull { it.toIntOrNull() }.toSet()
    }

    suspend fun saveScheduledState(alarms: List<CachedScheduledAlarm>) {
        val encoded = alarms.joinToString(LINE_SEP) { a ->
            listOf(
                a.requestCode.toString(),
                a.triggerAtMs.toString(),
                sanitize(a.dedupKey),
                sanitize(a.title),
                sanitize(a.body),
            ).joinToString(FIELD_SEP)
        }
        context.notificationDataStore.edit { prefs ->
            prefs[KEY_ACTIVE_REQ_CODES] = alarms.map { it.requestCode.toString() }.toSet()
            prefs[KEY_CACHED_ALARMS] = encoded
            prefs[KEY_SCHEDULED_COUNT] = alarms.size
        }
    }

    suspend fun getCachedAlarms(): List<CachedScheduledAlarm> {
        val raw = context.notificationDataStore.data.first()[KEY_CACHED_ALARMS].orEmpty()
        if (raw.isBlank()) return emptyList()
        return raw.split(LINE_SEP).mapNotNull { line ->
            val parts = line.split(FIELD_SEP)
            if (parts.size < 5) return@mapNotNull null
            val req = parts[0].toIntOrNull() ?: return@mapNotNull null
            val trigger = parts[1].toLongOrNull() ?: return@mapNotNull null
            CachedScheduledAlarm(
                requestCode = req,
                triggerAtMs = trigger,
                dedupKey = parts[2],
                title = parts[3],
                body = parts[4],
            )
        }
    }

    private fun sanitize(input: String): String =
        input.replace(FIELD_SEP, " ").replace(LINE_SEP, " ").replace("\n", " ").trim()
}
