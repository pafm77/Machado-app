package com.example.util

import android.content.Context
import android.content.Intent
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Paint
import android.graphics.Typeface
import android.graphics.pdf.PdfDocument
import androidx.core.content.FileProvider
import com.example.data.BabyAppointment
import com.example.data.BabyExpense
import com.example.data.BabyMemory
import com.example.data.BigExpense
import com.example.data.ContractItem
import com.example.data.CoupleDate
import com.example.data.Goal
import com.example.data.GoalStatus
import com.example.data.HomeTask
import com.example.data.ImportantRecord
import com.example.data.ImportantRecordKind
import com.example.data.MaintenanceItem
import com.example.data.MonthlyReview
import com.example.data.MonthlySaving
import com.example.data.PtFormat
import com.example.data.Reminder
import java.io.File
import java.io.FileOutputStream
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
        monthlySavings: List<MonthlySaving> = emptyList(),
        importantRecords: List<ImportantRecord> = emptyList(),
        maintenanceItems: List<MaintenanceItem> = emptyList(),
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
        monthlySavings.sortedBy { it.yearMonth }.forEach { s ->
            sb.appendLine(
                listOf(
                    "Poupança Mensal",
                    "Poupado: ${PtFormat.eur(s.saved)} | Investido: ${PtFormat.eur(s.invested)} | Dívida: ${PtFormat.eur(s.debtPaid)}",
                    "Finanças",
                    s.yearMonth,
                    "%.2f".format(Locale.US, s.totalMonthly),
                    s.notes,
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
        importantRecords.forEach { rec ->
            sb.appendLine(
                listOf(
                    rec.recordKind.label,
                    rec.title,
                    rec.phone.ifBlank { rec.reference },
                    rec.expiryDate,
                    "",
                    rec.notes,
                ).joinToString(",", transform = ::esc),
            )
        }
        maintenanceItems.forEach { m ->
            sb.appendLine(
                listOf(
                    "Manutenção - ${m.maintenanceKind.label}",
                    m.title,
                    "",
                    m.dueDate,
                    "%.2f".format(Locale.US, m.estimatedCost),
                    (if (m.completed) "Concluída" else "Pendente") + " · " + m.notes,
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
        importantRecords: List<ImportantRecord> = emptyList(),
        maintenanceItems: List<MaintenanceItem> = emptyList(),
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
        importantRecords.filter {
            it.recordKind == ImportantRecordKind.DOCUMENTO && parseIsoDate(it.expiryDate) != null
        }.forEach {
            events.add(Triple(it.expiryDate, "Validade documento: ${it.title}", it.notes))
        }
        maintenanceItems.filter { !it.completed && parseIsoDate(it.dueDate) != null }.forEach {
            events.add(
                Triple(
                    it.dueDate,
                    "Manutenção (${it.maintenanceKind.label}): ${it.title}",
                    listOfNotNull(
                        if (it.estimatedCost > 0) PtFormat.eur(it.estimatedCost) else null,
                        it.notes.takeIf { n -> n.isNotBlank() },
                    ).joinToString(" · "),
                ),
            )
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

    /**
     * Generates a clean, neutral editorial A4 PDF summary of 2027 using native Android PdfDocument.
     */
    fun sharePdfRetrospective(
        context: Context,
        familyName: String,
        babyName: String,
        goals: List<Goal>,
        monthlySavings: List<MonthlySaving>,
        babyMemories: List<BabyMemory>,
        reviews: List<MonthlyReview>,
    ): Boolean = try {
        val pageWidth = 595 // A4 width in PostScript points (72 dpi)
        val pageHeight = 842
        val marginX = 48f
        val contentWidth = pageWidth - marginX * 2
        val maxY = pageHeight - 54f

        val pdf = PdfDocument()
        var pageNum = 1
        var page = pdf.startPage(PdfDocument.PageInfo.Builder(pageWidth, pageHeight, pageNum).create())
        var canvas: Canvas = page.canvas
        var y = 62f

        val bgPaint = Paint().apply { color = Color.rgb(20, 20, 20) } // #141414
        val titlePaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            color = Color.rgb(255, 255, 255) // #FFFFFF
            textSize = 24f
            typeface = Typeface.create(Typeface.SERIF, Typeface.BOLD)
        }
        val subtitlePaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            color = Color.rgb(163, 163, 163) // #A3A3A3
            textSize = 11f
            typeface = Typeface.create(Typeface.SANS_SERIF, Typeface.NORMAL)
        }
        val sectionPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            color = Color.rgb(255, 255, 255) // #FFFFFF
            textSize = 14f
            typeface = Typeface.create(Typeface.SERIF, Typeface.BOLD)
        }
        val bodyPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            color = Color.rgb(229, 229, 229) // #E5E5E5
            textSize = 10.5f
            typeface = Typeface.create(Typeface.SANS_SERIF, Typeface.NORMAL)
        }
        val boldBodyPaint = Paint(bodyPaint).apply {
            color = Color.rgb(255, 255, 255) // #FFFFFF
            typeface = Typeface.create(Typeface.SANS_SERIF, Typeface.BOLD)
        }
        val rulePaint = Paint().apply {
            color = Color.rgb(64, 64, 64) // #404040
            strokeWidth = 1f
        }

        fun paintPageBackground() {
            canvas.drawRect(0f, 0f, pageWidth.toFloat(), pageHeight.toFloat(), bgPaint)
        }

        fun startNewPage() {
            pdf.finishPage(page)
            pageNum += 1
            page = pdf.startPage(PdfDocument.PageInfo.Builder(pageWidth, pageHeight, pageNum).create())
            canvas = page.canvas
            paintPageBackground()
            y = 54f
        }

        fun ensureSpace(needed: Float) {
            if (y + needed > maxY) startNewPage()
        }

        fun drawWrapped(text: String, paint: Paint, indent: Float = 0f, lineHeight: Float = 15f) {
            val maxW = contentWidth - indent
            val words = text.replace("\n", " \n ").split(" ").filter { it.isNotEmpty() }
            var line = StringBuilder()
            fun flush() {
                if (line.isEmpty()) return
                ensureSpace(lineHeight)
                canvas.drawText(line.toString(), marginX + indent, y, paint)
                y += lineHeight
                line = StringBuilder()
            }
            for (word in words) {
                if (word == "\n") {
                    flush()
                    continue
                }
                val candidate = if (line.isEmpty()) word else "$line $word"
                if (paint.measureText(candidate) <= maxW) {
                    line = StringBuilder(candidate)
                } else {
                    flush()
                    line = StringBuilder(word)
                }
            }
            flush()
        }

        fun drawSection(title: String) {
            ensureSpace(34f)
            y += 10f
            canvas.drawLine(marginX, y, pageWidth - marginX, y, rulePaint)
            y += 20f
            canvas.drawText(title, marginX, y, sectionPaint)
            y += 16f
        }

        paintPageBackground()
        canvas.drawText("Retrospetiva 2027", marginX, y, titlePaint)
        y += 18f
        val todayStr = SimpleDateFormat("d 'de' MMMM 'de' yyyy", Locale("pt", "PT")).format(Calendar.getInstance().time)
        canvas.drawText("$familyName · Machado's Family · Gerado em $todayStr", marginX, y, subtitlePaint)
        y += 14f

        // 1. Objetivos
        drawSection("1. Objetivos de 2027")
        val completed = goals.count { it.goalStatus == GoalStatus.COMPLETED }
        val active = goals.count { it.goalStatus == GoalStatus.ACTIVE }
        drawWrapped("Total: ${goals.size} objetivos ($completed concluídos · $active ativos)", boldBodyPaint)
        y += 4f
        if (goals.isEmpty()) {
            drawWrapped("Sem objetivos registados até ao momento.", subtitlePaint)
        } else {
            goals.sortedBy { it.goalArea.ordinal }.forEach { g ->
                drawWrapped(
                    "• [${g.goalArea.shortLabel}] ${g.title} — ${g.progressInt}% (${g.goalStatus.label})",
                    bodyPaint,
                    indent = 6f,
                )
            }
        }

        // 2. Poupança mensal real
        drawSection("2. Resumo financeiro (histórico mensal)")
        val totalSaved = monthlySavings.sumOf { it.saved }
        val totalInvested = monthlySavings.sumOf { it.invested }
        val totalDebt = monthlySavings.sumOf { it.debtPaid }
        drawWrapped(
            "Poupado: ${PtFormat.eur(totalSaved)}  ·  Investido: ${PtFormat.eur(totalInvested)}  ·  Dívida amortizada: ${PtFormat.eur(totalDebt)}",
            boldBodyPaint,
        )
        y += 4f
        if (monthlySavings.isEmpty()) {
            drawWrapped("Ainda sem registos mensais em Finanças → Mensal.", subtitlePaint)
        } else {
            monthlySavings.sortedBy { it.yearMonth }.forEach { s ->
                val notePart = if (s.notes.isNotBlank()) " · ${s.notes}" else ""
                drawWrapped(
                    "• ${PtFormat.formatYearMonthToPt(s.yearMonth)}: ${PtFormat.eur(s.totalMonthly)} (Poupança ${PtFormat.eur(s.saved)}, Inv. ${PtFormat.eur(s.invested)}, Dívida ${PtFormat.eur(s.debtPaid)})$notePart",
                    bodyPaint,
                    indent = 6f,
                )
            }
        }

        // 3. Memórias da bebé
        val babyHeading = babyName.takeIf { it.isNotBlank() } ?: "Bebé"
        drawSection("3. Marcos e memórias — $babyHeading")
        if (babyMemories.isEmpty()) {
            drawWrapped("Sem memórias registadas até ao momento.", subtitlePaint)
        } else {
            babyMemories.sortedWith(compareBy<BabyMemory> { it.year }.thenBy { it.month }).forEach { m ->
                drawWrapped("${PtFormat.monthName(m.month.toInt())} ${m.year}", boldBodyPaint, indent = 6f)
                drawWrapped(m.text, bodyPaint, indent = 14f)
                y += 4f
            }
        }

        // 4. Revisões mensais
        drawSection("4. Revisões mensais (5 minutos)")
        if (reviews.isEmpty()) {
            drawWrapped("Sem revisões mensais guardadas até ao momento.", subtitlePaint)
        } else {
            reviews.sortedBy { it.yearMonth }.forEach { r ->
                drawWrapped(PtFormat.formatYearMonthToPt(r.yearMonth), boldBodyPaint, indent = 6f)
                if (r.wentWell.isNotBlank()) drawWrapped("Correu bem: ${r.wentWell}", bodyPaint, indent = 14f)
                if (r.toAdjust.isNotBlank()) drawWrapped("A ajustar: ${r.toAdjust}", bodyPaint, indent = 14f)
                y += 4f
            }
        }

        pdf.finishPage(page)

        val dir = File(context.cacheDir, "exports").apply { mkdirs() }
        val file = File(dir, "machados_family_retrospetiva_2027.pdf")
        FileOutputStream(file).use { out -> pdf.writeTo(out) }
        pdf.close()

        val uri = FileProvider.getUriForFile(context, "${context.packageName}.fileprovider", file)
        val intent = Intent(Intent.ACTION_SEND).apply {
            type = "application/pdf"
            putExtra(Intent.EXTRA_STREAM, uri)
            addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
        }
        context.startActivity(Intent.createChooser(intent, "Exportar Retrospetiva 2027 (PDF)"))
        true
    } catch (_: Exception) {
        false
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
