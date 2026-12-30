package com.example.ui.screens

import android.content.Intent
import android.net.Uri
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
import androidx.compose.material.icons.rounded.AcUnit
import androidx.compose.material.icons.rounded.AddShoppingCart
import androidx.compose.material.icons.rounded.Badge
import androidx.compose.material.icons.rounded.Build
import androidx.compose.material.icons.rounded.Call
import androidx.compose.material.icons.rounded.CheckCircle
import androidx.compose.material.icons.rounded.MenuBook
import androidx.compose.material.icons.rounded.RadioButtonUnchecked
import androidx.compose.material.icons.rounded.Restaurant
import androidx.compose.material3.Button
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.FilterChip
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.ModalBottomSheet
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Switch
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.style.TextDecoration
import androidx.compose.ui.unit.dp
import com.example.data.FamilyRecipe
import com.example.data.ImportantRecord
import com.example.data.ImportantRecordKind
import com.example.data.MaintenanceItem
import com.example.data.MaintenanceKind
import com.example.data.MealDay
import com.example.data.PtFormat
import com.example.ui.components.EditorialCard
import com.example.ui.components.EmptyStateCard
import com.example.ui.components.IsoDateField
import com.example.ui.components.PillBadge
import com.example.ui.components.SectionHeader
import com.example.ui.components.parseEuroInput

