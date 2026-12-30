package com.example.ui.screens

import android.Manifest
import android.os.Build
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.horizontalScroll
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
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.Delete
import androidx.compose.material.icons.rounded.Add
import androidx.compose.material.icons.rounded.CheckCircle
import androidx.compose.material.icons.rounded.CleaningServices
import androidx.compose.material.icons.rounded.EventAvailable
import androidx.compose.material.icons.rounded.NotificationsActive
import androidx.compose.material.icons.rounded.RadioButtonUnchecked
import androidx.compose.material.icons.rounded.Remove
import androidx.compose.material3.Button
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.FilterChip
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.ModalBottomSheet
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Surface
import androidx.compose.material3.Switch
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.style.TextDecoration
import androidx.compose.ui.unit.dp
import com.example.data.CoupleDate
import com.example.data.CoupleDateKind
import com.example.data.HomeTask
import com.example.data.NotificationSettings
import com.example.data.OwnerRole
import com.example.data.PtFormat
import com.example.data.TaskFrequency
import com.example.notifications.ReminderNotificationScheduler
import com.example.ui.components.EditorialCard
import com.example.ui.components.EmptyStateCard
import com.example.ui.components.IsoDateField
import com.example.ui.components.OwnerRoleSelector
import com.example.ui.components.PillBadge
import com.example.ui.components.SectionHeader

