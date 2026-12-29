package com.example.util

import android.content.Context
import android.content.Intent
import androidx.core.content.FileProvider
import com.example.data.BabyAppointment
import com.example.data.BabyExpense
import com.example.data.BabyMemory
import com.example.data.BigExpense
import com.example.data.ContractItem
import com.example.data.CoupleDate
import com.example.data.Goal
import com.example.data.HomeTask
import com.example.data.MonthlyReview
import com.example.data.PtFormat
import com.example.data.Reminder
import java.io.File
import java.text.SimpleDateFormat
import java.util.Calendar
import java.util.Locale
import java.util.UUID

object ExportHelper {

    fun shareCsvExport(
        context: Context,
        familyName: String,
        goals: List<Goal>,
        reminders: List<Reminder>,
        bigExpenses: List<BigExpense>,
        contracts: List<ContractItem>,
        babyAppointments: List<BabyAppointment>,
        babyMemories: List<BabyMemory>,
        babyExpenses: List<BabyExpense>,
        reviews: List<MonthlyReview>,
        homeTasks: List<HomeTask> = emptyList(),
        coupleDates: List<CoupleDate> = emptyList(),
    ): Boolean {
        val sb = StringBuilder()
        sb.appendLine("Secção,Título/Descrição,Categoria/Tipo,Data/Mês,Valor (€),Estado/Notas")

        fun esc(value: String): String =
            "\"" + value.replace("\"", "\"\"").replace("\n", " ") + "\""

        goals.forEach { g ->
            sb.appendLine(
                listOf(
                    "Objetivo",
                    g.title,
                    g.goalArea.label,
                    g.targetDate,
                    "%.2f".format(Locale.US, g.estimatedCost),
                    "${g.goalStatus.label} (${g.progressInt}%) · ${g.ownerRole.label} · ${g.firstStep}",
                ).joinToString(",", transform = ::esc),
            )
        }
        reminders.forEach { r ->
            sb.appendLine(
                listOf(
                    "Lembrete",
                    r.title,
                    r.ownerRole.label,
                    r.dueDate,
                    "",
                    if (r.done) "Concluído" else "Pendente",
                ).joinToString(",", transform = ::esc),
            )
        }
        bigExpenses.forEach { e ->
            sb.appendLine(
                listOf(
                    "Grande Despesa",
                    e.title,
                    e.category,
                    PtFormat.monthName(e.month.toInt()),
                    "%.2f".format(Locale.US, e.amount),
                    if (e.paid) "Pago" else "Previsto",
                ).joinToString(",", transform = ::esc),
            )
        }
        contracts.forEach { c ->
            sb.appendLine(
                listOf(
                    c.contractKind.label,
                    c.title,
                    c.cycle.label,
                    c.renewalDate,
                    "%.2f".format(Locale.US, c.cost),
                    c.notes,
                ).joinToString(",", transform = ::esc),
            )
        }
        babyAppointments.forEach { a ->
            sb.appendLine(
                listOf(
                    "Bebé - ${a.appointmentKind.label}",
                    a.title,
                    "",
                    a.date,
                    "",
                    (if (a.completed) "Concluído" else "Pendente") + " · " + a.notes,
                ).joinToString(",", transform = ::esc),
            )
        }
        babyMemories.forEach { m ->
            sb.appendLine(
                listOf(
                    "Bebé - Memória",
                    m.text,
                    "",
                    "${PtFormat.monthName(m.month.toInt())} ${m.year}",
                    "",
                    "",
                ).joinToString(",", transform = ::esc),
            )
        }
        babyExpenses.forEach { e ->
            sb.appendLine(
                listOf(
                    "Bebé - Despesa",
                    e.title,
                    "",
                    PtFormat.monthName(e.month.toInt()),
                    "%.2f".format(Locale.US, e.amount),
                    if (e.purchased) "Comprado" else "Previsto",
                ).joinToString(",", transform = ::esc),
            )
        }
        reviews.forEach { r ->
            sb.appendLine(
                listOf(
                    "Revisão Mensal",
                    "Correu bem: ${r.wentWell}",
                    "A ajustar: ${r.toAdjust}",
                    r.yearMonth,
                    "",
                    "",
                ).joinToString(",", transform = ::esc),
            )
        }
        homeTasks.forEach { t ->
            sb.appendLine(
                listOf(
                    "Tarefa da Casa",
                    t.title,
                    "${t.taskFrequency.label} · ${t.ownerRole.label}",
                    t.room,
                    "",
                    if (t.done) "Concluída" else "Pendente",
                ).joinToString(",", transform = ::esc),
            )
        }
        coupleDates.forEach { d ->
            sb.appendLine(
                listOf(
                    "Agenda - ${d.dateKind.label}",
                    d.title,
                    d.who,
                    d.date,
                    "",
                    d.notes,
                ).joinToString(",", transform = ::esc),
            )
        }

        val slug = familyName.lowercase(Locale.ROOT)
            .replace(Regex("[^a-z0-9]+"), "_")
            .trim('_')
            .ifBlank { "machados_family" }
        return shareTextFile(
            context = context,
            fileName = "${slug}_dados_2027.csv",
            content = "\uFEFF" + sb.toString(),
            mimeType = "text/csv",
            chooserTitle = "Exportar dados (CSV)",
        )
    }

