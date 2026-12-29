package com.example.ui.screens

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
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.Delete
import androidx.compose.material.icons.rounded.AutoAwesome
import androidx.compose.material.icons.rounded.Backpack
import androidx.compose.material.icons.rounded.CheckCircle
import androidx.compose.material.icons.rounded.ChildCare
import androidx.compose.material.icons.rounded.MedicalServices
import androidx.compose.material.icons.rounded.RadioButtonUnchecked
import androidx.compose.material.icons.rounded.ShoppingBag
import androidx.compose.material3.Button
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.FilterChip
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.ModalBottomSheet
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.SegmentedButton
import androidx.compose.material3.SegmentedButtonDefaults
import androidx.compose.material3.SingleChoiceSegmentedButtonRow
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.unit.dp
import com.example.data.AppointmentKind
import com.example.data.BabyAppointment
import com.example.data.BabyBagCategory
import com.example.data.BabyChecklistItem
import com.example.data.BabyExpense
import com.example.data.BabyMemory
import com.example.data.BabyProfile
import com.example.data.Family
import com.example.data.PtFormat
import com.example.ui.components.EditorialCard
import com.example.ui.components.EmptyStateCard
import com.example.ui.components.IsoDateField
import com.example.ui.components.PillBadge
import com.example.ui.components.SectionHeader
import com.example.ui.components.parseEuroInput

