package com.example.ui.screens

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.Button
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.ModalBottomSheet
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.PathEffect
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import com.example.data.MonthlySaving
import com.example.data.PtFormat
import com.example.ui.components.EditorialCard
import com.example.ui.components.parseEuroInput
import kotlin.math.max

@Composable
internal fun MonthlySavingsChartCard(
    savings: List<MonthlySaving>,
    monthlyTarget: Double,
) {
    val mapByYm = remember(savings) { savings.associateBy { it.yearMonth.ifBlank { it.id } } }
    val values = remember(mapByYm) {
        (1..12).map { m ->
            val ym = "2027-%02d".format(m)
            mapByYm[ym]?.totalMonthly ?: 0.0
        }
    }
    val totalSaved = remember(savings) { savings.sumOf { it.saved } }
    val totalInvested = remember(savings) { savings.sumOf { it.invested } }
    val totalDebt = remember(savings) { savings.sumOf { it.debtPaid } }
    val maxVal = remember(values, monthlyTarget) {
        max(100.0, max(monthlyTarget * 1.15, values.maxOrNull() ?: 0.0))
    }

    val barPrimary = MaterialTheme.colorScheme.primary
    val barTrack = MaterialTheme.colorScheme.surfaceContainerHigh
    val targetLineColor = MaterialTheme.colorScheme.tertiary

    EditorialCard {
        Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Column {
                    Text("Evolução mensal 2027", style = MaterialTheme.typography.titleMedium)
                    Text(
                        text = if (monthlyTarget > 0) "Meta mensal: ${PtFormat.eur(monthlyTarget)}"
                        else "Total: poupança + investimento + dívida",
                        style = MaterialTheme.typography.bodySmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant,
                    )
                }
                Text(
                    text = PtFormat.eur(totalSaved + totalInvested + totalDebt),
                    style = MaterialTheme.typography.titleMedium,
                    color = MaterialTheme.colorScheme.primary,
                )
            }

            Canvas(
                modifier = Modifier
                    .fillMaxWidth()
                    .height(140.dp),
            ) {
                val count = 12
                val slotWidth = size.width / count
                val barWidth = (slotWidth * 0.56f).coerceAtLeast(8f)
                val topPad = 10f
                val chartHeight = (size.height - topPad).coerceAtLeast(1f)

                values.forEachIndexed { idx, v ->
                    val x = idx * slotWidth + (slotWidth - barWidth) / 2f
                    // Track bar
                    drawRoundRect(
                        color = barTrack,
                        topLeft = Offset(x, topPad),
                        size = Size(barWidth, chartHeight),
                        cornerRadius = CornerRadius(6f, 6f),
                    )
                    if (v > 0) {
                        val h = ((v / maxVal).coerceIn(0.0, 1.0) * chartHeight).toFloat()
                        drawRoundRect(
                            color = barPrimary,
                            topLeft = Offset(x, topPad + chartHeight - h),
                            size = Size(barWidth, h),
                            cornerRadius = CornerRadius(6f, 6f),
                        )
                    }
                }

                if (monthlyTarget > 0) {
                    val y = topPad + chartHeight - ((monthlyTarget / maxVal).coerceIn(0.0, 1.0) * chartHeight).toFloat()
                    drawLine(
                        color = targetLineColor,
                        start = Offset(0f, y),
                        end = Offset(size.width, y),
                        strokeWidth = 2.5f,
                        pathEffect = PathEffect.dashPathEffect(floatArrayOf(10f, 8f)),
                    )
                }
            }

            Row(modifier = Modifier.fillMaxWidth()) {
                (1..12).forEach { m ->
                    Text(
                        text = PtFormat.shortMonthName(m).take(1),
                        style = MaterialTheme.typography.labelSmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant,
                        textAlign = TextAlign.Center,
                        modifier = Modifier.weight(1f),
                    )
                }
            }

            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.spacedBy(8.dp),
            ) {
                MiniTotalChip("Poupado", PtFormat.eur(totalSaved), Modifier.weight(1f))
                MiniTotalChip("Investido", PtFormat.eur(totalInvested), Modifier.weight(1f))
                MiniTotalChip("Dívida", PtFormat.eur(totalDebt), Modifier.weight(1f))
            }
        }
    }
}