@Composable
internal fun HomeTasksView(
    tasks: List<HomeTask>,
    onBack: () -> Unit,
    onSaveTask: (existingId: String?, title: String, frequency: TaskFrequency, owner: OwnerRole, room: String, done: Boolean) -> Unit,
    onToggleTask: (HomeTask) -> Unit,
    onResetDoneTasks: () -> Unit,
    onDeleteTask: (String) -> Unit,
) {
    var selectedFrequency by remember { mutableStateOf<TaskFrequency?>(null) }
    var showSheet by remember { mutableStateOf(false) }
    var editingTask by remember { mutableStateOf<HomeTask?>(null) }

    val filtered = remember(tasks, selectedFrequency) {
        tasks.filter { selectedFrequency == null || it.taskFrequency == selectedFrequency }
            .sortedWith(compareBy<HomeTask> { it.done }.thenBy { it.taskFrequency.ordinal }.thenBy { it.title })
    }
    val doneCount = remember(tasks) { tasks.count { it.done } }

    LazyColumn(
        modifier = Modifier.fillMaxSize(),
        contentPadding = PaddingValues(start = 16.dp, end = 16.dp, top = 12.dp, bottom = 104.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp),
    ) {
        item {
            SubpageHeader(
                title = "Tarefas da casa",
                subtitle = "Rotinas semanais e manutenção partilhadas",
                onBack = onBack,
            )
        }
        item {
            SectionHeader(
                title = if (tasks.isEmpty()) "Rotina da casa" else "${tasks.count { !it.done }} pendentes",
                actionLabel = "+ Nova tarefa",
                onAction = {
                    editingTask = null
                    showSheet = true
                },
            )
        }
        item {
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .horizontalScroll(rememberScrollState()),
                horizontalArrangement = Arrangement.spacedBy(8.dp),
            ) {
                FilterChip(
                    selected = selectedFrequency == null,
                    onClick = { selectedFrequency = null },
                    label = { Text("Todas") },
                )
                TaskFrequency.entries.forEach { freq ->
                    FilterChip(
                        selected = selectedFrequency == freq,
                        onClick = { selectedFrequency = freq },
                        label = { Text(freq.label) },
                    )
                }
            }
        }
        if (doneCount > 0) {
            item {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.End,
                ) {
                    TextButton(
                        onClick = onResetDoneTasks,
                        modifier = Modifier.testTag("home_tasks_reset_button"),
                    ) {
                        Text("Repor $doneCount concluídas")
                    }
                }
            }
        }
        if (filtered.isEmpty()) {
            item {
                EmptyStateCard(
                    icon = Icons.Rounded.CleaningServices,
                    title = "Sem tarefas nesta vista",
                    description = "Organiza limpezas, roupa, compras ou manutenção doméstica dividindo quem faz o quê.",
                    actionLabel = "Adicionar tarefa",
                    onAction = {
                        editingTask = null
                        showSheet = true
                    },
                )
            }
        } else {
            items(filtered, key = { it.id }) { task ->
                EditorialCard(
                    onClick = {
                        editingTask = task
                        showSheet = true
                    },
                    containerColor = if (task.done) MaterialTheme.colorScheme.surfaceContainerLow
                    else MaterialTheme.colorScheme.surfaceContainerLowest,
                ) {
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        IconButton(onClick = { onToggleTask(task) }) {
                            Icon(
                                imageVector = if (task.done) Icons.Rounded.CheckCircle else Icons.Rounded.RadioButtonUnchecked,
                                contentDescription = if (task.done) "Concluída" else "Marcar concluída",
                                tint = if (task.done) MaterialTheme.colorScheme.secondary else MaterialTheme.colorScheme.primary,
                            )
                        }
                        Column(
                            modifier = Modifier.weight(1f),
                            verticalArrangement = Arrangement.spacedBy(4.dp),
                        ) {
                            Text(
                                text = task.title,
                                style = MaterialTheme.typography.titleSmall,
                                textDecoration = if (task.done) TextDecoration.LineThrough else TextDecoration.None,
                                color = if (task.done) MaterialTheme.colorScheme.onSurfaceVariant
                                else MaterialTheme.colorScheme.onBackground,
                            )
                            Row(
                                horizontalArrangement = Arrangement.spacedBy(6.dp),
                                verticalAlignment = Alignment.CenterVertically,
                            ) {
                                PillBadge(text = task.taskFrequency.label)
                                PillBadge(
                                    text = task.ownerRole.label,
                                    containerColor = MaterialTheme.colorScheme.secondaryContainer,
                                    contentColor = MaterialTheme.colorScheme.onSecondaryContainer,
                                )
                                if (task.room.isNotBlank()) {
                                    Text(
                                        text = task.room,
                                        style = MaterialTheme.typography.labelSmall,
                                        color = MaterialTheme.colorScheme.onSurfaceVariant,
                                    )
                                }
                            }
                        }
                    }
                }
            }
        }
    }

    if (showSheet) {
        HomeTaskSheet(
            initial = editingTask,
            onDismiss = { showSheet = false },
            onDelete = editingTask?.let { t ->
                {
                    onDeleteTask(t.id)
                    showSheet = false
                }
            },
            onSave = { title, freq, owner, room, done ->
                onSaveTask(editingTask?.id, title, freq, owner, room, done)
                showSheet = false
            },
        )
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
private fun HomeTaskSheet(
    initial: HomeTask?,
    onDismiss: () -> Unit,
    onDelete: (() -> Unit)?,
    onSave: (String, TaskFrequency, OwnerRole, String, Boolean) -> Unit,
) {
    var title by remember(initial) { mutableStateOf(initial?.title.orEmpty()) }
    var frequency by remember(initial) { mutableStateOf(initial?.taskFrequency ?: TaskFrequency.SEMANAL) }
    var owner by remember(initial) { mutableStateOf(initial?.ownerRole ?: OwnerRole.AMBOS) }
    var room by remember(initial) { mutableStateOf(initial?.room.orEmpty()) }
    var done by remember(initial) { mutableStateOf(initial?.done ?: false) }

    ModalBottomSheet(onDismissRequest = onDismiss) {
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .verticalScroll(rememberScrollState())
                .padding(horizontal = 24.dp)
                .padding(bottom = 32.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp),
        ) {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Text(
                    if (initial == null) "Nova tarefa da casa" else "Editar tarefa",
                    style = MaterialTheme.typography.headlineSmall,
                )
                if (onDelete != null) {
                    IconButton(onClick = onDelete) {
                        Icon(
                            Icons.Outlined.Delete,
                            contentDescription = "Apagar tarefa",
                            tint = MaterialTheme.colorScheme.error,
                        )
                    }
                }
            }
            OutlinedTextField(
                value = title,
                onValueChange = { title = it },
                label = { Text("Tarefa") },
                placeholder = { Text("Ex.: Aspirar a casa, lavar roupa, mudar lençóis") },
                singleLine = true,
                shape = RoundedCornerShape(16.dp),
                modifier = Modifier
                    .fillMaxWidth()
                    .testTag("home_task_title_input"),
            )
            Text("Frequência", style = MaterialTheme.typography.labelMedium)
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .horizontalScroll(rememberScrollState()),
                horizontalArrangement = Arrangement.spacedBy(8.dp),
            ) {
                TaskFrequency.entries.forEach { freq ->
                    FilterChip(
                        selected = frequency == freq,
                        onClick = { frequency = freq },
                        label = { Text(freq.label) },
                    )
                }
            }
            Text("Responsável", style = MaterialTheme.typography.labelMedium)
            OwnerRoleSelector(selected = owner, onSelect = { owner = it })
            OutlinedTextField(
                value = room,
                onValueChange = { room = it },
                label = { Text("Divisão ou nota (opcional)") },
                placeholder = { Text("Ex.: Cozinha, Quarto, Casa de banho") },
                singleLine = true,
                shape = RoundedCornerShape(16.dp),
                modifier = Modifier.fillMaxWidth(),
            )
            Button(
                onClick = { onSave(title, frequency, owner, room, done) },
                enabled = title.isNotBlank(),
                shape = RoundedCornerShape(28.dp),
                modifier = Modifier
                    .fillMaxWidth()
                    .height(54.dp)
                    .testTag("home_task_save_button"),
            ) {
                Text("Guardar tarefa")
            }
        }
    }
}