@Composable
internal fun RecipesView(
    recipes: List<FamilyRecipe>,
    meals: List<MealDay>,
    onBack: () -> Unit,
    onSaveRecipe: (existingId: String?, title: String, freezable: Boolean, ingredients: List<String>, notes: String) -> Unit,
    onDeleteRecipe: (String) -> Unit,
    onSendIngredientsToShopping: (List<String>) -> Unit,
    onApplyRecipeToMealPlan: (dayKey: String, dayIndex: Int, isLunch: Boolean, recipeTitle: String, existing: MealDay?) -> Unit,
) {
    var onlyFreezable by remember { mutableStateOf(false) }
    var showSheet by remember { mutableStateOf(false) }
    var editingRecipe by remember { mutableStateOf<FamilyRecipe?>(null) }
    var assignRecipe by remember { mutableStateOf<FamilyRecipe?>(null) }

    val filtered = remember(recipes, onlyFreezable) {
        recipes.filter { !onlyFreezable || it.freezable }.sortedBy { it.title }
    }

    LazyColumn(
        modifier = Modifier.fillMaxSize(),
        contentPadding = PaddingValues(start = 16.dp, end = 16.dp, top = 12.dp, bottom = 104.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp),
    ) {
        item {
            SubpageHeader(
                title = "Receitas favoritas",
                subtitle = "Ligadas à lista de compras e às refeições da semana",
                onBack = onBack,
            )
        }
        item {
            SectionHeader(
                title = if (recipes.isEmpty()) "Banco da família" else "${recipes.size} receitas",
                actionLabel = "+ Nova receita",
                onAction = {
                    editingRecipe = null
                    showSheet = true
                },
            )
        }
        item {
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                FilterChip(
                    selected = !onlyFreezable,
                    onClick = { onlyFreezable = false },
                    label = { Text("Todas") },
                )
                FilterChip(
                    selected = onlyFreezable,
                    onClick = { onlyFreezable = true },
                    leadingIcon = { Icon(Icons.Rounded.AcUnit, contentDescription = null, modifier = Modifier.size(16.dp)) },
                    label = { Text("Para congelar") },
                )
            }
        }
        if (filtered.isEmpty()) {
            item {
                EmptyStateCard(
                    icon = Icons.Rounded.MenuBook,
                    title = "Sem receitas guardadas",
                    description = "Guarda as refeições rápidas que mais repetem e envia os ingredientes logo para a lista de compras com um toque.",
                    actionLabel = "Adicionar receita",
                    onAction = {
                        editingRecipe = null
                        showSheet = true
                    },
                )
            }
        } else {
            items(filtered, key = { it.id }) { recipe ->
                EditorialCard(
                    onClick = {
                        editingRecipe = recipe
                        showSheet = true
                    },
                ) {
                    Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.CenterVertically,
                        ) {
                            Text(recipe.title, style = MaterialTheme.typography.titleMedium, modifier = Modifier.weight(1f))
                            if (recipe.freezable) {
                                PillBadge(
                                    text = "Congelável",
                                    containerColor = MaterialTheme.colorScheme.secondaryContainer,
                                    contentColor = MaterialTheme.colorScheme.onSecondaryContainer,
                                )
                            }
                        }
                        if (recipe.ingredients.isNotEmpty()) {
                            Text(
                                text = "Ingredientes: ${recipe.ingredients.joinToString(", ")}",
                                style = MaterialTheme.typography.bodySmall,
                                color = MaterialTheme.colorScheme.onSurfaceVariant,
                            )
                        }
                        if (recipe.notes.isNotBlank()) {
                            Text(
                                text = recipe.notes,
                                style = MaterialTheme.typography.bodySmall,
                                color = MaterialTheme.colorScheme.onSurfaceVariant,
                            )
                        }
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.spacedBy(8.dp),
                        ) {
                            if (recipe.ingredients.isNotEmpty()) {
                                OutlinedButton(
                                    onClick = { onSendIngredientsToShopping(recipe.ingredients) },
                                    shape = RoundedCornerShape(24.dp),
                                    modifier = Modifier.weight(1f).height(48.dp),
                                ) {
                                    Icon(Icons.Rounded.AddShoppingCart, contentDescription = null, modifier = Modifier.size(16.dp))
                                    Spacer(modifier = Modifier.size(6.dp))
                                    Text("Compras", maxLines = 1)
                                }
                            }
                            Button(
                                onClick = { assignRecipe = recipe },
                                shape = RoundedCornerShape(24.dp),
                                modifier = Modifier.weight(1f).height(48.dp),
                            ) {
                                Icon(Icons.Rounded.Restaurant, contentDescription = null, modifier = Modifier.size(16.dp))
                                Spacer(modifier = Modifier.size(6.dp))
                                Text("Pôr no plano", maxLines = 1)
                            }
                        }
                    }
                }
            }
        }
    }

    if (showSheet) {
        RecipeSheet(
            initial = editingRecipe,
            onDismiss = { showSheet = false },
            onDelete = editingRecipe?.let { r ->
                {
                    onDeleteRecipe(r.id)
                    showSheet = false
                }
            },
            onSave = { title, freezable, ingredients, notes ->
                onSaveRecipe(editingRecipe?.id, title, freezable, ingredients, notes)
                showSheet = false
            },
        )
    }

    val recipeToAssign = assignRecipe
    if (recipeToAssign != null) {
        AssignRecipeToMealSheet(
            recipeTitle = recipeToAssign.title,
            onDismiss = { assignRecipe = null },
            onConfirm = { dayKey, dayIndex, isLunch ->
                val existing = meals.firstOrNull { it.id == dayKey }
                onApplyRecipeToMealPlan(dayKey, dayIndex, isLunch, recipeToAssign.title, existing)
                assignRecipe = null
            },
        )
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
private fun RecipeSheet(
    initial: FamilyRecipe?,
    onDismiss: () -> Unit,
    onDelete: (() -> Unit)?,
    onSave: (String, Boolean, List<String>, String) -> Unit,
) {
    var title by remember(initial) { mutableStateOf(initial?.title.orEmpty()) }
    var freezable by remember(initial) { mutableStateOf(initial?.freezable ?: false) }
    var ingredientsText by remember(initial) { mutableStateOf(initial?.ingredients?.joinToString("\n").orEmpty()) }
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
                Text(if (initial == null) "Nova receita favorita" else "Editar receita", style = MaterialTheme.typography.headlineSmall)
                if (onDelete != null) {
                    IconButton(onClick = onDelete) {
                        Icon(Icons.Outlined.Delete, contentDescription = "Apagar receita", tint = MaterialTheme.colorScheme.error)
                    }
                }
            }
            OutlinedTextField(
                value = title,
                onValueChange = { title = it },
                label = { Text("Nome da refeição") },
                placeholder = { Text("Ex.: Frango assado com batata-doce") },
                singleLine = true,
                shape = RoundedCornerShape(16.dp),
                modifier = Modifier.fillMaxWidth().testTag("recipe_title_input"),
            )
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Column(modifier = Modifier.weight(1f)) {
                    Text("Dá para preparar e congelar", style = MaterialTheme.typography.titleSmall)
                    Text("Ótimo para fazer em dose dupla", style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                }
                Switch(checked = freezable, onCheckedChange = { freezable = it })
            }
            OutlinedTextField(
                value = ingredientsText,
                onValueChange = { ingredientsText = it },
                label = { Text("Ingredientes (um por linha ou separados por vírgula)") },
                minLines = 3,
                shape = RoundedCornerShape(16.dp),
                modifier = Modifier.fillMaxWidth(),
            )
            OutlinedTextField(
                value = notes,
                onValueChange = { notes = it },
                label = { Text("Notas ou tempo de preparo (opcional)") },
                shape = RoundedCornerShape(16.dp),
                modifier = Modifier.fillMaxWidth(),
            )
            Button(
                onClick = {
                    val parsed = ingredientsText.split("\n", ",")
                        .map { it.trim() }
                        .filter { it.isNotEmpty() }
                        .take(40)
                    onSave(title, freezable, parsed, notes)
                },
                enabled = title.isNotBlank(),
                shape = RoundedCornerShape(28.dp),
                modifier = Modifier.fillMaxWidth().height(54.dp).testTag("recipe_save_button"),
            ) {
                Text("Guardar receita")
            }
        }
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
private fun AssignRecipeToMealSheet(
    recipeTitle: String,
    onDismiss: () -> Unit,
    onConfirm: (dayKey: String, dayIndex: Int, isLunch: Boolean) -> Unit,
) {
    var dayIdx by remember { mutableIntStateOf(0) }
    var isLunch by remember { mutableStateOf(false) }

    ModalBottomSheet(onDismissRequest = onDismiss) {
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .padding(horizontal = 24.dp)
                .padding(bottom = 32.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp),
        ) {
            Text("Pôr no plano semanal", style = MaterialTheme.typography.headlineSmall)
            Text(recipeTitle, style = MaterialTheme.typography.bodyMedium, color = MaterialTheme.colorScheme.onSurfaceVariant)
            Row(
                modifier = Modifier.fillMaxWidth().horizontalScroll(rememberScrollState()),
                horizontalArrangement = Arrangement.spacedBy(8.dp),
            ) {
                PtFormat.weekDays.forEachIndexed { i, pair ->
                    FilterChip(
                        selected = dayIdx == i,
                        onClick = { dayIdx = i },
                        label = { Text(pair.second.substringBefore("-")) },
                    )
                }
            }
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                FilterChip(selected = isLunch, onClick = { isLunch = true }, label = { Text("Almoço") })
                FilterChip(selected = !isLunch, onClick = { isLunch = false }, label = { Text("Jantar") })
            }
            Button(
                onClick = {
                    val key = PtFormat.weekDays[dayIdx].first
                    onConfirm(key, dayIdx, isLunch)
                },
                shape = RoundedCornerShape(28.dp),
                modifier = Modifier.fillMaxWidth().height(54.dp),
            ) {
                Text("Adicionar às refeições")
            }
        }
    }
}

