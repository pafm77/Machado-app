package com.example.notifications

import android.Manifest
import android.app.AlarmManager
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.os.Build
import androidx.core.app.NotificationCompat
import androidx.core.app.NotificationManagerCompat
import androidx.core.content.ContextCompat
import com.example.MainActivity
import com.example.R
import com.example.data.BabyAppointment
import com.example.data.CachedScheduledAlarm
import com.example.data.ContractItem
import com.example.data.CoupleDate
import com.example.data.Goal
import com.example.data.GoalStatus
import com.example.data.ImportantRecord
import com.example.data.ImportantRecordKind
import com.example.data.MaintenanceItem
import com.example.data.NotificationPreferences
import com.example.data.NotificationSettings
import com.example.data.PtFormat
import com.example.data.Reminder
import java.text.SimpleDateFormat
import java.util.Calendar
import java.util.Locale
import java.util.TimeZone
import kotlin.math.abs

object ReminderNotificationScheduler {

    const val CHANNEL_ID = "machados_reminders_lisbon"
    const val EXTRA_DEDUP_KEY = "extra_dedup_key"
    const val EXTRA_TITLE = "extra_title"
    const val EXTRA_BODY = "extra_body"
    const val EXTRA_NOTIF_ID = "extra_notif_id"

    private const val MAX_SCHEDULED_ALARMS = 30
    private val LISBON_TZ: TimeZone = TimeZone.getTimeZone("Europe/Lisbon")

