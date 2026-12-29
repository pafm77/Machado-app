package com.example.ui.screens

import androidx.compose.foundation.BorderStroke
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
import androidx.compose.material.icons.outlined.Edit
import androidx.compose.material.icons.rounded.Add
import androidx.compose.material.icons.rounded.CheckCircle
import androidx.compose.material.icons.rounded.Flag
import androidx.compose.material.icons.rounded.Lightbulb
import androidx.compose.material.icons.rounded.RadioButtonUnchecked
import androidx.compose.material.icons.rounded.Spa
import androidx.compose.material3.Button
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.FilterChip
import androidx.compose.material3.FilterChipDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.LinearProgressIndicator
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.ModalBottomSheet
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Slider
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.style.TextDecoration
import androidx.compose.ui.unit.dp
import com.example.data.Goal
import com.example.data.GoalArea
import com.example.data.GoalStatus
import com.example.data.OwnerRole
import com.example.data.PtFormat
import com.example.data.SubtaskItem
import com.example.data.SuggestionTemplate
import com.example.ui.components.EditorialCard
import com.example.ui.components.EmptyStateCard
import com.example.ui.components.IsoDateField
import com.example.ui.components.OwnerRoleSelector
import com.example.ui.components.PillBadge
import com.example.ui.components.SectionHeader
import com.example.ui.components.parseEuroInput
import java.util.UUID

