package com.example.ui.screens

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.Delete
import androidx.compose.material.icons.rounded.Add
import androidx.compose.material.icons.rounded.Badge
import androidx.compose.material.icons.rounded.Build
import androidx.compose.material.icons.rounded.CheckCircle
import androidx.compose.material.icons.rounded.ChildCare
import androidx.compose.material.icons.rounded.Description
import androidx.compose.material.icons.rounded.EventAvailable
import androidx.compose.material.icons.rounded.Flag
import androidx.compose.material.icons.rounded.GroupAdd
import androidx.compose.material.icons.rounded.NotificationsNone
import androidx.compose.material.icons.rounded.RadioButtonUnchecked
import androidx.compose.material.icons.rounded.ShoppingBasket
import androidx.compose.material.icons.rounded.WbSunny
import androidx.compose.material3.Button
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.LinearProgressIndicator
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
import androidx.compose.ui.draw.clip
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.style.TextDecoration
import androidx.compose.ui.unit.dp
import com.example.data.BabyAppointment
import com.example.data.ContractItem
import com.example.data.CoupleDate
import com.example.data.Family
import com.example.data.Goal
import com.example.data.GoalStatus
import com.example.data.ImportantRecord
import com.example.data.ImportantRecordKind
import com.example.data.MaintenanceItem
import com.example.data.OwnerRole
import com.example.data.PtFormat
import com.example.data.Reminder
import com.example.ui.components.EditorialCard
import com.example.ui.components.EmptyStateCard
import com.example.ui.components.IsoDateField
import com.example.ui.components.OwnerRoleSelector
import com.example.ui.components.PillBadge
import com.example.ui.components.SectionHeader
import java.text.SimpleDateFormat
import java.util.Calendar
import java.util.Locale