@Composable
internal fun CoupleDatesView(
    dates: List<CoupleDate>,
    onBack: () -> Unit,
    onSaveDate: (existingId: String?, title: String, kind: CoupleDateKind, date: String, who: String, notes: String) -> Unit,
    onDeleteDate: (String) -> Unit,
) {
    var selectedKind by remember { mutableStateOf<CoupleDateKind?>(null) }
    var showSheet by remember { mutableStateOf(false) }
    var editingDate by remember { mutableStateOf<CoupleDate?>(null) }

    val filtered = remember(dates, selectedKind) {
        dates.filter { selectedKind == null || it.dateKind == selectedKind }
            .sortedBy { it.date.ifBlank { "9999-12-31" } }
    }

    LazyColumn(
        modifier = Modifier.fillMaxSize(),
        contentPadding = PaddingValues(start = 16.dp, end = 16.dp, top = 12.dp, bottom = 104.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp),
    ) {
        item {
            SubpageHeader(
                title = "Agenda e rede de apoio",
                subtitle = "Folgas, férias, quem fica com a bebé e tempo a dois",
                onBack = onBack,
            )
        }
        item {
            SectionHeader(
                title = if (dates.isEmpty()) "Datas marcadas" else "${dates.size} registos",
                actionLabel = "+ Nova data",
                onAction = {
                    editingDate = null
                    showSheet = true
                },
            )
        }
        item {
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .horizontalScroll(rememberScrollState()),
                horizontalArrangement = Arrangement.spacedBy(8.dp),
            ) {
                FilterChip(
                    selected = selectedKind == null,
                    onClick = { selectedKind = null },
                    label = { Text("Todas") },
                )
                CoupleDateKind.entries.forEach { k ->
                    FilterChip(
                        selected = selectedKind == k,
                        onClick = { selectedKind = k },
                        label = { Text(k.label) },
                    )
                }
            }
        }
        if (filtered.isEmpty()) {
            item {
                EmptyStateCard(
                    icon = Icons.Rounded.EventAvailable,
                    title = "Sem datas nesta categoria",
                    description = "Regista férias, folgas, jantares a dois e quando os avós ou família podem ficar com a bebé.",
                    actionLabel = "Marcar data",
                    onAction = {
                        editingDate = null
                        showSheet = true
                    },
                )
            }
        } else {
            items(filtered, key = { it.id }) { item ->
                EditorialCard(
                    onClick = {
                        editingDate = item
                        showSheet = true
                    },
                ) {
                    Column(verticalArrangement = Arrangement.spacedBy(6.dp)) {
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.CenterVertically,
                        ) {
                            PillBadge(text = item.dateKind.label)
                            if (item.date.isNotBlank()) {
                                Text(
                                    text = PtFormat.formatIsoToPt(item.date),
                                    style = MaterialTheme.typography.labelMedium,
                                    color = MaterialTheme.colorScheme.primary,
                                )
                            }
                        }
                        Text(item.title, style = MaterialTheme.typography.titleMedium)
                        if (item.who.isNotBlank()) {
                            Text(
                                text = "Com / Apoio: ${item.who}",
                                style = MaterialTheme.typography.bodySmall,
                                color = MaterialTheme.colorScheme.onSurfaceVariant,
                            )
                        }
                        if (item.notes.isNotBlank()) {
                            Text(
                                text = item.notes,
                                style = MaterialTheme.typography.bodySmall,
                                color = MaterialTheme.colorScheme.onSurfaceVariant,
                            )
                        }
                    }
                }
            }
        }
    }

    if (showSheet) {
        CoupleDateSheet(
            initial = editingDate,
            onDismiss = { showSheet = false },
            onDelete = editingDate?.let { d ->
                {
                    onDeleteDate(d.id)
                    showSheet = false
                }
            },
            onSave = { title, kind, date, who, notes ->
                onSaveDate(editingDate?.id, title, kind, date, who, notes)
                showSheet = false
            },
        )
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
private fun CoupleDateSheet(
    initial: CoupleDate?,
    onDismiss: () -> Unit,
    onDelete: (() -> Unit)?,
    onSave: (String, CoupleDateKind, String, String, String) -> Unit,
) {
    var title by remember(initial) { mutableStateOf(initial?.title.orEmpty()) }
    var kind by remember(initial) { mutableStateOf(initial?.dateKind ?: CoupleDateKind.A_DOIS) }
    var date by remember(initial) { mutableStateOf(initial?.date.orEmpty()) }
    var who by remember(initial) { mutableStateOf(initial?.who.orEmpty()) }
    var notes by remember(initial) { mutableStateOf(initial?.notes.orEmpty()) }

    ModalBottomSheet(onDismissRequest = onDismiss) {
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .verticalScroll(rememberScrollState())
                .padding(horizontal = 24.dp)
                .padding(bottom = 32.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp),
        ) {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Text(
                    if (initial == null) "Nova data na agenda" else "Editar data",
                    style = MaterialTheme.typography.headlineSmall,
                )
                if (onDelete != null) {
                    IconButton(onClick = onDelete) {
                        Icon(
                            Icons.Outlined.Delete,
                            contentDescription = "Apagar data",
                            tint = MaterialTheme.colorScheme.error,
                        )
                    }
                }
            }
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .horizontalScroll(rememberScrollState()),
                horizontalArrangement = Arrangement.spacedBy(8.dp),
            ) {
                CoupleDateKind.entries.forEach { k ->
                    FilterChip(
                        selected = kind == k,
                        onClick = { kind = k },
                        label = { Text(k.label) },
                    )
                }
            }
            OutlinedTextField(
                value = title,
                onValueChange = { title = it },
                label = { Text("Título") },
                placeholder = { Text("Ex.: Jantar a dois, Férias de verão, Avós ficam com a bebé") },
                singleLine = true,
                shape = RoundedCornerShape(16.dp),
                modifier = Modifier
                    .fillMaxWidth()
                    .testTag("couple_date_title_input"),
            )
            IsoDateField(
                label = "Data",
                value = date,
                onDateSelected = { date = it },
            )
            OutlinedTextField(
                value = who,
                onValueChange = { who = it },
                label = { Text("Quem apoia / quem está de folga (opcional)") },
                placeholder = { Text("Ex.: Avó Maria, Ambos") },
                singleLine = true,
                shape = RoundedCornerShape(16.dp),
                modifier = Modifier.fillMaxWidth(),
            )
            OutlinedTextField(
                value = notes,
                onValueChange = { notes = it },
                label = { Text("Notas (opcional)") },
                shape = RoundedCornerShape(16.dp),
                modifier = Modifier.fillMaxWidth(),
            )
            Button(
                onClick = { onSave(title, kind, date, who, notes) },
                enabled = title.isNotBlank(),
                shape = RoundedCornerShape(28.dp),
                modifier = Modifier
                    .fillMaxWidth()
                    .height(54.dp)
                    .testTag("couple_date_save_button"),
            ) {
                Text("Guardar na agenda")
            }
        }
    }
}