@Composable
fun BebeScreen(
    family: Family,
    appointments: List<BabyAppointment>,
    memories: List<BabyMemory>,
    expenses: List<BabyExpense>,
    profile: BabyProfile?,
    checklist: List<BabyChecklistItem>,
    onSaveAppointment: (existingId: String?, title: String, kind: AppointmentKind, date: String, notes: String, completed: Boolean) -> Unit,
    onToggleAppointment: (BabyAppointment) -> Unit,
    onDeleteAppointment: (String) -> Unit,
    onAddMemory: (month: Int, year: Int, text: String) -> Unit,
    onDeleteMemory: (String) -> Unit,
    onAddExpense: (title: String, month: Int, amount: Double) -> Unit,
    onToggleExpense: (BabyExpense) -> Unit,
    onDeleteExpense: (String) -> Unit,
    onSaveProfile: (exists: Boolean, clothingSize: String, diaperSize: String, introducedFoods: String, allergiesNotes: String) -> Unit,
    onAddChecklistItem: (title: String, category: BabyBagCategory) -> Unit,
    onToggleChecklistItem: (BabyChecklistItem) -> Unit,
    onResetChecklist: () -> Unit,
    onDeleteChecklistItem: (String) -> Unit,
) {
    var tab by remember { mutableIntStateOf(0) }
    var showApptSheet by remember { mutableStateOf(false) }
    var editingAppt by remember { mutableStateOf<BabyAppointment?>(null) }
    var showMemorySheet by remember { mutableStateOf(false) }
    var showExpenseSheet by remember { mutableStateOf(false) }
    var showProfileSheet by remember { mutableStateOf(false) }
    var selectedBagCategory by remember { mutableStateOf<BabyBagCategory?>(null) }

    val totalBabyExpenses = remember(expenses) { expenses.sumOf { it.amount } }
    val heading = family.babyName.takeIf { it.isNotBlank() } ?: "Bebé"

    LazyColumn(
        modifier = Modifier.fillMaxSize(),
        contentPadding = PaddingValues(start = 20.dp, end = 20.dp, top = 18.dp, bottom = 104.dp),
        verticalArrangement = Arrangement.spacedBy(16.dp),
    ) {
        item {
            Column {
                Text(
                    text = heading,
                    style = MaterialTheme.typography.displayMedium,
                    color = MaterialTheme.colorScheme.onBackground,
                )
                Text(
                    text = "Acompanhamento familiar introduzido por vocês",
                    style = MaterialTheme.typography.bodyMedium,
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                )
            }
        }

        item {
            SingleChoiceSegmentedButtonRow(modifier = Modifier.fillMaxWidth()) {
                val tabs = listOf("Saúde", "Memórias", "Despesas", "Mala")
                tabs.forEachIndexed { index, label ->
                    SegmentedButton(
                        selected = tab == index,
                        onClick = { tab = index },
                        shape = SegmentedButtonDefaults.itemShape(index = index, count = tabs.size),
                    ) {
                        Text(label, maxLines = 1)
                    }
                }
            }
        }

        when (tab) {
            0 -> {
                item {
                    SectionHeader(
                        title = "Consultas e vacinas",
                        subtitle = "Registem apenas o que vos for indicado",
                        actionLabel = "+ Marcar",
                        onAction = {
                            editingAppt = null
                            showApptSheet = true
                        },
                    )
                }
                if (appointments.isEmpty()) {
                    item {
                        EmptyStateCard(
                            icon = Icons.Rounded.MedicalServices,
                            title = "Sem marcações registadas",
                            description = "A app não gera calendários nem conselhos médicos. Adicionem aqui as consultas e vacinas marcadas por vocês.",
                            actionLabel = "Registar consulta ou vacina",
                            onAction = {
                                editingAppt = null
                                showApptSheet = true
                            },
                        )
                    }
                } else {
                    items(
                        appointments.sortedWith(compareBy<BabyAppointment> { it.completed }.thenBy { it.date.ifBlank { "9999-12-31" } }),
                        key = { it.id },
                    ) { appt ->
                        EditorialCard(onClick = {
                            editingAppt = appt
                            showApptSheet = true
                        }) {
                            Row(verticalAlignment = Alignment.CenterVertically) {
                                IconButton(onClick = { onToggleAppointment(appt) }) {
                                    Icon(
                                        imageVector = if (appt.completed) Icons.Rounded.CheckCircle
                                        else Icons.Rounded.RadioButtonUnchecked,
                                        contentDescription = if (appt.completed) "Concluído" else "Marcar como realizado",
                                        tint = if (appt.completed) MaterialTheme.colorScheme.secondary
                                        else MaterialTheme.colorScheme.primary,
                                    )
                                }
                                Column(modifier = Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(3.dp)) {
                                    PillBadge(text = appt.appointmentKind.label)
                                    Text(appt.title, style = MaterialTheme.typography.titleMedium)
                                    if (appt.date.isNotBlank()) {
                                        Text(
                                            PtFormat.formatIsoToPt(appt.date),
                                            style = MaterialTheme.typography.bodySmall,
                                            color = MaterialTheme.colorScheme.primary,
                                        )
                                    }
                                    if (appt.notes.isNotBlank()) {
                                        Text(
                                            appt.notes,
                                            style = MaterialTheme.typography.bodySmall,
                                            color = MaterialTheme.colorScheme.onSurfaceVariant,
                                        )
                                    }
                                }
                            }
                        }
                    }
                }
            }

            1 -> {
                item {
                    SectionHeader(
                        title = "Marcos e memórias",
                        subtitle = "Pequenas notas de cada mês para guardar",
                        actionLabel = "+ Nota",
                        onAction = { showMemorySheet = true },
                    )
                }
                if (memories.isEmpty()) {
                    item {
                        EmptyStateCard(
                            icon = Icons.Rounded.AutoAwesome,
                            title = "As primeiras memórias ficam aqui",
                            description = "Anota o primeiro sorriso, palavras, risos ou momentos do mês em texto simples.",
                            actionLabel = "Escrever memória",
                            onAction = { showMemorySheet = true },
                        )
                    }
                } else {
                    val sorted = memories.sortedWith(compareByDescending<BabyMemory> { it.year }.thenByDescending { it.month })
                    items(sorted, key = { it.id }) { mem ->
                        EditorialCard(
                            containerColor = MaterialTheme.colorScheme.primaryContainer.copy(alpha = 0.35f),
                            border = null,
                        ) {
                            Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                                Row(
                                    modifier = Modifier.fillMaxWidth(),
                                    horizontalArrangement = Arrangement.SpaceBetween,
                                    verticalAlignment = Alignment.CenterVertically,
                                ) {
                                    PillBadge(
                                        text = "${PtFormat.monthName(mem.month.toInt())} ${mem.year}",
                                        containerColor = MaterialTheme.colorScheme.surfaceContainerLowest,
                                        contentColor = MaterialTheme.colorScheme.primary,
                                    )
                                    IconButton(onClick = { onDeleteMemory(mem.id) }) {
                                        Icon(
                                            Icons.Outlined.Delete,
                                            contentDescription = "Apagar memória",
                                            tint = MaterialTheme.colorScheme.onSurfaceVariant,
                                            modifier = Modifier.size(18.dp),
                                        )
                                    }
                                }
                                Text(
                                    text = mem.text,
                                    style = MaterialTheme.typography.bodyLarge,
                                    color = MaterialTheme.colorScheme.onBackground,
                                )
                            }
                        }
                    }
                }
            }

            2 -> {
                item {
                    SectionHeader(
                        title = "Despesas previstas",
                        subtitle = "Total: ${PtFormat.eur(totalBabyExpenses)}",
                        actionLabel = "+ Item",
                        onAction = { showExpenseSheet = true },
                    )
                }
                if (expenses.isEmpty()) {
                    item {
                        EmptyStateCard(
                            icon = Icons.Rounded.ShoppingBag,
                            title = "Sem despesas previstas",
                            description = "Planeiem roupa, cadeira auto, creche, alimentação ou outros itens ao longo do ano.",
                            actionLabel = "Adicionar despesa",
                            onAction = { showExpenseSheet = true },
                        )
                    }
                } else {
                    items(expenses.sortedBy { it.month }, key = { it.id }) { exp ->
                        EditorialCard {
                            Row(verticalAlignment = Alignment.CenterVertically) {
                                IconButton(onClick = { onToggleExpense(exp) }) {
                                    Icon(
                                        imageVector = if (exp.purchased) Icons.Rounded.CheckCircle
                                        else Icons.Rounded.RadioButtonUnchecked,
                                        contentDescription = if (exp.purchased) "Comprado" else "Por comprar",
                                        tint = if (exp.purchased) MaterialTheme.colorScheme.secondary
                                        else MaterialTheme.colorScheme.primary,
                                    )
                                }
                                Column(modifier = Modifier.weight(1f)) {
                                    Text(exp.title, style = MaterialTheme.typography.titleSmall)
                                    Text(
                                        PtFormat.monthName(exp.month.toInt()),
                                        style = MaterialTheme.typography.bodySmall,
                                        color = MaterialTheme.colorScheme.onSurfaceVariant,
                                    )
                                }
                                Text(PtFormat.eur(exp.amount), style = MaterialTheme.typography.titleSmall)
                                IconButton(onClick = { onDeleteExpense(exp.id) }) {
                                    Icon(
                                        Icons.Outlined.Delete,
                                        contentDescription = "Apagar despesa",
                                        tint = MaterialTheme.colorScheme.onSurfaceVariant,
                                        modifier = Modifier.size(18.dp),
                                    )
                                }
                            }
                        }
                    }
                }
            }

            3 -> {
                item {
                    BabyProfileCard(
                        profile = profile,
                        onEdit = { showProfileSheet = true },
                    )
                }

                item {
                    val packedCount = checklist.count { it.packed }
                    SectionHeader(
                        title = "Mala de passeio e creche",
                        subtitle = if (checklist.isEmpty()) "Checklist reutilizável antes de sair"
                        else "$packedCount de ${checklist.size} prontos na mala",
                        actionLabel = if (packedCount > 0) "Repor mala" else null,
                        onAction = if (packedCount > 0) onResetChecklist else null,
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
                            selected = selectedBagCategory == null,
                            onClick = { selectedBagCategory = null },
                            label = { Text("Todas") },
                        )
                        BabyBagCategory.entries.forEach { cat ->
                            FilterChip(
                                selected = selectedBagCategory == cat,
                                onClick = { selectedBagCategory = cat },
                                label = { Text(cat.label) },
                            )
                        }
                    }
                }

                item {
                    BabyChecklistQuickAddCard(onAdd = onAddChecklistItem)
                }

                val filteredChecklist = checklist.filter {
                    selectedBagCategory == null || it.bagCategory == selectedBagCategory
                }.sortedWith(compareBy<BabyChecklistItem> { it.packed }.thenBy { it.title })

                if (filteredChecklist.isEmpty()) {
                    item {
                        EmptyStateCard(
                            icon = Icons.Rounded.Backpack,
                            title = "Mala ainda sem itens",
                            description = "Adiciona fraldas, muda de roupa, toalhitas ou o que levas para passeios e creche.",
                        )
                    }
                } else {
                    items(filteredChecklist, key = { it.id }) { item ->
                        BabyChecklistRow(
                            item = item,
                            onToggle = { onToggleChecklistItem(item) },
                            onDelete = { onDeleteChecklistItem(item.id) },
                        )
                    }
                }
            }
        }
    }

    if (showApptSheet) {
        BabyAppointmentSheet(
            initial = editingAppt,
            onDismiss = { showApptSheet = false },
            onDelete = editingAppt?.let { a ->
                {
                    onDeleteAppointment(a.id)
                    showApptSheet = false
                }
            },
            onSave = { title, kind, date, notes, done ->
                onSaveAppointment(editingAppt?.id, title, kind, date, notes, done)
                showApptSheet = false
            },
        )
    }

    if (showMemorySheet) {
        BabyMemorySheet(
            onDismiss = { showMemorySheet = false },
            onSave = { month, year, text ->
                onAddMemory(month, year, text)
                showMemorySheet = false
            },
        )
    }

    if (showExpenseSheet) {
        BabyExpenseSheet(
            onDismiss = { showExpenseSheet = false },
            onSave = { title, month, amount ->
                onAddExpense(title, month, amount)
                showExpenseSheet = false
            },
        )
    }

    if (showProfileSheet) {
        BabyProfileSheet(
            initial = profile,
            onDismiss = { showProfileSheet = false },
            onSave = { clothing, diaper, foods, allergies ->
                onSaveProfile(profile != null, clothing, diaper, foods, allergies)
                showProfileSheet = false
            },
        )
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun BabyAppointmentSheet(
    initial: BabyAppointment?,
    onDismiss: () -> Unit,
    onDelete: (() -> Unit)? = null,
    onSave: (String, AppointmentKind, String, String, Boolean) -> Unit,
) {
    var title by remember(initial) { mutableStateOf(initial?.title.orEmpty()) }
    var kind by remember(initial) { mutableStateOf(initial?.appointmentKind ?: AppointmentKind.CONSULTA) }
    var date by remember(initial) { mutableStateOf(initial?.date.orEmpty()) }
    var notes by remember(initial) { mutableStateOf(initial?.notes.orEmpty()) }
    var completed by remember(initial) { mutableStateOf(initial?.completed ?: false) }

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
                Text(if (initial == null) "Nova consulta ou vacina" else "Editar marcação", style = MaterialTheme.typography.headlineSmall)
                if (onDelete != null) {
                    IconButton(onClick = onDelete) {
                        Icon(Icons.Outlined.Delete, contentDescription = "Apagar", tint = MaterialTheme.colorScheme.error)
                    }
                }
            }
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                AppointmentKind.entries.forEach { k ->
                    FilterChip(selected = kind == k, onClick = { kind = k }, label = { Text(k.label) })
                }
            }
            OutlinedTextField(
                value = title, onValueChange = { title = it },
                label = { Text("Descrição") }, singleLine = true, shape = RoundedCornerShape(16.dp),
                modifier = Modifier.fillMaxWidth().testTag("baby_appt_title_input"),
            )
            IsoDateField("Data", date, { date = it })
            OutlinedTextField(
                value = notes, onValueChange = { notes = it },
                label = { Text("Local ou notas (opcional)") }, shape = RoundedCornerShape(16.dp),
                modifier = Modifier.fillMaxWidth(),
            )
            FilterChip(
                selected = completed,
                onClick = { completed = !completed },
                label = { Text(if (completed) "Já realizada" else "Por realizar") },
            )
            Button(
                onClick = { onSave(title, kind, date, notes, completed) },
                enabled = title.isNotBlank(),
                shape = RoundedCornerShape(28.dp),
                modifier = Modifier.fillMaxWidth().height(54.dp),
            ) { Text("Guardar marcação") }
        }
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
private fun BabyMemorySheet(
    onDismiss: () -> Unit,
    onSave: (month: Int, year: Int, text: String) -> Unit,
) {
    var month by remember { mutableIntStateOf(1) }
    var year by remember { mutableIntStateOf(2027) }
    var text by remember { mutableStateOf("") }

    ModalBottomSheet(onDismissRequest = onDismiss) {
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .padding(horizontal = 24.dp)
                .padding(bottom = 32.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp),
        ) {
            Text("Novo marco ou memória", style = MaterialTheme.typography.headlineSmall)
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                listOf(2026, 2027).forEach { y ->
                    FilterChip(selected = year == y, onClick = { year = y }, label = { Text("$y") })
                }
            }
            Row(
                modifier = Modifier.fillMaxWidth().horizontalScroll(rememberScrollState()),
                horizontalArrangement = Arrangement.spacedBy(8.dp),
            ) {
                (1..12).forEach { m ->
                    FilterChip(selected = month == m, onClick = { month = m }, label = { Text(PtFormat.shortMonthName(m)) })
                }
            }
            OutlinedTextField(
                value = text, onValueChange = { text = it },
                label = { Text("O que querem recordar deste mês?") },
                minLines = 3,
                shape = RoundedCornerShape(16.dp),
                modifier = Modifier.fillMaxWidth(),
            )
            Button(
                onClick = { onSave(month, year, text) },
                enabled = text.isNotBlank(),
                shape = RoundedCornerShape(28.dp),
                modifier = Modifier.fillMaxWidth().height(54.dp),
            ) { Text("Guardar memória") }
        }
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
private fun BabyExpenseSheet(
    onDismiss: () -> Unit,
    onSave: (title: String, month: Int, amount: Double) -> Unit,
) {
    var title by remember { mutableStateOf("") }
    var month by remember { mutableIntStateOf(1) }
    var amountText by remember { mutableStateOf("") }

    ModalBottomSheet(onDismissRequest = onDismiss) {
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .padding(horizontal = 24.dp)
                .padding(bottom = 32.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp),
        ) {
            Text("Despesa prevista do bebé", style = MaterialTheme.typography.headlineSmall)
            OutlinedTextField(
                value = title, onValueChange = { title = it },
                label = { Text("Item ou serviço") }, singleLine = true, shape = RoundedCornerShape(16.dp),
                modifier = Modifier.fillMaxWidth(),
            )
            OutlinedTextField(
                value = amountText, onValueChange = { amountText = it },
                label = { Text("Valor estimado (€)") },
                singleLine = true,
                keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Decimal),
                shape = RoundedCornerShape(16.dp),
                modifier = Modifier.fillMaxWidth(),
            )
            Row(
                modifier = Modifier.fillMaxWidth().horizontalScroll(rememberScrollState()),
                horizontalArrangement = Arrangement.spacedBy(8.dp),
            ) {
                (1..12).forEach { m ->
                    FilterChip(selected = month == m, onClick = { month = m }, label = { Text(PtFormat.shortMonthName(m)) })
                }
            }
            Spacer(modifier = Modifier.height(4.dp))
            Button(
                onClick = { onSave(title, month, parseEuroInput(amountText)) },
                enabled = title.isNotBlank(),
                shape = RoundedCornerShape(28.dp),
                modifier = Modifier.fillMaxWidth().height(54.dp),
            ) { Text("Adicionar") }
        }
    }
}