@Composable
fun HojeScreen(
    family: Family,
    goals: List<Goal>,
    reminders: List<Reminder>,
    contracts: List<ContractItem>,
    babyAppointments: List<BabyAppointment>,
    coupleDates: List<CoupleDate>,
    importantRecords: List<ImportantRecord> = emptyList(),
    maintenanceItems: List<MaintenanceItem> = emptyList(),
    onToggleReminder: (Reminder) -> Unit,
    onDeleteReminder: (String) -> Unit,
    onAddReminder: (title: String, dueDate: String, owner: OwnerRole) -> Unit,
    onNavigateToObjectives: () -> Unit,
    onNavigateToSettings: () -> Unit,
    onOpenQuickAdd: () -> Unit,
) {
    var showReminderSheet by remember { mutableStateOf(false) }

    val todayText = remember {
        SimpleDateFormat("EEEE, d 'de' MMMM", Locale("pt", "PT")).format(Calendar.getInstance().time)
            .replaceFirstChar { it.titlecase(Locale("pt", "PT")) }
    }

    val yearProgress = remember {
        val cal = Calendar.getInstance()
        val year = cal.get(Calendar.YEAR)
        when {
            year < 2027 -> 0f
            year > 2027 -> 1f
            else -> cal.get(Calendar.DAY_OF_YEAR).toFloat() / cal.getActualMaximum(Calendar.DAY_OF_YEAR).toFloat()
        }
    }

    val activeGoals = remember(goals) { goals.filter { it.goalStatus == GoalStatus.ACTIVE } }
    val goalsAvg = remember(activeGoals) {
        if (activeGoals.isEmpty()) 0 else activeGoals.sumOf { it.progressInt } / activeGoals.size
    }
    val nextSteps = remember(activeGoals) {
        activeGoals.filter { it.firstStep.isNotBlank() }.take(3)
    }
    val pendingReminders = remember(reminders) { reminders.filter { !it.done } }
    val doneReminders = remember(reminders) { reminders.filter { it.done } }
    val upcomingBaby = remember(babyAppointments) {
        babyAppointments.filter { !it.completed }.sortedBy { it.date.ifBlank { "9999-12-31" } }.take(3)
    }
    val upcomingRenewals = remember(contracts) {
        contracts.filter { it.renewalDate.isNotBlank() }.sortedBy { it.renewalDate }.take(3)
    }
    val upcomingCoupleDates = remember(coupleDates) {
        coupleDates.sortedBy { it.date.ifBlank { "9999-12-31" } }.take(3)
    }
    val upcomingDocs = remember(importantRecords) {
        importantRecords.filter { it.recordKind == ImportantRecordKind.DOCUMENTO && it.expiryDate.isNotBlank() }
            .sortedBy { it.expiryDate }.take(2)
    }
    val upcomingMaintenance = remember(maintenanceItems) {
        maintenanceItems.filter { !it.completed && it.dueDate.isNotBlank() }
            .sortedBy { it.dueDate }.take(2)
    }

    LazyColumn(
        modifier = Modifier.fillMaxSize(),
        contentPadding = PaddingValues(start = 20.dp, end = 20.dp, top = 18.dp, bottom = 104.dp),
        verticalArrangement = Arrangement.spacedBy(18.dp),
    ) {
        item {
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .widthIn(max = 640.dp),
            ) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    Column(modifier = Modifier.weight(1f)) {
                        Text(
                            text = todayText,
                            style = MaterialTheme.typography.labelMedium,
                            color = MaterialTheme.colorScheme.primary,
                        )
                        Spacer(modifier = Modifier.height(2.dp))
                        Text(
                            text = "Olá, ${family.name}",
                            style = MaterialTheme.typography.displayMedium,
                            color = MaterialTheme.colorScheme.onBackground,
                        )
                    }
                    PillBadge(
                        text = if (family.memberUids.size == 2) "2 membros" else "1 de 2",
                        containerColor = if (family.memberUids.size == 2)
                            MaterialTheme.colorScheme.secondaryContainer
                        else MaterialTheme.colorScheme.tertiaryContainer,
                        contentColor = if (family.memberUids.size == 2)
                            MaterialTheme.colorScheme.onSecondaryContainer
                        else MaterialTheme.colorScheme.onTertiaryContainer,
                    )
                }
            }
        }

        // Gentle pairing banner if partner hasn't joined yet
        if (family.memberUids.size < 2) {
            item {
                EditorialCard(
                    containerColor = MaterialTheme.colorScheme.tertiaryContainer,
                    border = null,
                    onClick = onNavigateToSettings,
                ) {
                    Row(
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(14.dp),
                    ) {
                        Icon(
                            imageVector = Icons.Rounded.GroupAdd,
                            contentDescription = null,
                            tint = MaterialTheme.colorScheme.onTertiaryContainer,
                            modifier = Modifier.size(26.dp),
                        )
                        Column(modifier = Modifier.weight(1f)) {
                            Text(
                                text = "Convida a tua cara-metade",
                                style = MaterialTheme.typography.titleMedium,
                                color = MaterialTheme.colorScheme.onTertiaryContainer,
                            )
                            Text(
                                text = "Gera um código de uso único em Mais → Definições para partilharem tudo em tempo real.",
                                style = MaterialTheme.typography.bodySmall,
                                color = MaterialTheme.colorScheme.onTertiaryContainer.copy(alpha = 0.85f),
                            )
                        }
                    }
                }
            }
        }

        // Year 2027 Progress Hero Card
        item {
            EditorialCard(
                containerColor = MaterialTheme.colorScheme.primaryContainer.copy(alpha = 0.52f),
                border = BorderStroke(1.dp, MaterialTheme.colorScheme.primary.copy(alpha = 0.18f)),
            ) {
                Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically,
                    ) {
                        Row(
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(8.dp),
                        ) {
                            Icon(
                                imageVector = Icons.Rounded.WbSunny,
                                contentDescription = null,
                                tint = MaterialTheme.colorScheme.primary,
                                modifier = Modifier.size(20.dp),
                            )
                            Text(
                                text = "Progresso de 2027",
                                style = MaterialTheme.typography.titleMedium,
                                color = MaterialTheme.colorScheme.onBackground,
                            )
                        }
                        Text(
                            text = "${(yearProgress * 100).toInt()}%",
                            style = MaterialTheme.typography.headlineSmall,
                            color = MaterialTheme.colorScheme.primary,
                        )
                    }

                    LinearProgressIndicator(
                        progress = { yearProgress.coerceIn(0f, 1f) },
                        modifier = Modifier
                            .fillMaxWidth()
                            .height(10.dp)
                            .clip(RoundedCornerShape(8.dp)),
                        color = MaterialTheme.colorScheme.primary,
                        trackColor = MaterialTheme.colorScheme.surfaceContainerLowest.copy(alpha = 0.7f),
                    )

                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.spacedBy(12.dp),
                    ) {
                        Surface(
                            color = MaterialTheme.colorScheme.surfaceContainerLowest.copy(alpha = 0.78f),
                            shape = RoundedCornerShape(14.dp),
                            modifier = Modifier.weight(1f),
                        ) {
                            Column(modifier = Modifier.padding(12.dp)) {
                                Text(
                                    text = "${activeGoals.size}",
                                    style = MaterialTheme.typography.headlineSmall,
                                    color = MaterialTheme.colorScheme.onBackground,
                                )
                                Text(
                                    text = "Objetivos ativos",
                                    style = MaterialTheme.typography.labelSmall,
                                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                                )
                            }
                        }
                        Surface(
                            color = MaterialTheme.colorScheme.surfaceContainerLowest.copy(alpha = 0.78f),
                            shape = RoundedCornerShape(14.dp),
                            modifier = Modifier.weight(1f),
                        ) {
                            Column(modifier = Modifier.padding(12.dp)) {
                                Text(
                                    text = "$goalsAvg%",
                                    style = MaterialTheme.typography.headlineSmall,
                                    color = MaterialTheme.colorScheme.onBackground,
                                )
                                Text(
                                    text = "Média de avanço",
                                    style = MaterialTheme.typography.labelSmall,
                                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                                )
                            }
                        }
                        Surface(
                            color = MaterialTheme.colorScheme.surfaceContainerLowest.copy(alpha = 0.78f),
                            shape = RoundedCornerShape(14.dp),
                            modifier = Modifier.weight(1f),
                        ) {
                            Column(modifier = Modifier.padding(12.dp)) {
                                Text(
                                    text = "${pendingReminders.size}",
                                    style = MaterialTheme.typography.headlineSmall,
                                    color = MaterialTheme.colorScheme.onBackground,
                                )
                                Text(
                                    text = "Por fazer",
                                    style = MaterialTheme.typography.labelSmall,
                                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                                )
                            }
                        }
                    }
                }
            }
        }

        // Lembretes
        item {
            SectionHeader(
                title = "Lembretes",
                subtitle = "Registo rápido para não escapar nada",
                actionLabel = "+ Lembrete",
                onAction = { showReminderSheet = true },
            )
        }

        if (pendingReminders.isEmpty() && doneReminders.isEmpty()) {
            item {
                EmptyStateCard(
                    icon = Icons.Rounded.NotificationsNone,
                    title = "Sem lembretes pendentes",
                    description = "Usa o botão + para apontar qualquer tarefa, ideia ou compra em menos de 10 segundos.",
                    actionLabel = "Adicionar lembrete",
                    onAction = { showReminderSheet = true },
                )
            }
        } else {
            items(pendingReminders, key = { "rem_${it.id}" }) { item ->
                EditorialCard {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        verticalAlignment = Alignment.CenterVertically,
                    ) {
                        IconButton(onClick = { onToggleReminder(item) }) {
                            Icon(
                                imageVector = Icons.Rounded.RadioButtonUnchecked,
                                contentDescription = "Marcar como concluído",
                                tint = MaterialTheme.colorScheme.primary,
                            )
                        }
                        Column(modifier = Modifier.weight(1f)) {
                            Text(
                                text = item.title,
                                style = MaterialTheme.typography.titleSmall,
                                color = MaterialTheme.colorScheme.onBackground,
                            )
                            Spacer(modifier = Modifier.height(2.dp))
                            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                                Text(
                                    text = item.ownerRole.label,
                                    style = MaterialTheme.typography.labelSmall,
                                    color = MaterialTheme.colorScheme.primary,
                                )
                                if (item.dueDate.isNotBlank()) {
                                    Text(
                                        text = "· ${PtFormat.formatIsoToPt(item.dueDate)}",
                                        style = MaterialTheme.typography.labelSmall,
                                        color = MaterialTheme.colorScheme.onSurfaceVariant,
                                    )
                                }
                            }
                        }
                        IconButton(onClick = { onDeleteReminder(item.id) }) {
                            Icon(
                                imageVector = Icons.Outlined.Delete,
                                contentDescription = "Apagar lembrete",
                                tint = MaterialTheme.colorScheme.onSurfaceVariant,
                                modifier = Modifier.size(20.dp),
                            )
                        }
                    }
                }
            }

            if (doneReminders.isNotEmpty()) {
                items(doneReminders.take(3), key = { "rem_done_${it.id}" }) { item ->
                    Surface(
                        shape = RoundedCornerShape(18.dp),
                        color = MaterialTheme.colorScheme.surfaceContainerLow,
                        modifier = Modifier.fillMaxWidth(),
                    ) {
                        Row(
                            modifier = Modifier.padding(horizontal = 8.dp, vertical = 4.dp),
                            verticalAlignment = Alignment.CenterVertically,
                        ) {
                            IconButton(onClick = { onToggleReminder(item) }) {
                                Icon(
                                    imageVector = Icons.Rounded.CheckCircle,
                                    contentDescription = "Reabrir lembrete",
                                    tint = MaterialTheme.colorScheme.secondary,
                                )
                            }
                            Text(
                                text = item.title,
                                style = MaterialTheme.typography.bodyMedium,
                                textDecoration = TextDecoration.LineThrough,
                                color = MaterialTheme.colorScheme.onSurfaceVariant,
                                modifier = Modifier.weight(1f),
                            )
                            IconButton(onClick = { onDeleteReminder(item.id) }) {
                                Icon(
                                    imageVector = Icons.Outlined.Delete,
                                    contentDescription = "Apagar lembrete",
                                    tint = MaterialTheme.colorScheme.onSurfaceVariant,
                                    modifier = Modifier.size(18.dp),
                                )
                            }
                        }
                    }
                }
            }
        }

        // Próximos passos dos objetivos
        item {
            SectionHeader(
                title = "Próximos passos",
                subtitle = "O primeiro passo de cada objetivo ativo",
                actionLabel = "Ver objetivos",
                onAction = onNavigateToObjectives,
            )
        }

        if (nextSteps.isEmpty()) {
            item {
                EmptyStateCard(
                    icon = Icons.Rounded.Flag,
                    title = "Começa com calma",
                    description = "Escolhe apenas as áreas que fazem sentido para 2027 e define um primeiro passo pequeno.",
                    actionLabel = "Ir para Objetivos",
                    onAction = onNavigateToObjectives,
                )
            }
        } else {
            items(nextSteps, key = { "step_${it.id}" }) { goal ->
                EditorialCard(onClick = onNavigateToObjectives) {
                    Column(verticalArrangement = Arrangement.spacedBy(6.dp)) {
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.CenterVertically,
                        ) {
                            PillBadge(text = goal.goalArea.shortLabel)
                            Text(
                                text = "${goal.progressInt}%",
                                style = MaterialTheme.typography.labelMedium,
                                color = MaterialTheme.colorScheme.primary,
                            )
                        }
                        Text(
                            text = goal.title,
                            style = MaterialTheme.typography.titleMedium,
                            color = MaterialTheme.colorScheme.onBackground,
                        )
                        Text(
                            text = "→ ${goal.firstStep}",
                            style = MaterialTheme.typography.bodyMedium,
                            color = MaterialTheme.colorScheme.onSurfaceVariant,
                        )
                    }
                }
            }
        }

        // Agenda próxima (bebé + renovações + agenda do casal + docs + manutenção)
        if (upcomingBaby.isNotEmpty() || upcomingRenewals.isNotEmpty() || upcomingCoupleDates.isNotEmpty() || upcomingDocs.isNotEmpty() || upcomingMaintenance.isNotEmpty()) {
            item {
                SectionHeader(
                    title = "No horizonte",
                    subtitle = "Consultas, agenda, renovações, validades e manutenção",
                )
            }
            items(upcomingCoupleDates, key = { "up_d_${it.id}" }) { item ->
                EditorialCard(containerColor = MaterialTheme.colorScheme.surfaceContainerLow, border = null) {
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        Icon(
                            imageVector = Icons.Rounded.EventAvailable,
                            contentDescription = null,
                            tint = MaterialTheme.colorScheme.secondary,
                            modifier = Modifier.size(22.dp),
                        )
                        Spacer(modifier = Modifier.width(12.dp))
                        Column(modifier = Modifier.weight(1f)) {
                            Text(item.title, style = MaterialTheme.typography.titleSmall)
                            val detail = listOfNotNull(
                                item.dateKind.label,
                                item.date.takeIf { it.isNotBlank() }?.let { PtFormat.formatIsoToPt(it) },
                                item.who.takeIf { it.isNotBlank() },
                            ).joinToString(" · ")
                            Text(
                                text = detail,
                                style = MaterialTheme.typography.bodySmall,
                                color = MaterialTheme.colorScheme.onSurfaceVariant,
                            )
                        }
                    }
                }
            }
            items(upcomingBaby, key = { "up_b_${it.id}" }) { appt ->
                EditorialCard(containerColor = MaterialTheme.colorScheme.surfaceContainerLow, border = null) {
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        Icon(
                            imageVector = Icons.Rounded.ChildCare,
                            contentDescription = null,
                            tint = MaterialTheme.colorScheme.primary,
                            modifier = Modifier.size(22.dp),
                        )
                        Spacer(modifier = Modifier.width(12.dp))
                        Column(modifier = Modifier.weight(1f)) {
                            Text(appt.title, style = MaterialTheme.typography.titleSmall)
                            Text(
                                text = appt.appointmentKind.label + if (appt.date.isNotBlank()) " · ${PtFormat.formatIsoToPt(appt.date)}" else "",
                                style = MaterialTheme.typography.bodySmall,
                                color = MaterialTheme.colorScheme.onSurfaceVariant,
                            )
                        }
                    }
                }
            }
            items(upcomingDocs, key = { "up_doc_${it.id}" }) { doc ->
                EditorialCard(containerColor = MaterialTheme.colorScheme.surfaceContainerLow, border = null) {
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        Icon(
                            imageVector = Icons.Rounded.Badge,
                            contentDescription = null,
                            tint = MaterialTheme.colorScheme.primary,
                            modifier = Modifier.size(22.dp),
                        )
                        Spacer(modifier = Modifier.width(12.dp))
                        Column(modifier = Modifier.weight(1f)) {
                            Text(doc.title, style = MaterialTheme.typography.titleSmall)
                            Text(
                                text = "Validade: ${PtFormat.formatIsoToPt(doc.expiryDate)}",
                                style = MaterialTheme.typography.bodySmall,
                                color = MaterialTheme.colorScheme.onSurfaceVariant,
                            )
                        }
                    }
                }
            }
            items(upcomingMaintenance, key = { "up_mnt_${it.id}" }) { m ->
                EditorialCard(containerColor = MaterialTheme.colorScheme.surfaceContainerLow, border = null) {
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        Icon(
                            imageVector = Icons.Rounded.Build,
                            contentDescription = null,
                            tint = MaterialTheme.colorScheme.tertiary,
                            modifier = Modifier.size(22.dp),
                        )
                        Spacer(modifier = Modifier.width(12.dp))
                        Column(modifier = Modifier.weight(1f)) {
                            Text(m.title, style = MaterialTheme.typography.titleSmall)
                            Text(
                                text = "${m.maintenanceKind.label} · Prazo ${PtFormat.formatIsoToPt(m.dueDate)}",
                                style = MaterialTheme.typography.bodySmall,
                                color = MaterialTheme.colorScheme.onSurfaceVariant,
                            )
                        }
                        if (m.estimatedCost > 0) {
                            Text(
                                text = PtFormat.eur(m.estimatedCost),
                                style = MaterialTheme.typography.labelMedium,
                                color = MaterialTheme.colorScheme.onBackground,
                            )
                        }
                    }
                }
            }
            items(upcomingRenewals, key = { "up_c_${it.id}" }) { contract ->
                EditorialCard(containerColor = MaterialTheme.colorScheme.surfaceContainerLow, border = null) {
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        Icon(
                            imageVector = Icons.Rounded.Description,
                            contentDescription = null,
                            tint = MaterialTheme.colorScheme.tertiary,
                            modifier = Modifier.size(22.dp),
                        )
                        Spacer(modifier = Modifier.width(12.dp))
                        Column(modifier = Modifier.weight(1f)) {
                            Text(contract.title, style = MaterialTheme.typography.titleSmall)
                            Text(
                                text = "${contract.contractKind.label} · Renova em ${PtFormat.formatIsoToPt(contract.renewalDate)}",
                                style = MaterialTheme.typography.bodySmall,
                                color = MaterialTheme.colorScheme.onSurfaceVariant,
                            )
                        }
                        Text(
                            text = PtFormat.eur(contract.cost),
                            style = MaterialTheme.typography.labelMedium,
                            color = MaterialTheme.colorScheme.onBackground,
                        )
                    }
                }
            }
        }
    }

    if (showReminderSheet) {
        ReminderBottomSheet(
            onDismiss = { showReminderSheet = false },
            onSave = { title, date, owner ->
                onAddReminder(title, date, owner)
                showReminderSheet = false
            },
        )
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun ReminderBottomSheet(
    onDismiss: () -> Unit,
    onSave: (title: String, dueDate: String, owner: OwnerRole) -> Unit,
) {
    var title by remember { mutableStateOf("") }
    var dueDate by remember { mutableStateOf("") }
    var owner by remember { mutableStateOf(OwnerRole.AMBOS) }

    ModalBottomSheet(onDismissRequest = onDismiss) {
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .padding(horizontal = 24.dp)
                .padding(bottom = 32.dp),
            verticalArrangement = Arrangement.spacedBy(14.dp),
        ) {
            Text(
                text = "Novo lembrete",
                style = MaterialTheme.typography.headlineSmall,
            )
            OutlinedTextField(
                value = title,
                onValueChange = { title = it },
                label = { Text("O que precisa de ser feito?") },
                placeholder = { Text("Ex.: Ligar para marcar consulta") },
                singleLine = true,
                shape = RoundedCornerShape(16.dp),
                modifier = Modifier.fillMaxWidth().testTag("reminder_title_input"),
            )
            IsoDateField(
                label = "Data",
                value = dueDate,
                onDateSelected = { dueDate = it },
            )
            Text("Responsável", style = MaterialTheme.typography.labelMedium)
            OwnerRoleSelector(selected = owner, onSelect = { owner = it })
            Button(
                onClick = { onSave(title, dueDate, owner) },
                enabled = title.isNotBlank(),
                shape = RoundedCornerShape(28.dp),
                modifier = Modifier
                    .fillMaxWidth()
                    .height(54.dp)
                    .testTag("reminder_save_button"),
            ) {
                Text("Guardar lembrete")
            }
        }
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun QuickAddMenuSheet(
    onDismiss: () -> Unit,
    onPickReminder: () -> Unit,
    onPickGoal: () -> Unit,
    onPickExpense: () -> Unit,
    onPickBabyAppointment: () -> Unit,
    onPickShopping: () -> Unit,
) {
    ModalBottomSheet(onDismissRequest = onDismiss) {
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .padding(horizontal = 24.dp)
                .padding(bottom = 32.dp),
            verticalArrangement = Arrangement.spacedBy(10.dp),
        ) {
            Text(
                text = "Registo rápido",
                style = MaterialTheme.typography.headlineSmall,
            )
            Text(
                text = "Adiciona em menos de 10 segundos",
                style = MaterialTheme.typography.bodySmall,
                color = MaterialTheme.colorScheme.onSurfaceVariant,
            )
            Spacer(modifier = Modifier.height(4.dp))
            QuickAddRow(Icons.Rounded.NotificationsNone, "Lembrete ou próximo passo", onPickReminder)
            QuickAddRow(Icons.Rounded.Flag, "Novo objetivo de 2027", onPickGoal)
            QuickAddRow(Icons.Rounded.Description, "Grande despesa prevista (€)", onPickExpense)
            QuickAddRow(Icons.Rounded.ChildCare, "Consulta ou vacina da bebé", onPickBabyAppointment)
            QuickAddRow(Icons.Rounded.ShoppingBasket, "Artigo na lista de compras", onPickShopping)
        }
    }
}

@Composable
private fun QuickAddRow(
    icon: androidx.compose.ui.graphics.vector.ImageVector,
    label: String,
    onClick: () -> Unit,
) {
    Surface(
        onClick = onClick,
        shape = RoundedCornerShape(18.dp),
        color = MaterialTheme.colorScheme.surfaceContainerLow,
        modifier = Modifier.fillMaxWidth(),
    ) {
        Row(
            modifier = Modifier.padding(horizontal = 16.dp, vertical = 14.dp),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(14.dp),
        ) {
            Icon(
                imageVector = icon,
                contentDescription = null,
                tint = MaterialTheme.colorScheme.primary,
                modifier = Modifier.size(22.dp),
            )
            Text(
                text = label,
                style = MaterialTheme.typography.titleSmall,
                color = MaterialTheme.colorScheme.onBackground,
                modifier = Modifier.weight(1f),
            )
            Icon(
                imageVector = Icons.Rounded.Add,
                contentDescription = null,
                tint = MaterialTheme.colorScheme.onSurfaceVariant,
                modifier = Modifier.size(20.dp),
            )
        }
    }
}