    fun shareIcsCalendar(
        context: Context,
        familyName: String,
        goals: List<Goal>,
        reminders: List<Reminder>,
        contracts: List<ContractItem>,
        babyAppointments: List<BabyAppointment>,
        coupleDates: List<CoupleDate> = emptyList(),
    ): Int {
        val events = mutableListOf<Triple<String, String, String>>()
        goals.filter { parseIsoDate(it.targetDate) != null }.forEach {
            events.add(Triple(it.targetDate, "Objetivo: ${it.title}", "${it.goalArea.label} · ${it.firstStep}"))
        }
        reminders.filter { !it.done && parseIsoDate(it.dueDate) != null }.forEach {
            events.add(Triple(it.dueDate, "Lembrete: ${it.title}", "Responsável: ${it.ownerRole.label}"))
        }
        contracts.filter { parseIsoDate(it.renewalDate) != null }.forEach {
            events.add(
                Triple(
                    it.renewalDate,
                    "Renovação ${it.contractKind.label}: ${it.title}",
                    "${PtFormat.eur(it.cost)} (${it.cycle.label})",
                ),
            )
        }
        babyAppointments.filter { !it.completed && parseIsoDate(it.date) != null }.forEach {
            events.add(Triple(it.date, "Bebé (${it.appointmentKind.label}): ${it.title}", it.notes))
        }
        coupleDates.filter { parseIsoDate(it.date) != null }.forEach {
            val detail = listOfNotNull(
                it.who.takeIf { w -> w.isNotBlank() },
                it.notes.takeIf { n -> n.isNotBlank() },
            ).joinToString(" · ")
            events.add(Triple(it.date, "${it.dateKind.label}: ${it.title}", detail))
        }
        if (events.isEmpty()) return 0

        val sb = StringBuilder()
        sb.appendLine("BEGIN:VCALENDAR")
        sb.appendLine("VERSION:2.0")
        sb.appendLine("PRODID:-//MachadosFamily//Planeamento Familiar 2027//PT")
        sb.appendLine("CALSCALE:GREGORIAN")
        sb.appendLine("X-WR-CALNAME:$familyName — Machado's Family")
        sb.appendLine("X-WR-TIMEZONE:Europe/Lisbon")

        val compactFmt = SimpleDateFormat("yyyyMMdd", Locale.US)
        events.forEach { (isoDate, summary, description) ->
            val cal = parseIsoDate(isoDate) ?: return@forEach
            val start = compactFmt.format(cal.time)
            cal.add(Calendar.DAY_OF_MONTH, 1)
            val end = compactFmt.format(cal.time)
            sb.appendLine("BEGIN:VEVENT")
            sb.appendLine("UID:${UUID.randomUUID()}@machadosfamily.local")
            sb.appendLine("DTSTART;VALUE=DATE:$start")
            sb.appendLine("DTEND;VALUE=DATE:$end")
            sb.appendLine("SUMMARY:${icsEscape(summary)}")
            if (description.isNotBlank()) sb.appendLine("DESCRIPTION:${icsEscape(description)}")
            sb.appendLine("END:VEVENT")
        }
        sb.appendLine("END:VCALENDAR")

        val ok = shareTextFile(
            context = context,
            fileName = "machados_family_datas_2027.ics",
            content = sb.toString(),
            mimeType = "text/calendar",
            chooserTitle = "Adicionar datas ao calendário (.ics)",
        )
        return if (ok) events.size else -1
    }

    private fun parseIsoDate(s: String): Calendar? = try {
        if (!Regex("^\\d{4}-\\d{2}-\\d{2}$").matches(s)) return null
        val fmt = SimpleDateFormat("yyyy-MM-dd", Locale.US).apply { isLenient = false }
        val date = fmt.parse(s) ?: return null
        Calendar.getInstance().apply { time = date }
    } catch (_: Exception) {
        null
    }

    private fun icsEscape(s: String): String =
        s.replace("\\", "\\\\")
            .replace("\n", "\\n")
            .replace(",", "\\,")
            .replace(";", "\\;")

    private fun shareTextFile(
        context: Context,
        fileName: String,
        content: String,
        mimeType: String,
        chooserTitle: String,
    ): Boolean = try {
        val dir = File(context.cacheDir, "exports").apply { mkdirs() }
        val file = File(dir, fileName)
        file.writeText(content, Charsets.UTF_8)
        val uri = FileProvider.getUriForFile(
            context,
            "${context.packageName}.fileprovider",
            file,
        )
        val intent = Intent(Intent.ACTION_SEND).apply {
            type = mimeType
            putExtra(Intent.EXTRA_STREAM, uri)
            addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
        }
        context.startActivity(Intent.createChooser(intent, chooserTitle))
        true
    } catch (_: Exception) {
        false
    }
}