@Composable
fun ObjetivosScreen(
    goals: List<Goal>,
    suggestionTemplates: List<SuggestionTemplate>,
    onSaveGoal: (
        existingId: String?,
        title: String,
        area: GoalArea,
        targetDate: String,
        estimatedCost: Double,
        firstStep: String,
        owner: OwnerRole,
        progress: Int,
        status: GoalStatus,
        subtasks: List<SubtaskItem>,
    ) -> Unit,
    onToggleSubtask: (Goal, String) -> Unit,
    onUpdateProgress: (String, Int) -> Unit,
    onDeleteGoal: (String) -> Unit,
    onSaveSuggestion: (existingId: String?, area: GoalArea, title: String, firstStep: String) -> Unit,
    onDeleteSuggestion: (String) -> Unit,
) {
    var selectedArea by remember { mutableStateOf<GoalArea?>(null) }
    var editingGoal by remember { mutableStateOf<Goal?>(null) }
    var showGoalSheet by remember { mutableStateOf(false) }
    var prefillTitle by remember { mutableStateOf("") }
    var prefillFirstStep by remember { mutableStateOf("") }
    var prefillArea by remember { mutableStateOf(GoalArea.FAMILIA) }
    var showSuggestionSheet by remember { mutableStateOf(false) }
    var editingSuggestion by remember { mutableStateOf<SuggestionTemplate?>(null) }

    val filteredGoals = remember(goals, selectedArea) {
        if (selectedArea == null) goals else goals.filter { it.goalArea == selectedArea }
    }

    val overloadedAreas = remember(goals) {
        goals.filter { it.goalStatus == GoalStatus.ACTIVE }
            .groupBy { it.goalArea }
            .filterValues { it.size > 3 }
    }

    val visibleSuggestions = remember(selectedArea, suggestionTemplates) {
        val targetAreas = if (selectedArea != null) listOf(selectedArea!!) else GoalArea.entries.take(4)
        val customByArea = suggestionTemplates.groupBy { it.goalArea }
        buildList {
            targetAreas.forEach { area ->
                val customs = customByArea[area].orEmpty().filter { !it.hidden }
                if (customs.isNotEmpty()) {
                    customs.forEach { add(Triple(area, it, it.title to it.firstStep)) }
                } else {
                    area.suggestions.forEach { (t, s) -> add(Triple(area, null, t to s)) }
                }
            }
        }
    }

    LazyColumn(
        modifier = Modifier.fillMaxSize(),
        contentPadding = PaddingValues(start = 20.dp, end = 20.dp, top = 18.dp, bottom = 104.dp),
        verticalArrangement = Arrangement.spacedBy(16.dp),
    ) {
        item {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Column(modifier = Modifier.weight(1f)) {
                    Text(
                        text = "Objetivos",
                        style = MaterialTheme.typography.displayMedium,
                        color = MaterialTheme.colorScheme.onBackground,
                    )
                    Text(
                        text = "Não é obrigatório usar todas as 11 áreas.",
                        style = MaterialTheme.typography.bodyMedium,
                        color = MaterialTheme.colorScheme.onSurfaceVariant,
                    )
                }
                Button(
                    onClick = {
                        editingGoal = null
                        prefillTitle = ""
                        prefillFirstStep = ""
                        prefillArea = selectedArea ?: GoalArea.FAMILIA
                        showGoalSheet = true
                    },
                    shape = RoundedCornerShape(24.dp),
                    modifier = Modifier.testTag("add_goal_button"),
                ) {
                    Icon(Icons.Rounded.Add, contentDescription = null, modifier = Modifier.size(18.dp))
                    Spacer(modifier = Modifier.size(4.dp))
                    Text("Novo")
                }
            }
        }

        // Horizontal Area Chips
        item {
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .horizontalScroll(rememberScrollState()),
                horizontalArrangement = Arrangement.spacedBy(8.dp),
            ) {
                FilterChip(
                    selected = selectedArea == null,
                    onClick = { selectedArea = null },
                    label = { Text("Todas (${goals.size})") },
                    colors = FilterChipDefaults.filterChipColors(
                        selectedContainerColor = MaterialTheme.colorScheme.primary,
                        selectedLabelColor = MaterialTheme.colorScheme.onPrimary,
                    ),
                )
                GoalArea.entries.forEach { area ->
                    val count = goals.count { it.goalArea == area && it.goalStatus == GoalStatus.ACTIVE }
                    FilterChip(
                        selected = selectedArea == area,
                        onClick = { selectedArea = area },
                        label = { Text(if (count > 0) "${area.shortLabel} ($count)" else area.shortLabel) },
                        colors = FilterChipDefaults.filterChipColors(
                            selectedContainerColor = MaterialTheme.colorScheme.primaryContainer,
                            selectedLabelColor = MaterialTheme.colorScheme.onPrimaryContainer,
                        ),
                    )
                }
            }
        }

        // Gentle warning if > 3 active goals in an area
        if (overloadedAreas.isNotEmpty()) {
            val entriesToShow = if (selectedArea != null) {
                overloadedAreas.filterKeys { it == selectedArea }
            } else overloadedAreas
            if (entriesToShow.isNotEmpty()) {
                item {
                    val text = entriesToShow.entries.joinToString("\n") { (area, list) ->
                        "Tens ${list.size} objetivos ativos em «${area.label}»."
                    }
                    Surface(
                        color = MaterialTheme.colorScheme.tertiaryContainer,
                        shape = RoundedCornerShape(18.dp),
                        modifier = Modifier.fillMaxWidth(),
                    ) {
                        Row(
                            modifier = Modifier.padding(14.dp),
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(12.dp),
                        ) {
                            Icon(
                                imageVector = Icons.Rounded.Spa,
                                contentDescription = null,
                                tint = MaterialTheme.colorScheme.onTertiaryContainer,
                            )
                            Column {
                                Text(
                                    text = "Um passo de cada vez",
                                    style = MaterialTheme.typography.titleSmall,
                                    color = MaterialTheme.colorScheme.onTertiaryContainer,
                                )
                                Text(
                                    text = "$text Focar até 3 por área ajuda a avançar com mais leveza.",
                                    style = MaterialTheme.typography.bodySmall,
                                    color = MaterialTheme.colorScheme.onTertiaryContainer.copy(alpha = 0.9f),
                                )
                            }
                        }
                    }
                }
            }
        }

        // Active / Listed Goals
        if (filteredGoals.isEmpty()) {
            item {
                EmptyStateCard(
                    icon = Icons.Rounded.Flag,
                    title = if (selectedArea == null) "Ainda sem objetivos registados"
                    else "Sem objetivos em ${selectedArea!!.shortLabel}",
                    description = "Podes criar um do zero ou tocar numa das sugestões abaixo para começar já.",
                    actionLabel = "Criar objetivo",
                    onAction = {
                        editingGoal = null
                        prefillTitle = ""
                        prefillFirstStep = ""
                        prefillArea = selectedArea ?: GoalArea.FAMILIA
                        showGoalSheet = true
                    },
                )
            }
        } else {
            items(filteredGoals, key = { it.id }) { goal ->
                GoalCard(
                    goal = goal,
                    onEdit = {
                        editingGoal = goal
                        showGoalSheet = true
                    },
                    onToggleSubtask = { subId -> onToggleSubtask(goal, subId) },
                    onUpdateProgress = { p -> onUpdateProgress(goal.id, p) },
                )
            }
        }

        // Editable Suggestions Section
        item {
            Spacer(modifier = Modifier.height(6.dp))
            SectionHeader(
                title = "Sugestões editáveis",
                subtitle = if (selectedArea != null) "Ideias para ${selectedArea!!.label}"
                else "Toca para transformar em objetivo ou personaliza",
                actionLabel = "+ Sugestão",
                onAction = {
                    editingSuggestion = null
                    showSuggestionSheet = true
                },
            )
        }

        items(
            visibleSuggestions,
            key = { (area, tpl, pair) -> "${area.name}_${tpl?.id ?: pair.first}" },
        ) { (area, tpl, pair) ->
            val (sTitle, sStep) = pair
            Surface(
                shape = RoundedCornerShape(18.dp),
                color = MaterialTheme.colorScheme.surfaceContainerLow,
                modifier = Modifier.fillMaxWidth(),
            ) {
                Row(
                    modifier = Modifier.padding(start = 14.dp, end = 6.dp, top = 10.dp, bottom = 10.dp),
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    Icon(
                        imageVector = Icons.Rounded.Lightbulb,
                        contentDescription = null,
                        tint = MaterialTheme.colorScheme.primary,
                        modifier = Modifier.size(20.dp),
                    )
                    Spacer(modifier = Modifier.size(10.dp))
                    Column(modifier = Modifier.weight(1f)) {
                        Text(sTitle, style = MaterialTheme.typography.titleSmall)
                        Text(
                            text = "${area.shortLabel} · $sStep",
                            style = MaterialTheme.typography.bodySmall,
                            color = MaterialTheme.colorScheme.onSurfaceVariant,
                        )
                    }
                    if (tpl != null) {
                        IconButton(onClick = {
                            editingSuggestion = tpl
                            showSuggestionSheet = true
                        }) {
                            Icon(
                                Icons.Outlined.Edit,
                                contentDescription = "Editar sugestão",
                                modifier = Modifier.size(18.dp),
                            )
                        }
                    }
                    TextButton(
                        onClick = {
                            editingGoal = null
                            prefillArea = area
                            prefillTitle = sTitle
                            prefillFirstStep = sStep
                            showGoalSheet = true
                        },
                    ) {
                        Text("Usar")
                    }
                }
            }
        }
    }

    if (showGoalSheet) {
        GoalEditorSheet(
            initial = editingGoal,
            defaultArea = prefillArea,
            defaultTitle = prefillTitle,
            defaultFirstStep = prefillFirstStep,
            onDismiss = { showGoalSheet = false },
            onDelete = editingGoal?.let { g ->
                {
                    onDeleteGoal(g.id)
                    showGoalSheet = false
                }
            },
            onSave = { title, area, targetDate, cost, firstStep, owner, progress, status, subtasks ->
                onSaveGoal(
                    editingGoal?.id, title, area, targetDate, cost,
                    firstStep, owner, progress, status, subtasks,
                )
                showGoalSheet = false
            },
        )
    }

    if (showSuggestionSheet) {
        SuggestionEditorSheet(
            initial = editingSuggestion,
            defaultArea = selectedArea ?: GoalArea.VIDA_A_DOIS,
            onDismiss = { showSuggestionSheet = false },
            onDelete = editingSuggestion?.let { tpl ->
                {
                    onDeleteSuggestion(tpl.id)
                    showSuggestionSheet = false
                }
            },
            onSave = { area, title, firstStep ->
                onSaveSuggestion(editingSuggestion?.id, area, title, firstStep)
                showSuggestionSheet = false
            },
        )
    }
}