@Composable
internal fun NotificationSettingsCard(
    settings: NotificationSettings,
    onUpdateSettings: ((NotificationSettings) -> NotificationSettings) -> Unit,
    onTestNotification: () -> Unit,
    onShowMessage: (String) -> Unit,
) {
    val context = LocalContext.current
    var pendingAction by remember { mutableStateOf<String?>(null) }

    val permissionLauncher = rememberLauncherForActivityResult(
        contract = ActivityResultContracts.RequestPermission(),
    ) { granted ->
        if (granted) {
            when (pendingAction) {
                "enable" -> {
                    onUpdateSettings { it.copy(enabled = true) }
                    onShowMessage("Notificações ativadas (fuso Europe/Lisbon).")
                }
                "test" -> onTestNotification()
            }
        } else {
            onShowMessage("Permissão de notificações recusada nas definições do Android.")
        }
        pendingAction = null
    }

    fun requestOrRun(actionKey: String, block: () -> Unit) {
        if (ReminderNotificationScheduler.hasNotificationPermission(context)) {
            block()
        } else if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            pendingAction = actionKey
            permissionLauncher.launch(Manifest.permission.POST_NOTIFICATIONS)
        } else {
            block()
        }
    }

    fun adjustMinutes(deltaMinutes: Int) {
        onUpdateSettings { s ->
            val total = ((s.hour * 60 + s.minute + deltaMinutes) % (24 * 60) + (24 * 60)) % (24 * 60)
            s.copy(hour = total / 60, minute = total % 60)
        }
    }

    EditorialCard {
        Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
            Row(
                modifier = Modifier.fillMaxWidth(),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.SpaceBetween,
            ) {
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(10.dp),
                    modifier = Modifier.weight(1f),
                ) {
                    Icon(
                        imageVector = Icons.Rounded.NotificationsActive,
                        contentDescription = null,
                        tint = MaterialTheme.colorScheme.primary,
                    )
                    Column {
                        Text("Notificações agendadas", style = MaterialTheme.typography.titleMedium)
                        Text(
                            text = if (settings.enabled) {
                                "${settings.scheduledCount} lembretes agendados · Europe/Lisbon"
                            } else {
                                "Desativadas · ativa para receberes avisos sem duplicação"
                            },
                            style = MaterialTheme.typography.bodySmall,
                            color = MaterialTheme.colorScheme.onSurfaceVariant,
                        )
                    }
                }
                Switch(
                    checked = settings.enabled,
                    onCheckedChange = { wantEnabled ->
                        if (wantEnabled) {
                            requestOrRun("enable") {
                                onUpdateSettings { it.copy(enabled = true) }
                            }
                        } else {
                            onUpdateSettings { it.copy(enabled = false) }
                        }
                    },
                    modifier = Modifier.testTag("notifications_enabled_switch"),
                )
            }

            // Horário Europe/Lisbon
            Surface(
                shape = RoundedCornerShape(16.dp),
                color = MaterialTheme.colorScheme.surfaceContainerLow,
                modifier = Modifier.fillMaxWidth(),
            ) {
                Column(
                    modifier = Modifier.padding(14.dp),
                    verticalArrangement = Arrangement.spacedBy(10.dp),
                ) {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically,
                    ) {
                        Column {
                            Text("Horário preferido", style = MaterialTheme.typography.labelMedium)
                            Text(
                                text = "Fuso Europe/Lisbon",
                                style = MaterialTheme.typography.labelSmall,
                                color = MaterialTheme.colorScheme.onSurfaceVariant,
                            )
                        }
                        Row(verticalAlignment = Alignment.CenterVertically) {
                            IconButton(onClick = { adjustMinutes(-15) }) {
                                Icon(Icons.Rounded.Remove, contentDescription = "Recuar 15 minutos")
                            }
                            Text(
                                text = settings.formattedTime,
                                style = MaterialTheme.typography.titleLarge,
                                color = MaterialTheme.colorScheme.primary,
                            )
                            IconButton(onClick = { adjustMinutes(15) }) {
                                Icon(Icons.Rounded.Add, contentDescription = "Avançar 15 minutos")
                            }
                        }
                    }

                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .horizontalScroll(rememberScrollState()),
                        horizontalArrangement = Arrangement.spacedBy(8.dp),
                    ) {
                        listOf(8 to 30, 9 to 0, 12 to 30, 19 to 0, 21 to 0).forEach { (h, m) ->
                            val label = "%02d:%02d".format(h, m)
                            FilterChip(
                                selected = settings.hour == h && settings.minute == m,
                                onClick = { onUpdateSettings { it.copy(hour = h, minute = m) } },
                                label = { Text(label) },
                            )
                        }
                    }
                }
            }

            // Categorias
            Column(verticalArrangement = Arrangement.spacedBy(6.dp)) {
                Text("Avisar sobre", style = MaterialTheme.typography.labelMedium)
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .horizontalScroll(rememberScrollState()),
                    horizontalArrangement = Arrangement.spacedBy(8.dp),
                ) {
                    FilterChip(
                        selected = settings.notifyDeadlines,
                        onClick = { onUpdateSettings { it.copy(notifyDeadlines = !it.notifyDeadlines) } },
                        label = { Text("Prazos") },
                    )
                    FilterChip(
                        selected = settings.notifyBaby,
                        onClick = { onUpdateSettings { it.copy(notifyBaby = !it.notifyBaby) } },
                        label = { Text("Bebé") },
                    )
                    FilterChip(
                        selected = settings.notifyRenewals,
                        onClick = { onUpdateSettings { it.copy(notifyRenewals = !it.notifyRenewals) } },
                        label = { Text("Renovações") },
                    )
                    FilterChip(
                        selected = settings.notifyCoupleDates,
                        onClick = { onUpdateSettings { it.copy(notifyCoupleDates = !it.notifyCoupleDates) } },
                        label = { Text("Agenda") },
                    )
                    FilterChip(
                        selected = settings.notifyDocuments,
                        onClick = { onUpdateSettings { it.copy(notifyDocuments = !it.notifyDocuments) } },
                        label = { Text("Documentos") },
                    )
                    FilterChip(
                        selected = settings.notifyMaintenance,
                        onClick = { onUpdateSettings { it.copy(notifyMaintenance = !it.notifyMaintenance) } },
                        label = { Text("Manutenção") },
                    )
                    FilterChip(
                        selected = settings.notifyMonthlyReview,
                        onClick = { onUpdateSettings { it.copy(notifyMonthlyReview = !it.notifyMonthlyReview) } },
                        label = { Text("Revisão mensal") },
                    )
                }
            }

            OutlinedButton(
                onClick = { requestOrRun("test", onTestNotification) },
                shape = RoundedCornerShape(24.dp),
                modifier = Modifier
                    .fillMaxWidth()
                    .height(48.dp)
                    .testTag("test_notification_button"),
            ) {
                Text("Testar notificação")
            }

            Text(
                text = "O conteúdo sensível fica oculto no ecrã bloqueado. A hora exata de entrega pode variar ligeiramente consoante a gestão de bateria do Android. As notificações pendentes são canceladas ao terminar sessão.",
                style = MaterialTheme.typography.bodySmall,
                color = MaterialTheme.colorScheme.onSurfaceVariant,
            )
        }
    }
}