@Composable
internal fun ImportantRecordsView(
    records: List<ImportantRecord>,
    onBack: () -> Unit,
    onSaveRecord: (existingId: String?, title: String, kind: ImportantRecordKind, phone: String, reference: String, expiryDate: String, notes: String) -> Unit,
    onDeleteRecord: (String) -> Unit,
) {
    val context = LocalContext.current
    var selectedKind by remember { mutableStateOf<ImportantRecordKind?>(null) }
    var showSheet by remember { mutableStateOf(false) }
    var editingRecord by remember { mutableStateOf<ImportantRecord?>(null) }

    val filtered = remember(records, selectedKind) {
        records.filter { selectedKind == null || it.recordKind == selectedKind }
            .sortedWith(compareBy<ImportantRecord> { it.recordKind.ordinal }.thenBy { it.expiryDate.ifBlank { "9999-12-31" } }.thenBy { it.title })
    }

    LazyColumn(
        modifier = Modifier.fillMaxSize(),
        contentPadding = PaddingValues(start = 16.dp, end = 16.dp, top = 12.dp, bottom = 104.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp),
    ) {
        item {
            SubpageHeader(
                title = "Contactos e documentos",
                subtitle = "Pediatra, emergência e validades úteis (sem palavras-passe)",
                onBack = onBack,
            )
        }
        item {
            SectionHeader(
                title = if (records.isEmpty()) "Dossier da família" else "${records.size} registos",
                actionLabel = "+ Novo registo",
                onAction = {
                    editingRecord = null
                    showSheet = true
                },
            )
        }
        item {
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                FilterChip(selected = selectedKind == null, onClick = { selectedKind = null }, label = { Text("Todos") })
                ImportantRecordKind.entries.forEach { k ->
                    FilterChip(selected = selectedKind == k, onClick = { selectedKind = k }, label = { Text(k.label) })
                }
            }
        }
        if (filtered.isEmpty()) {
            item {
                EmptyStateCard(
                    icon = Icons.Rounded.Badge,
                    title = "Sem contactos ou documentos",
                    description = "Guarda o contacto do pediatra, centro de saúde, seguro e validades de CC/passaporte com aviso antes de expirar.",
                    actionLabel = "Adicionar registo",
                    onAction = {
                        editingRecord = null
                        showSheet = true
                    },
                )
            }
        } else {
            items(filtered, key = { it.id }) { rec ->
                EditorialCard(
                    onClick = {
                        editingRecord = rec
                        showSheet = true
                    },
                ) {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        verticalAlignment = Alignment.CenterVertically,
                    ) {
                        Column(modifier = Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(4.dp)) {
                            PillBadge(text = rec.recordKind.label)
                            Text(rec.title, style = MaterialTheme.typography.titleMedium)
                            if (rec.phone.isNotBlank()) {
                                Text(rec.phone, style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.primary)
                            }
                            if (rec.reference.isNotBlank()) {
                                Text(rec.reference, style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                            }
                            if (rec.expiryDate.isNotBlank()) {
                                Text(
                                    "Validade: ${PtFormat.formatIsoToPt(rec.expiryDate)}",
                                    style = MaterialTheme.typography.bodySmall,
                                    color = MaterialTheme.colorScheme.primary,
                                )
                            }
                            if (rec.notes.isNotBlank()) {
                                Text(rec.notes, style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                            }
                        }
                        if (rec.phone.isNotBlank()) {
                            IconButton(
                                onClick = {
                                    val dial = Intent(Intent.ACTION_DIAL, Uri.parse("tel:${Uri.encode(rec.phone)}"))
                                    try {
                                        context.startActivity(dial)
                                    } catch (_: Exception) {
                                    }
                                },
                            ) {
                                Icon(
                                    imageVector = Icons.Rounded.Call,
                                    contentDescription = "Marcar telefone",
                                    tint = MaterialTheme.colorScheme.primary,
                                )
                            }
                        }
                    }
                }
            }
        }
    }

    if (showSheet) {
        ImportantRecordSheet(
            initial = editingRecord,
            onDismiss = { showSheet = false },
            onDelete = editingRecord?.let { r ->
                {
                    onDeleteRecord(r.id)
                    showSheet = false
                }
            },
            onSave = { title, kind, phone, ref, expiry, notes ->
                onSaveRecord(editingRecord?.id, title, kind, phone, ref, expiry, notes)
                showSheet = false
            },
        )
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
private fun ImportantRecordSheet(
    initial: ImportantRecord?,
    onDismiss: () -> Unit,
    onDelete: (() -> Unit)?,
    onSave: (String, ImportantRecordKind, String, String, String, String) -> Unit,
) {
    var title by remember(initial) { mutableStateOf(initial?.title.orEmpty()) }
    var kind by remember(initial) { mutableStateOf(initial?.recordKind ?: ImportantRecordKind.CONTACTO) }
    var phone by remember(initial) { mutableStateOf(initial?.phone.orEmpty()) }
    var reference by remember(initial) { mutableStateOf(initial?.reference.orEmpty()) }
    var expiryDate by remember(initial) { mutableStateOf(initial?.expiryDate.orEmpty()) }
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
                Text(if (initial == null) "Novo contacto ou documento" else "Editar registo", style = MaterialTheme.typography.headlineSmall)
                if (onDelete != null) {
                    IconButton(onClick = onDelete) {
                        Icon(Icons.Outlined.Delete, contentDescription = "Apagar", tint = MaterialTheme.colorScheme.error)
                    }
                }
            }
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                ImportantRecordKind.entries.forEach { k ->
                    FilterChip(selected = kind == k, onClick = { kind = k }, label = { Text(k.label) })
                }
            }
            OutlinedTextField(
                value = title,
                onValueChange = { title = it },
                label = { Text(if (kind == ImportantRecordKind.CONTACTO) "Nome ou entidade" else "Documento") },
                placeholder = { Text(if (kind == ImportantRecordKind.CONTACTO) "Ex.: Pediatra / Centro de Saúde" else "Ex.: Cartão de Cidadão / Passaporte") },
                singleLine = true,
                shape = RoundedCornerShape(16.dp),
                modifier = Modifier.fillMaxWidth().testTag("record_title_input"),
            )
            if (kind == ImportantRecordKind.CONTACTO) {
                OutlinedTextField(
                    value = phone,
                    onValueChange = { phone = it },
                    label = { Text("Telefone") },
                    singleLine = true,
                    keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Phone),
                    shape = RoundedCornerShape(16.dp),
                    modifier = Modifier.fillMaxWidth(),
                )
            } else {
                IsoDateField("Data de validade", expiryDate, { expiryDate = it })
            }
            OutlinedTextField(
                value = reference,
                onValueChange = { reference = it },
                label = { Text("Referência / nota curta (sem PINs nem senhas)") },
                singleLine = true,
                shape = RoundedCornerShape(16.dp),
                modifier = Modifier.fillMaxWidth(),
            )
            OutlinedTextField(
                value = notes,
                onValueChange = { notes = it },
                label = { Text("Observações (opcional)") },
                shape = RoundedCornerShape(16.dp),
                modifier = Modifier.fillMaxWidth(),
            )
            Button(
                onClick = { onSave(title, kind, phone, reference, expiryDate, notes) },
                enabled = title.isNotBlank(),
                shape = RoundedCornerShape(28.dp),
                modifier = Modifier.fillMaxWidth().height(54.dp).testTag("record_save_button"),
            ) {
                Text("Guardar registo")
            }
        }
    }
}