@Composable
private fun GoalCard(
    goal: Goal,
    onEdit: () -> Unit,
    onToggleSubtask: (String) -> Unit,
    onUpdateProgress: (Int) -> Unit,
) {
    val subtasks = remember(goal.subtasks) { goal.parsedSubtasks() }
    EditorialCard(onClick = onEdit) {
        Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    PillBadge(text = goal.goalArea.shortLabel)
                    PillBadge(
                        text = goal.ownerRole.label,
                        containerColor = MaterialTheme.colorScheme.primaryContainer,
                        contentColor = MaterialTheme.colorScheme.onPrimaryContainer,
                    )
                }
                Text(
                    text = "${goal.progressInt}%",
                    style = MaterialTheme.typography.titleMedium,
                    color = MaterialTheme.colorScheme.primary,
                )
            }

            Text(
                text = goal.title,
                style = MaterialTheme.typography.titleLarge,
                color = MaterialTheme.colorScheme.onBackground,
            )

            if (goal.firstStep.isNotBlank()) {
                Text(
                    text = "Primeiro passo: ${goal.firstStep}",
                    style = MaterialTheme.typography.bodyMedium,
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                )
            }

            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.spacedBy(14.dp),
            ) {
                if (goal.targetDate.isNotBlank()) {
                    Text(
                        text = "Até ${PtFormat.formatIsoToPt(goal.targetDate)}",
                        style = MaterialTheme.typography.labelSmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant,
                    )
                }
                if (goal.estimatedCost > 0) {
                    Text(
                        text = PtFormat.eur(goal.estimatedCost),
                        style = MaterialTheme.typography.labelSmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant,
                    )
                }
            }

            LinearProgressIndicator(
                progress = { goal.progressInt / 100f },
                modifier = Modifier
                    .fillMaxWidth()
                    .height(8.dp)
                    .clip(RoundedCornerShape(8.dp)),
                color = if (goal.goalStatus == GoalStatus.COMPLETED)
                    MaterialTheme.colorScheme.secondary
                else MaterialTheme.colorScheme.primary,
                trackColor = MaterialTheme.colorScheme.surfaceContainerHigh,
            )

            if (subtasks.isNotEmpty()) {
                Column(verticalArrangement = Arrangement.spacedBy(2.dp)) {
                    subtasks.forEach { sub ->
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            verticalAlignment = Alignment.CenterVertically,
                        ) {
                            IconButton(onClick = { onToggleSubtask(sub.id) }) {
                                Icon(
                                    imageVector = if (sub.done) Icons.Rounded.CheckCircle
                                    else Icons.Rounded.RadioButtonUnchecked,
                                    contentDescription = if (sub.done) "Desmarcar subtarefa" else "Concluir subtarefa",
                                    tint = if (sub.done) MaterialTheme.colorScheme.secondary
                                    else MaterialTheme.colorScheme.onSurfaceVariant,
                                    modifier = Modifier.size(20.dp),
                                )
                            }
                            Text(
                                text = sub.title,
                                style = MaterialTheme.typography.bodyMedium,
                                textDecoration = if (sub.done) TextDecoration.LineThrough else TextDecoration.None,
                                color = if (sub.done) MaterialTheme.colorScheme.onSurfaceVariant
                                else MaterialTheme.colorScheme.onBackground,
                                modifier = Modifier.weight(1f),
                            )
                        }
                    }
                }
            } else {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.End,
                ) {
                    if (goal.progressInt < 100) {
                        TextButton(onClick = { onUpdateProgress((goal.progressInt + 25).coerceAtMost(100)) }) {
                            Text("+25%")
                        }
                    }
                }
            }
        }
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun GoalEditorSheet(
    initial: Goal?,
    defaultArea: GoalArea = GoalArea.FAMILIA,
    defaultTitle: String = "",
    defaultFirstStep: String = "",
    onDismiss: () -> Unit,
    onDelete: (() -> Unit)? = null,
    onSave: (
        title: String,
        area: GoalArea,
        targetDate: String,
        cost: Double,
        firstStep: String,
        owner: OwnerRole,
        progress: Int,
        status: GoalStatus,
        subtasks: List<SubtaskItem>,
    ) -> Unit,
) {
    var title by remember(initial) { mutableStateOf(initial?.title ?: defaultTitle) }
    var area by remember(initial) { mutableStateOf(initial?.goalArea ?: defaultArea) }
    var targetDate by remember(initial) { mutableStateOf(initial?.targetDate.orEmpty()) }
    var costText by remember(initial) {
        mutableStateOf(if (initial != null && initial.estimatedCost > 0) initial.estimatedCost.toString() else "")
    }
    var firstStep by remember(initial) { mutableStateOf(initial?.firstStep ?: defaultFirstStep) }
    var owner by remember(initial) { mutableStateOf(initial?.ownerRole ?: OwnerRole.AMBOS) }
    var progress by remember(initial) { mutableIntStateOf(initial?.progressInt ?: 0) }
    var status by remember(initial) { mutableStateOf(initial?.goalStatus ?: GoalStatus.ACTIVE) }
    var subtasks by remember(initial) { mutableStateOf(initial?.parsedSubtasks().orEmpty()) }
    var newSubtask by remember { mutableStateOf("") }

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
                    text = if (initial == null) "Novo objetivo" else "Editar objetivo",
                    style = MaterialTheme.typography.headlineSmall,
                )
                if (onDelete != null) {
                    IconButton(onClick = onDelete) {
                        Icon(
                            Icons.Outlined.Delete,
                            contentDescription = "Apagar objetivo",
                            tint = MaterialTheme.colorScheme.error,
                        )
                    }
                }
            }

            OutlinedTextField(
                value = title,
                onValueChange = { title = it },
                label = { Text("O que quero alcançar") },
                singleLine = true,
                shape = RoundedCornerShape(16.dp),
                modifier = Modifier.fillMaxWidth().testTag("goal_title_input"),
            )

            Text("Área", style = MaterialTheme.typography.labelMedium)
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .horizontalScroll(rememberScrollState()),
                horizontalArrangement = Arrangement.spacedBy(8.dp),
            ) {
                GoalArea.entries.forEach { a ->
                    FilterChip(
                        selected = area == a,
                        onClick = { area = a },
                        label = { Text(a.shortLabel) },
                    )
                }
            }

            IsoDateField(label = "Até quando", value = targetDate, onDateSelected = { targetDate = it })

            OutlinedTextField(
                value = costText,
                onValueChange = { costText = it },
                label = { Text("Quanto custa (€, opcional)") },
                keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Decimal),
                singleLine = true,
                shape = RoundedCornerShape(16.dp),
                modifier = Modifier.fillMaxWidth(),
            )

            OutlinedTextField(
                value = firstStep,
                onValueChange = { firstStep = it },
                label = { Text("Primeiro passo") },
                singleLine = true,
                shape = RoundedCornerShape(16.dp),
                modifier = Modifier.fillMaxWidth(),
            )

            Text("Responsável", style = MaterialTheme.typography.labelMedium)
            OwnerRoleSelector(selected = owner, onSelect = { owner = it })

            Text("Progresso: $progress%", style = MaterialTheme.typography.labelMedium)
            Slider(
                value = progress.toFloat(),
                onValueChange = { progress = it.toInt() },
                valueRange = 0f..100f,
                steps = 19,
            )

            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                GoalStatus.entries.forEach { st ->
                    FilterChip(
                        selected = status == st,
                        onClick = { status = st },
                        label = { Text(st.label) },
                    )
                }
            }

            Text("Subtarefas", style = MaterialTheme.typography.labelMedium)
            subtasks.forEach { sub ->
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    Text(sub.title, style = MaterialTheme.typography.bodyMedium, modifier = Modifier.weight(1f))
                    IconButton(onClick = { subtasks = subtasks.filterNot { it.id == sub.id } }) {
                        Icon(Icons.Outlined.Delete, contentDescription = "Remover subtarefa", modifier = Modifier.size(18.dp))
                    }
                }
            }
            Row(
                modifier = Modifier.fillMaxWidth(),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(8.dp),
            ) {
                OutlinedTextField(
                    value = newSubtask,
                    onValueChange = { newSubtask = it },
                    label = { Text("Adicionar subtarefa") },
                    singleLine = true,
                    shape = RoundedCornerShape(16.dp),
                    modifier = Modifier.weight(1f),
                )
                OutlinedButton(
                    onClick = {
                        if (newSubtask.isNotBlank()) {
                            subtasks = subtasks + SubtaskItem(UUID.randomUUID().toString().take(8), newSubtask.trim(), false)
                            newSubtask = ""
                        }
                    },
                    shape = RoundedCornerShape(16.dp),
                ) { Text("+") }
            }

            Spacer(modifier = Modifier.height(6.dp))
            Button(
                onClick = {
                    val computedStatus = if (progress == 100) GoalStatus.COMPLETED else status
                    onSave(
                        title, area, targetDate, parseEuroInput(costText),
                        firstStep, owner, progress, computedStatus, subtasks,
                    )
                },
                enabled = title.isNotBlank(),
                shape = RoundedCornerShape(28.dp),
                modifier = Modifier
                    .fillMaxWidth()
                    .height(54.dp)
                    .testTag("goal_save_button"),
            ) {
                Text("Guardar objetivo")
            }
        }
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
private fun SuggestionEditorSheet(
    initial: SuggestionTemplate?,
    defaultArea: GoalArea,
    onDismiss: () -> Unit,
    onDelete: (() -> Unit)?,
    onSave: (area: GoalArea, title: String, firstStep: String) -> Unit,
) {
    var area by remember(initial) { mutableStateOf(initial?.goalArea ?: defaultArea) }
    var title by remember(initial) { mutableStateOf(initial?.title.orEmpty()) }
    var firstStep by remember(initial) { mutableStateOf(initial?.firstStep.orEmpty()) }

    ModalBottomSheet(onDismissRequest = onDismiss) {
        Column(
            modifier = Modifier
                .fillMaxWidth()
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
                    text = if (initial == null) "Nova sugestão" else "Editar sugestão",
                    style = MaterialTheme.typography.headlineSmall,
                )
                if (onDelete != null) {
                    IconButton(onClick = onDelete) {
                        Icon(Icons.Outlined.Delete, contentDescription = "Apagar", tint = MaterialTheme.colorScheme.error)
                    }
                }
            }
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .horizontalScroll(rememberScrollState()),
                horizontalArrangement = Arrangement.spacedBy(8.dp),
            ) {
                GoalArea.entries.forEach { a ->
                    FilterChip(selected = area == a, onClick = { area = a }, label = { Text(a.shortLabel) })
                }
            }
            OutlinedTextField(
                value = title,
                onValueChange = { title = it },
                label = { Text("Sugestão") },
                singleLine = true,
                shape = RoundedCornerShape(16.dp),
                modifier = Modifier.fillMaxWidth(),
            )
            OutlinedTextField(
                value = firstStep,
                onValueChange = { firstStep = it },
                label = { Text("Primeiro passo sugerido") },
                singleLine = true,
                shape = RoundedCornerShape(16.dp),
                modifier = Modifier.fillMaxWidth(),
            )
            Button(
                onClick = { onSave(area, title, firstStep) },
                enabled = title.isNotBlank(),
                shape = RoundedCornerShape(28.dp),
                modifier = Modifier.fillMaxWidth().height(54.dp),
            ) { Text("Guardar sugestão") }
        }
    }
}
