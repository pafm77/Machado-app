package com.example.notifications

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import com.example.data.NotificationPreferences
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch

class ReminderNotificationReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
        val pendingResult = goAsync()
        val dedupKey = intent.getStringExtra(ReminderNotificationScheduler.EXTRA_DEDUP_KEY).orEmpty()
        val title = intent.getStringExtra(ReminderNotificationScheduler.EXTRA_TITLE).orEmpty()
        val body = intent.getStringExtra(ReminderNotificationScheduler.EXTRA_BODY).orEmpty()
        val notifId = intent.getIntExtra(ReminderNotificationScheduler.EXTRA_NOTIF_ID, 2027)

        if (title.isBlank()) {
            pendingResult.finish()
            return
        }

        val appContext = context.applicationContext
        CoroutineScope(Dispatchers.IO).launch {
            try {
                val prefs = NotificationPreferences(appContext)
                val settings = prefs.getSettingsOnce()
                if (!settings.enabled) return@launch
                val shouldDeliver = prefs.markSentIfNew(dedupKey)
                if (shouldDeliver) {
                    ReminderNotificationScheduler.postNotification(
                        context = appContext,
                        notificationId = notifId,
                        title = title,
                        body = body,
                    )
                }
            } finally {
                pendingResult.finish()
            }
        }
    }
}