@Composable
private fun MiniTotalChip(label: String, value: String, modifier: Modifier = Modifier) {
    Surface(
        shape = RoundedCornerShape(12.dp),
        color = MaterialTheme.colorScheme.surfaceContainerLow,
        modifier = modifier,
    ) {
        Column(modifier = Modifier.padding(horizontal = 8.dp, vertical = 8.dp)) {
            Text(
                text = label,
                style = MaterialTheme.typography.labelSmall,
                color = MaterialTheme.colorScheme.onSurfaceVariant,
                maxLines = 1,
            )
            Text(
                text = value,
                style = MaterialTheme.typography.labelMedium,
                color = MaterialTheme.colorScheme.onBackground,
                maxLines = 1,
            )
        }
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
internal fun MonthlySavingSheet(
    yearMonth: String,
    initial: MonthlySaving?,
    onDismiss: () -> Unit,
    onSave: (saved: Double, invested: Double, debtPaid: Double, notes: String) -> Unit,
) {
    fun fmt(v: Double?) = if (v != null && v > 0) v.toString() else ""
    var savedText by remember(initial, yearMonth) { mutableStateOf(fmt(initial?.saved)) }
    var investedText by remember(initial, yearMonth) { mutableStateOf(fmt(initial?.invested)) }
    var debtText by remember(initial, yearMonth) { mutableStateOf(fmt(initial?.debtPaid)) }
    var notes by remember(initial, yearMonth) { mutableStateOf(initial?.notes.orEmpty()) }

    ModalBottomSheet(onDismissRequest = onDismiss) {
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .verticalScroll(rememberScrollState())
                .padding(horizontal = 24.dp)
                .padding(bottom = 32.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp),
        ) {
            Text(PtFormat.formatYearMonthToPt(yearMonth), style = MaterialTheme.typography.headlineSmall)
            Text(
                text = "Regista o valor real deste mês em euros.",
                style = MaterialTheme.typography.bodySmall,
                color = MaterialTheme.colorScheme.onSurfaceVariant,
            )
            OutlinedTextField(
                value = savedText,
                onValueChange = { savedText = it },
                label = { Text("Poupado (€)") },
                singleLine = true,
                keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Decimal),
                shape = RoundedCornerShape(16.dp),
                modifier = Modifier
                    .fillMaxWidth()
                    .testTag("monthly_saving_saved_input"),
            )
            OutlinedTextField(
                value = investedText,
                onValueChange = { investedText = it },
                label = { Text("Investido (€)") },
                singleLine = true,
                keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Decimal),
                shape = RoundedCornerShape(16.dp),
                modifier = Modifier.fillMaxWidth(),
            )
            OutlinedTextField(
                value = debtText,
                onValueChange = { debtText = it },
                label = { Text("Amortização de dívida (€)") },
                singleLine = true,
                keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Decimal),
                shape = RoundedCornerShape(16.dp),
                modifier = Modifier.fillMaxWidth(),
            )
            OutlinedTextField(
                value = notes,
                onValueChange = { notes = it },
                label = { Text("Nota do mês (opcional)") },
                placeholder = { Text("Ex.: Subsídio de férias, despesa imprevista...") },
                shape = RoundedCornerShape(16.dp),
                modifier = Modifier.fillMaxWidth(),
            )
            Spacer(modifier = Modifier.height(4.dp))
            Button(
                onClick = {
                    onSave(
                        parseEuroInput(savedText),
                        parseEuroInput(investedText),
                        parseEuroInput(debtText),
                        notes,
                    )
                },
                shape = RoundedCornerShape(28.dp),
                modifier = Modifier
                    .fillMaxWidth()
                    .height(54.dp)
                    .testTag("monthly_saving_save_button"),
            ) {
                Text("Guardar registo do mês")
            }
        }
    }
}