    fun ensureChannel(context: Context) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            val manager = context.getSystemService(NotificationManager::class.java) ?: return
            if (manager.getNotificationChannel(CHANNEL_ID) == null) {
                val channel = NotificationChannel(
                    CHANNEL_ID,
                    "Lembretes Machado's Family",
                    NotificationManager.IMPORTANCE_DEFAULT,
                ).apply {
                    description = "Prazos, consultas da bebé, renovações, agenda do casal e revisão mensal."
                }
                manager.createNotificationChannel(channel)
            }
        }
    }

    fun hasNotificationPermission(context: Context): Boolean {
        return if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            ContextCompat.checkSelfPermission(
                context,
                Manifest.permission.POST_NOTIFICATIONS,
            ) == PackageManager.PERMISSION_GRANTED
        } else {
            true
        }
    }

    fun sendTestNotification(context: Context, settings: NotificationSettings): Boolean {
        ensureChannel(context)
        if (!hasNotificationPermission(context)) return false
        val body = "Tudo pronto no fuso Europe/Lisbon · horário configurado para as ${settings.formattedTime}."
        return postNotification(
            context = context,
            notificationId = 9001,
            title = "Machado's Family · Teste de notificação",
            body = body,
        )
    }

    fun postNotification(
        context: Context,
        notificationId: Int,
        title: String,
        body: String,
    ): Boolean {
        ensureChannel(context)
        if (!hasNotificationPermission(context)) return false

        val openIntent = Intent(context, MainActivity::class.java).apply {
            flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP
        }
        val contentPendingIntent = PendingIntent.getActivity(
            context,
            notificationId,
            openIntent,
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
        )

        val publicNotification = NotificationCompat.Builder(context, CHANNEL_ID)
            .setSmallIcon(R.drawable.ic_stat_notification)
            .setColor(0xFF1E1E1E.toInt())
            .setContentTitle("Machado's Family")
            .setContentText("Tens um lembrete pendente.")
            .setPriority(NotificationCompat.PRIORITY_DEFAULT)
            .build()

        val notification = NotificationCompat.Builder(context, CHANNEL_ID)
            .setSmallIcon(R.drawable.ic_stat_notification)
            .setColor(0xFF1E1E1E.toInt())
            .setContentTitle(title)
            .setContentText(body)
            .setStyle(NotificationCompat.BigTextStyle().bigText(body))
            .setPriority(NotificationCompat.PRIORITY_DEFAULT)
            .setVisibility(NotificationCompat.VISIBILITY_PRIVATE)
            .setPublicVersion(publicNotification)
            .setAutoCancel(true)
            .setContentIntent(contentPendingIntent)
            .build()

        return try {
            NotificationManagerCompat.from(context).notify(notificationId, notification)
            true
        } catch (_: SecurityException) {
            false
        }
    }

    /**
     * Cancels all scheduled alarms, clears cached alarm payloads, and dismisses active notifications
     * so no private data from the previous session leaks after sign-out or account switch.
     */
    suspend fun cancelAllPendingForSignOut(context: Context, prefs: NotificationPreferences) {
        cancelExistingAlarms(context, prefs.getActiveRequestCodes())
        prefs.saveScheduledState(emptyList())
        try {
            NotificationManagerCompat.from(context).cancelAll()
        } catch (_: SecurityException) {
            // No notification permission granted; nothing to dismiss.
        }
    }

    suspend fun syncScheduledReminders(
        context: Context,
        prefs: NotificationPreferences,
        settings: NotificationSettings,
        goals: List<Goal>,
        reminders: List<Reminder>,
        contracts: List<ContractItem>,
        babyAppointments: List<BabyAppointment>,
        coupleDates: List<CoupleDate>,
        importantRecords: List<ImportantRecord> = emptyList(),
        maintenanceItems: List<MaintenanceItem> = emptyList(),
    ): Int {
        ensureChannel(context)
        cancelExistingAlarms(context, prefs.getActiveRequestCodes())

        if (!settings.enabled || !hasNotificationPermission(context)) {
            prefs.saveScheduledState(emptyList())
            return 0
        }

        val sentKeys = prefs.getSentKeys()
        val nowMs = System.currentTimeMillis()
        val candidates = mutableListOf<CachedScheduledAlarm>()

        fun addCandidate(
            dedupKey: String,
            isoDate: String,
            daysOffset: Int,
            title: String,
            body: String,
        ) {
            if (dedupKey in sentKeys) return
            val triggerAt = computeLisbonTriggerMs(isoDate, daysOffset, settings.hour, settings.minute)
                ?: return
            if (triggerAt <= nowMs + 15_000L) return
            val reqCode = stableRequestCode(dedupKey)
            candidates.add(
                CachedScheduledAlarm(
                    requestCode = reqCode,
                    triggerAtMs = triggerAt,
                    dedupKey = dedupKey,
                    title = title,
                    body = body,
                ),
            )
        }

        if (settings.notifyDeadlines) {
            goals.filter { it.goalStatus == GoalStatus.ACTIVE && it.targetDate.isNotBlank() }.forEach { g ->
                addCandidate(
                    dedupKey = "goal_3d|${g.id}|${g.targetDate}",
                    isoDate = g.targetDate,
                    daysOffset = -3,
                    title = "Objetivo em 3 dias: ${g.title}",
                    body = g.firstStep.ifBlank { "Área: ${g.goalArea.label} · ${g.progressInt}% concluído" },
                )
                addCandidate(
                    dedupKey = "goal_0d|${g.id}|${g.targetDate}",
                    isoDate = g.targetDate,
                    daysOffset = 0,
                    title = "Prazo hoje: ${g.title}",
                    body = "Objetivo de ${g.goalArea.label} (${g.progressInt}%).",
                )
            }
            reminders.filter { !it.done && it.dueDate.isNotBlank() }.forEach { r ->
                addCandidate(
                    dedupKey = "rem_0d|${r.id}|${r.dueDate}",
                    isoDate = r.dueDate,
                    daysOffset = 0,
                    title = "Lembrete: ${r.title}",
                    body = "Responsável: ${r.ownerRole.label} · Machado's Family",
                )
            }
        }

        if (settings.notifyBaby) {
            babyAppointments.filter { !it.completed && it.date.isNotBlank() }.forEach { a ->
                addCandidate(
                    dedupKey = "baby_1d|${a.id}|${a.date}",
                    isoDate = a.date,
                    daysOffset = -1,
                    title = "Amanhã (${a.appointmentKind.label}): ${a.title}",
                    body = a.notes.ifBlank { "Consulta/vacina registada para ${PtFormat.formatIsoToPt(a.date)}." },
                )
                addCandidate(
                    dedupKey = "baby_0d|${a.id}|${a.date}",
                    isoDate = a.date,
                    daysOffset = 0,
                    title = "Hoje (${a.appointmentKind.label}): ${a.title}",
                    body = a.notes.ifBlank { "Não te esqueças do boletim e da mala." },
                )
            }
        }

        if (settings.notifyRenewals) {
            contracts.filter { it.renewalDate.isNotBlank() }.forEach { c ->
                addCandidate(
                    dedupKey = "contract_7d|${c.id}|${c.renewalDate}",
                    isoDate = c.renewalDate,
                    daysOffset = -7,
                    title = "Renovação em 7 dias: ${c.title}",
                    body = "${c.contractKind.label} · ${PtFormat.eur(c.cost)} (${c.cycle.label}). Boa altura para rever condições.",
                )
                addCandidate(
                    dedupKey = "contract_0d|${c.id}|${c.renewalDate}",
                    isoDate = c.renewalDate,
                    daysOffset = 0,
                    title = "Renovação hoje: ${c.title}",
                    body = "${c.contractKind.label} · ${PtFormat.eur(c.cost)}.",
                )
            }
        }

        if (settings.notifyCoupleDates) {
            coupleDates.filter { it.date.isNotBlank() }.forEach { d ->
                val extra = listOfNotNull(
                    d.who.takeIf { it.isNotBlank() },
                    d.notes.takeIf { it.isNotBlank() },
                ).joinToString(" · ")
                addCandidate(
                    dedupKey = "couple_1d|${d.id}|${d.date}",
                    isoDate = d.date,
                    daysOffset = -1,
                    title = "Amanhã (${d.dateKind.label}): ${d.title}",
                    body = extra.ifBlank { "Agenda do casal e rede de apoio." },
                )
                addCandidate(
                    dedupKey = "couple_0d|${d.id}|${d.date}",
                    isoDate = d.date,
                    daysOffset = 0,
                    title = "Hoje (${d.dateKind.label}): ${d.title}",
                    body = extra.ifBlank { "Agenda Machado's Family." },
                )
            }
        }

        if (settings.notifyDocuments) {
            importantRecords.filter {
                it.recordKind == ImportantRecordKind.DOCUMENTO && it.expiryDate.isNotBlank()
            }.forEach { doc ->
                addCandidate(
                    dedupKey = "doc_30d|${doc.id}|${doc.expiryDate}",
                    isoDate = doc.expiryDate,
                    daysOffset = -30,
                    title = "Documento expira em 30 dias: ${doc.title}",
                    body = doc.notes.ifBlank { "Boa altura para agendar renovação." },
                )
                addCandidate(
                    dedupKey = "doc_7d|${doc.id}|${doc.expiryDate}",
                    isoDate = doc.expiryDate,
                    daysOffset = -7,
                    title = "Documento expira em 7 dias: ${doc.title}",
                    body = "Validade: ${PtFormat.formatIsoToPt(doc.expiryDate)}.",
                )
            }
        }

        if (settings.notifyMaintenance) {
            maintenanceItems.filter { !it.completed && it.dueDate.isNotBlank() }.forEach { m ->
                addCandidate(
                    dedupKey = "mnt_7d|${m.id}|${m.dueDate}",
                    isoDate = m.dueDate,
                    daysOffset = -7,
                    title = "Manutenção em 7 dias: ${m.title}",
                    body = "${m.maintenanceKind.label}" + if (m.estimatedCost > 0) " · Estimado: ${PtFormat.eur(m.estimatedCost)}" else "",
                )
                addCandidate(
                    dedupKey = "mnt_0d|${m.id}|${m.dueDate}",
                    isoDate = m.dueDate,
                    daysOffset = 0,
                    title = "Prazo manutenção hoje: ${m.title}",
                    body = m.notes.ifBlank { "Categoria: ${m.maintenanceKind.label}." },
                )
            }
        }

        if (settings.notifyMonthlyReview) {
            val baseCal = Calendar.getInstance(LISBON_TZ)
            for (offset in 0..2) {
                val reviewCal = (baseCal.clone() as Calendar).apply {
                    set(Calendar.DAY_OF_MONTH, 1)
                    add(Calendar.MONTH, offset)
                    set(Calendar.DAY_OF_MONTH, 28)
                }
                val iso = formatIsoLisbon(reviewCal)
                val ym = iso.substring(0, 7)
                addCandidate(
                    dedupKey = "monthly_review|$ym",
                    isoDate = iso,
                    daysOffset = 0,
                    title = "Revisão mensal (5 minutos)",
                    body = "Tirem 5 minutos a dois para apontar o que correu bem e o que ajustar.",
                )
            }
        }

        val upcoming = candidates
            .distinctBy { it.dedupKey }
            .sortedBy { it.triggerAtMs }
            .take(MAX_SCHEDULED_ALARMS)

        scheduleAlarmList(context, upcoming)
        prefs.saveScheduledState(upcoming)
        return upcoming.size
    }

    suspend fun rescheduleFromCache(context: Context) {
        val prefs = NotificationPreferences(context)
        val settings = prefs.getSettingsOnce()
        if (!settings.enabled || !hasNotificationPermission(context)) return

        val sentKeys = prefs.getSentKeys()
        val nowMs = System.currentTimeMillis()
        val stillPending = prefs.getCachedAlarms()
            .filter { it.dedupKey !in sentKeys && it.triggerAtMs > nowMs + 10_000L }
            .sortedBy { it.triggerAtMs }
            .take(MAX_SCHEDULED_ALARMS)

        scheduleAlarmList(context, stillPending)
        prefs.saveScheduledState(stillPending)
    }

    private fun scheduleAlarmList(context: Context, alarms: List<CachedScheduledAlarm>) {
        val alarmManager = context.getSystemService(AlarmManager::class.java) ?: return
        alarms.forEach { alarm ->
            val pi = buildAlarmPendingIntent(context, alarm)
            alarmManager.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, alarm.triggerAtMs, pi)
        }
    }

    private fun cancelExistingAlarms(context: Context, requestCodes: Set<Int>) {
        val alarmManager = context.getSystemService(AlarmManager::class.java) ?: return
        requestCodes.forEach { reqCode ->
            val intent = Intent(context, ReminderNotificationReceiver::class.java)
            val pi = PendingIntent.getBroadcast(
                context,
                reqCode,
                intent,
                PendingIntent.FLAG_NO_CREATE or PendingIntent.FLAG_IMMUTABLE,
            )
            if (pi != null) {
                alarmManager.cancel(pi)
                pi.cancel()
            }
        }
    }

    private fun buildAlarmPendingIntent(context: Context, alarm: CachedScheduledAlarm): PendingIntent {
        val intent = Intent(context, ReminderNotificationReceiver::class.java).apply {
            putExtra(EXTRA_DEDUP_KEY, alarm.dedupKey)
            putExtra(EXTRA_TITLE, alarm.title)
            putExtra(EXTRA_BODY, alarm.body)
            putExtra(EXTRA_NOTIF_ID, alarm.requestCode)
        }
        return PendingIntent.getBroadcast(
            context,
            alarm.requestCode,
            intent,
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
        )
    }

    private fun computeLisbonTriggerMs(
        isoDate: String,
        daysOffset: Int,
        hour: Int,
        minute: Int,
    ): Long? {
        if (!Regex("^\\d{4}-\\d{2}-\\d{2}$").matches(isoDate)) return null
        val parts = isoDate.split("-")
        val y = parts[0].toIntOrNull() ?: return null
        val m = parts[1].toIntOrNull() ?: return null
        val d = parts[2].toIntOrNull() ?: return null
        val cal = Calendar.getInstance(LISBON_TZ).apply {
            isLenient = false
            set(Calendar.YEAR, y)
            set(Calendar.MONTH, m - 1)
            set(Calendar.DAY_OF_MONTH, d)
            set(Calendar.HOUR_OF_DAY, hour.coerceIn(0, 23))
            set(Calendar.MINUTE, minute.coerceIn(0, 59))
            set(Calendar.SECOND, 0)
            set(Calendar.MILLISECOND, 0)
            add(Calendar.DAY_OF_MONTH, daysOffset)
        }
        return try {
            cal.timeInMillis
        } catch (_: Exception) {
            null
        }
    }

    private fun formatIsoLisbon(cal: Calendar): String {
        val fmt = SimpleDateFormat("yyyy-MM-dd", Locale.US).apply {
            timeZone = LISBON_TZ
        }
        return fmt.format(cal.time)
    }

    private fun stableRequestCode(dedupKey: String): Int {
        val hash = abs(dedupKey.hashCode())
        return 10_000 + (hash % 800_000)
    }
}