@Composable
internal fun MaintenanceView(
    items: List<MaintenanceItem>,
    onBack: () -> Unit,
    onSaveItem: (existingId: String?, title: String, kind: MaintenanceKind, dueDate: String, estimatedCost: Double, completed: Boolean, notes: String) -> Unit,
    onToggleItem: (MaintenanceItem) -> Unit,
    onDeleteItem: (String) -> Unit,
) {
    var selectedKind by remember { mutableStateOf<MaintenanceKind?>(null) }
    var showSheet by remember { mutableStateOf(false) }
    var editingItem by remember { mutableStateOf<MaintenanceItem?>(null) }

    val filtered = remember(items, selectedKind) {
        items.filter { selectedKind == null || it.maintenanceKind == selectedKind }
            .sortedWith(compareBy<MaintenanceItem> { it.completed }.thenBy { it.dueDate.ifBlank { "9999-12-31" } }.thenBy { it.title })
    }

    LazyColumn(
        modifier = Modifier.fillMaxSize(),
        contentPadding = PaddingValues(start = 16.dp, end = 16.dp, top = 12.dp, bottom = 104.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp),
    ) {
        item {
            SubpageHeader(
                title = "Manutenção carro e casa",
                subtitle = "IUC, inspeção, revisões, caldeira e garantias",
                onBack = onBack,
            )
        }
        item {
            SectionHeader(
                title = if (items.isEmpty()) "Calendário técnico" else "${items.count { !it.completed }} por tratar",
                actionLabel = "+ Nova manutenção",
                onAction = {
                    editingItem = null
                    showSheet = true
                },
            )
        }
        item {
            Row(
                modifier = Modifier.fillMaxWidth().horizontalScroll(rememberScrollState()),
                horizontalArrangement = Arrangement.spacedBy(8.dp),
            ) {
                FilterChip(selected = selectedKind == null, onClick = { selectedKind = null }, label = { Text("Todas") })
                MaintenanceKind.entries.forEach { k ->
                    FilterChip(selected = selectedKind == k, onClick = { selectedKind = k }, label = { Text(k.label) })
                }
            }
        }
        if (filtered.isEmpty()) {
            item {
                EmptyStateCard(
                    icon = Icons.Rounded.Build,
                    title = "Sem manutenções registadas",
                    description = "Adiciona datas de inspeção do carro, IUC, revisões ou filtros da casa para receberes aviso antes do prazo.",
                    actionLabel = "Adicionar manutenção",
                    onAction = {
                        editingItem = null
                        showSheet = true
                    },
                )
            }
        } else {
            items(filtered, key = { it.id }) { m ->
                EditorialCard(
                    onClick = {
                        editingItem = m
                        showSheet = true
                    },
                    containerColor = if (m.completed) MaterialTheme.colorScheme.surfaceContainerLow
                    else MaterialTheme.colorScheme.surfaceContainerLowest,
                ) {
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        IconButton(onClick = { onToggleItem(m) }) {
                            Icon(
                                imageVector = if (m.completed) Icons.Rounded.CheckCircle else Icons.Rounded.RadioButtonUnchecked,
                                contentDescription = if (m.completed) "Concluída" else "Marcar concluída",
                                tint = if (m.completed) MaterialTheme.colorScheme.secondary else MaterialTheme.colorScheme.primary,
                            )
                        }
                        Column(modifier = Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(3.dp)) {
                            PillBadge(text = m.maintenanceKind.label)
                            Text(
                                text = m.title,
                                style = MaterialTheme.typography.titleSmall,
                                textDecoration = if (m.completed) TextDecoration.LineThrough else TextDecoration.None,
                            )
                            if (m.dueDate.isNotBlank()) {
                                Text(
                                    text = "Prazo: ${PtFormat.formatIsoToPt(m.dueDate)}",
                                    style = MaterialTheme.typography.bodySmall,
                                    color = MaterialTheme.colorScheme.primary,
                                )
                            }
                            if (m.notes.isNotBlank()) {
                                Text(m.notes, style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                            }
                        }
                        if (m.estimatedCost > 0) {
                            Text(PtFormat.eur(m.estimatedCost), style = MaterialTheme.typography.titleSmall)
                        }
                    }
                }
            }
        }
    }

    if (showSheet) {
        MaintenanceSheet(
            initial = editingItem,
            onDismiss = { showSheet = false },
            onDelete = editingItem?.let { m ->
                {
                    onDeleteItem(m.id)
                    showSheet = false
                }
            },
            onSave = { title, kind, dueDate, cost, completed, notes ->
                onSaveItem(editingItem?.id, title, kind, dueDate, cost, completed, notes)
                showSheet = false
            },
        )
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
private fun MaintenanceSheet(
    initial: MaintenanceItem?,
    onDismiss: () -> Unit,
    onDelete: (() -> Unit)?,
    onSave: (String, MaintenanceKind, String, Double, Boolean, String) -> Unit,
) {
    var title by remember(initial) { mutableStateOf(initial?.title.orEmpty()) }
    var kind by remember(initial) { mutableStateOf(initial?.maintenanceKind ?: MaintenanceKind.CARRO) }
    var dueDate by remember(initial) { mutableStateOf(initial?.dueDate.orEmpty()) }
    var costText by remember(initial) { mutableStateOf(if (initial != null && initial.estimatedCost > 0) initial.estimatedCost.toString() else "") }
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
                Text(if (initial == null) "Nova manutenção" else "Editar manutenção", style = MaterialTheme.typography.headlineSmall)
                if (onDelete != null) {
                    IconButton(onClick = onDelete) {
                        Icon(Icons.Outlined.Delete, contentDescription = "Apagar", tint = MaterialTheme.colorScheme.error)
                    }
                }
            }
            Row(
                modifier = Modifier.fillMaxWidth().horizontalScroll(rememberScrollState()),
                horizontalArrangement = Arrangement.spacedBy(8.dp),
            ) {
                MaintenanceKind.entries.forEach { k ->
                    FilterChip(selected = kind == k, onClick = { kind = k }, label = { Text(k.label) })
                }
            }
            OutlinedTextField(
                value = title,
                onValueChange = { title = it },
                label = { Text("Descrição") },
                placeholder = { Text("Ex.: IUC, Inspeção periódica, Revisão caldeira") },
                singleLine = true,
                shape = RoundedCornerShape(16.dp),
                modifier = Modifier.fillMaxWidth().testTag("maintenance_title_input"),
            )
            IsoDateField("Data / Prazo", dueDate, { dueDate = it })
            OutlinedTextField(
                value = costText,
                onValueChange = { costText = it },
                label = { Text("Custo estimado (€)") },
                singleLine = true,
                keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Decimal),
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
                onClick = { onSave(title, kind, dueDate, parseEuroInput(costText), completed, notes) },
                enabled = title.isNotBlank(),
                shape = RoundedCornerShape(28.dp),
                modifier = Modifier.fillMaxWidth().height(54.dp).testTag("maintenance_save_button"),
            ) {
                Text("Guardar manutenção")
            }
        }
    }
}
