package com.example.ui.screens

import androidx.activity.compose.BackHandler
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
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.rounded.ArrowBack
import androidx.compose.material.icons.automirrored.rounded.KeyboardArrowRight
import androidx.compose.material.icons.automirrored.rounded.Logout
import androidx.compose.material.icons.outlined.Delete
import androidx.compose.material.icons.rounded.Badge
import androidx.compose.material.icons.rounded.Build
import androidx.compose.material.icons.rounded.CalendarMonth
import androidx.compose.material.icons.rounded.CheckCircle
import androidx.compose.material.icons.rounded.CleaningServices
import androidx.compose.material.icons.rounded.ContentCopy
import androidx.compose.material.icons.rounded.DarkMode
import androidx.compose.material.icons.rounded.Download
import androidx.compose.material.icons.rounded.EditNote
import androidx.compose.material.icons.rounded.EventAvailable
import androidx.compose.material.icons.rounded.Group
import androidx.compose.material.icons.rounded.Lock
import androidx.compose.material.icons.rounded.MenuBook
import androidx.compose.material.icons.rounded.PictureAsPdf
import androidx.compose.material.icons.rounded.RadioButtonUnchecked
import androidx.compose.material.icons.rounded.RestaurantMenu
import androidx.compose.material.icons.rounded.Settings
import androidx.compose.material.icons.rounded.ShoppingBasket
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
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.platform.LocalClipboardManager
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.AnnotatedString
import androidx.compose.ui.text.style.TextDecoration
import androidx.compose.ui.unit.dp
import com.example.data.CoupleDate
import com.example.data.CoupleDateKind
import com.example.data.Family
import com.example.data.FamilyRecipe
import com.example.data.HomeTask
import com.example.data.ImportantRecord
import com.example.data.ImportantRecordKind
import com.example.data.InviteCode
import com.example.data.MaintenanceItem
import com.example.data.MaintenanceKind
import com.example.data.MealDay
import com.example.data.MonthlyReview
import com.example.data.NotificationSettings
import com.example.data.OwnerRole
import com.example.data.PinLockConfig
import com.example.data.PtFormat
import com.example.data.ShoppingItem
import com.example.data.TaskFrequency
import com.example.ui.components.EditorialCard
import com.example.ui.components.EmptyStateCard
import com.example.ui.components.PillBadge
import com.example.ui.components.SectionHeader
import com.example.ui.theme.ThemeMode

enum class MaisSubpage {
    MENU, MEALS, RECIPES, SHOPPING, HOME_TASKS, COUPLE_DATES, RECORDS, MAINTENANCE, REVIEW, SETTINGS
}

@Composable
fun MaisScreen(
    family: Family,
    currentUserId: String,
    activeInvites: List<InviteCode>,
    meals: List<MealDay>,
    recipes: List<FamilyRecipe>,
    shopping: List<ShoppingItem>,
    homeTasks: List<HomeTask>,
    coupleDates: List<CoupleDate>,
    importantRecords: List<ImportantRecord>,
    maintenanceItems: List<MaintenanceItem>,
    reviews: List<MonthlyReview>,
    themeMode: ThemeMode,
    pinConfig: PinLockConfig,
    notificationSettings: NotificationSettings,
    initialSubpage: MaisSubpage = MaisSubpage.MENU,
    onSubpageConsumed: () -> Unit = {},
    onSaveMealDay: (dayKey: String, dayIndex: Int, lunch: String, dinner: String, exists: Boolean) -> Unit,
    onSaveRecipe: (existingId: String?, title: String, freezable: Boolean, ingredients: List<String>, notes: String) -> Unit,
    onDeleteRecipe: (String) -> Unit,
    onSendRecipeIngredientsToShopping: (List<String>) -> Unit,
    onAddShoppingItem: (name: String, quantity: String) -> Unit,
    onToggleShoppingItem: (ShoppingItem) -> Unit,
    onDeleteShoppingItem: (String) -> Unit,
    onClearCheckedShopping: () -> Unit,
    onSaveHomeTask: (existingId: String?, title: String, frequency: TaskFrequency, owner: OwnerRole, room: String, done: Boolean) -> Unit,
    onToggleHomeTask: (HomeTask) -> Unit,
    onResetDoneHomeTasks: () -> Unit,
    onDeleteHomeTask: (String) -> Unit,
    onSaveCoupleDate: (existingId: String?, title: String, kind: CoupleDateKind, date: String, who: String, notes: String) -> Unit,
    onDeleteCoupleDate: (String) -> Unit,
    onSaveImportantRecord: (existingId: String?, title: String, kind: ImportantRecordKind, phone: String, reference: String, expiryDate: String, notes: String) -> Unit,
    onDeleteImportantRecord: (String) -> Unit,
    onSaveMaintenanceItem: (existingId: String?, title: String, kind: MaintenanceKind, dueDate: String, estimatedCost: Double, completed: Boolean, notes: String) -> Unit,
    onToggleMaintenanceItem: (MaintenanceItem) -> Unit,
    onDeleteMaintenanceItem: (String) -> Unit,
    onSaveMonthlyReview: (yearMonth: String, wentWell: String, toAdjust: String, exists: Boolean) -> Unit,
    onGenerateInvite: () -> Unit,
    onRevokeInvite: (String) -> Unit,
    onUpdateFamilyDetails: (name: String, babyName: String) -> Unit,
    onSetThemeMode: (ThemeMode) -> Unit,
    onConfigurePin: () -> Unit,
    onDisablePin: () -> Unit,
    onLockNow: () -> Unit,
    onUpdateNotificationSettings: ((NotificationSettings) -> NotificationSettings) -> Unit,
    onTestNotification: () -> Unit,
    onExportCsv: () -> Unit,
    onExportIcs: () -> Unit,
    onExportPdf: () -> Unit,
    onShowMessage: (String) -> Unit,
    onSignOut: () -> Unit,
) {
    var subpage by remember(initialSubpage) { mutableStateOf(initialSubpage) }

    if (subpage != MaisSubpage.MENU) {
        BackHandler {
            subpage = MaisSubpage.MENU
            onSubpageConsumed()
        }
    }

    when (subpage) {
        MaisSubpage.MENU -> MaisMenuView(
            family = family,
            recipesCount = recipes.size,
            shoppingCount = shopping.count { !it.checked },
            pendingHomeTasksCount = homeTasks.count { !it.done },
            coupleDatesCount = coupleDates.size,
            recordsCount = importantRecords.size,
            pendingMaintenanceCount = maintenanceItems.count { !it.completed },
            onOpen = { subpage = it },
            onExportCsv = onExportCsv,
            onExportIcs = onExportIcs,
            onExportPdf = onExportPdf,
        )
        MaisSubpage.MEALS -> MealsView(
            meals = meals,
            onBack = { subpage = MaisSubpage.MENU },
            onSaveMealDay = onSaveMealDay,
        )
        MaisSubpage.RECIPES -> RecipesView(
            recipes = recipes,
            meals = meals,
            onBack = { subpage = MaisSubpage.MENU },
            onSaveRecipe = onSaveRecipe,
            onDeleteRecipe = onDeleteRecipe,
            onSendIngredientsToShopping = onSendRecipeIngredientsToShopping,
            onApplyRecipeToMealPlan = { dayKey, dayIndex, isLunch, title, existing ->
                val lunch = if (isLunch) title else existing?.lunch.orEmpty()
                val dinner = if (!isLunch) title else existing?.dinner.orEmpty()
                onSaveMealDay(dayKey, dayIndex, lunch, dinner, existing != null)
            },
        )
        MaisSubpage.SHOPPING -> ShoppingView(
            items = shopping,
            onBack = { subpage = MaisSubpage.MENU },
            onAdd = onAddShoppingItem,
            onToggle = onToggleShoppingItem,
            onDelete = onDeleteShoppingItem,
            onClearChecked = onClearCheckedShopping,
        )
        MaisSubpage.HOME_TASKS -> HomeTasksView(
            tasks = homeTasks,
            onBack = { subpage = MaisSubpage.MENU },
            onSaveTask = onSaveHomeTask,
            onToggleTask = onToggleHomeTask,
            onResetDoneTasks = onResetDoneHomeTasks,
            onDeleteTask = onDeleteHomeTask,
        )
        MaisSubpage.COUPLE_DATES -> CoupleDatesView(
            dates = coupleDates,
            onBack = { subpage = MaisSubpage.MENU },
            onSaveDate = onSaveCoupleDate,
            onDeleteDate = onDeleteCoupleDate,
        )
        MaisSubpage.RECORDS -> ImportantRecordsView(
            records = importantRecords,
            onBack = { subpage = MaisSubpage.MENU },
            onSaveRecord = onSaveImportantRecord,
            onDeleteRecord = onDeleteImportantRecord,
        )
        MaisSubpage.MAINTENANCE -> MaintenanceView(
            items = maintenanceItems,
            onBack = { subpage = MaisSubpage.MENU },
            onSaveItem = onSaveMaintenanceItem,
            onToggleItem = onToggleMaintenanceItem,
            onDeleteItem = onDeleteMaintenanceItem,
        )
        MaisSubpage.REVIEW -> MonthlyReviewView(
            reviews = reviews,
            onBack = { subpage = MaisSubpage.MENU },
            onSave = onSaveMonthlyReview,
        )
        MaisSubpage.SETTINGS -> SettingsView(
            family = family,
            currentUserId = currentUserId,
            activeInvites = activeInvites,
            themeMode = themeMode,
            pinConfig = pinConfig,
            notificationSettings = notificationSettings,
            onBack = { subpage = MaisSubpage.MENU },
            onGenerateInvite = onGenerateInvite,
            onRevokeInvite = onRevokeInvite,
            onUpdateFamilyDetails = onUpdateFamilyDetails,
            onSetThemeMode = onSetThemeMode,
            onConfigurePin = onConfigurePin,
            onDisablePin = onDisablePin,
            onLockNow = onLockNow,
            onUpdateNotificationSettings = onUpdateNotificationSettings,
            onTestNotification = onTestNotification,
            onShowMessage = onShowMessage,
            onSignOut = onSignOut,
        )
    }
}

@Composable
internal fun SubpageHeader(title: String, subtitle: String? = null, onBack: () -> Unit) {
    Row(
        modifier = Modifier.fillMaxWidth(),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        IconButton(onClick = onBack) {
            Icon(Icons.AutoMirrored.Rounded.ArrowBack, contentDescription = "Voltar")
        }
        Column(modifier = Modifier.weight(1f)) {
            Text(title, style = MaterialTheme.typography.headlineMedium)
            if (!subtitle.isNullOrBlank()) {
                Text(
                    subtitle,
                    style = MaterialTheme.typography.bodySmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                )
            }
        }
    }
}

@Composable
private fun MaisMenuView(
    family: Family,
    recipesCount: Int,
    shoppingCount: Int,
    pendingHomeTasksCount: Int,
    coupleDatesCount: Int,
    recordsCount: Int,
    pendingMaintenanceCount: Int,
    onOpen: (MaisSubpage) -> Unit,
    onExportCsv: () -> Unit,
    onExportIcs: () -> Unit,
    onExportPdf: () -> Unit,
) {
    LazyColumn(
        modifier = Modifier.fillMaxSize(),
        contentPadding = PaddingValues(start = 20.dp, end = 20.dp, top = 18.dp, bottom = 104.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp),
    ) {
        item {
            Column(modifier = Modifier.padding(bottom = 6.dp)) {
                Text("Mais", style = MaterialTheme.typography.displayMedium)
                Text(
                    "Rotina semanal, dossier e definições de ${family.name}",
                    style = MaterialTheme.typography.bodyMedium,
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                )
            }
        }

        item {
            MenuRowCard(
                icon = Icons.Rounded.RestaurantMenu,
                title = "Refeições da semana",
                subtitle = "Almoços e jantares de segunda a domingo",
                onClick = { onOpen(MaisSubpage.MEALS) },
            )
        }
        item {
            MenuRowCard(
                icon = Icons.Rounded.MenuBook,
                title = "Receitas favoritas",
                subtitle = if (recipesCount == 0) "Ligadas à lista de compras" else "$recipesCount receitas guardadas",
                onClick = { onOpen(MaisSubpage.RECIPES) },
            )
        }
        item {
            MenuRowCard(
                icon = Icons.Rounded.ShoppingBasket,
                title = "Lista de compras",
                subtitle = if (shoppingCount == 0) "Lista vazia" else "$shoppingCount por comprar",
                onClick = { onOpen(MaisSubpage.SHOPPING) },
            )
        }
        item {
            MenuRowCard(
                icon = Icons.Rounded.CleaningServices,
                title = "Tarefas da casa",
                subtitle = if (pendingHomeTasksCount == 0) "Rotinas semanais e manutenção" else "$pendingHomeTasksCount pendentes",
                onClick = { onOpen(MaisSubpage.HOME_TASKS) },
            )
        }
        item {
            MenuRowCard(
                icon = Icons.Rounded.EventAvailable,
                title = "Agenda e rede de apoio",
                subtitle = if (coupleDatesCount == 0) "Folgas, férias, apoio com a bebé e tempo a dois" else "$coupleDatesCount datas marcadas",
                onClick = { onOpen(MaisSubpage.COUPLE_DATES) },
            )
        }
        item {
            MenuRowCard(
                icon = Icons.Rounded.Badge,
                title = "Contactos e documentos",
                subtitle = if (recordsCount == 0) "Pediatra, emergência e validades" else "$recordsCount registos guardados",
                onClick = { onOpen(MaisSubpage.RECORDS) },
            )
        }
        item {
            MenuRowCard(
                icon = Icons.Rounded.Build,
                title = "Manutenção carro e casa",
                subtitle = if (pendingMaintenanceCount == 0) "IUC, inspeção, revisões e caldeira" else "$pendingMaintenanceCount por tratar",
                onClick = { onOpen(MaisSubpage.MAINTENANCE) },
            )
        }
        item {
            MenuRowCard(
                icon = Icons.Rounded.EditNote,
                title = "Revisão mensal (5 min)",
                subtitle = "O que correu bem e o que ajustar",
                onClick = { onOpen(MaisSubpage.REVIEW) },
            )
        }

        item { Spacer(modifier = Modifier.height(6.dp)) }
        item { SectionHeader("Exportar dados") }
        item {
            MenuRowCard(
                icon = Icons.Rounded.PictureAsPdf,
                title = "Retrospetiva 2027 (PDF)",
                subtitle = "Resumo imprimível de objetivos, finanças, bebé e revisões",
                onClick = onExportPdf,
            )
        }
        item {
            MenuRowCard(
                icon = Icons.Rounded.Download,
                title = "Exportar CSV",
                subtitle = "Todos os registos em formato folha de cálculo",
                onClick = onExportCsv,
            )
        }
        item {
            MenuRowCard(
                icon = Icons.Rounded.CalendarMonth,
                title = "Adicionar datas ao calendário (.ics)",
                subtitle = "Prazos, renovações, validades, manutenção e consultas",
                onClick = onExportIcs,
            )
        }

        item { Spacer(modifier = Modifier.height(6.dp)) }
        item { SectionHeader("Definições") }
        item {
            MenuRowCard(
                icon = Icons.Rounded.Settings,
                title = "Família, tema e notificações",
                subtitle = "${family.memberUids.size}/2 membros · convite, PIN e alertas",
                onClick = { onOpen(MaisSubpage.SETTINGS) },
            )
        }
    }
}

@Composable
private fun MenuRowCard(
    icon: ImageVector,
    title: String,
    subtitle: String,
    onClick: () -> Unit,
) {
    EditorialCard(onClick = onClick) {
        Row(
            modifier = Modifier.fillMaxWidth(),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(14.dp),
        ) {
            Surface(
                shape = RoundedCornerShape(14.dp),
                color = MaterialTheme.colorScheme.primaryContainer.copy(alpha = 0.6f),
            ) {
                Icon(
                    imageVector = icon,
                    contentDescription = null,
                    tint = MaterialTheme.colorScheme.primary,
                    modifier = Modifier.padding(10.dp).size(22.dp),
                )
            }
            Column(modifier = Modifier.weight(1f)) {
                Text(title, style = MaterialTheme.typography.titleMedium)
                Text(
                    subtitle,
                    style = MaterialTheme.typography.bodySmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                )
            }
            Icon(
                Icons.AutoMirrored.Rounded.KeyboardArrowRight,
                contentDescription = null,
                tint = MaterialTheme.colorScheme.onSurfaceVariant,
            )
        }
    }
}

@Composable
private fun MealsView(
    meals: List<MealDay>,
    onBack: () -> Unit,
    onSaveMealDay: (dayKey: String, dayIndex: Int, lunch: String, dinner: String, exists: Boolean) -> Unit,
) {
    var editingDay by remember { mutableStateOf<Triple<String, String, Int>?>(null) }
    val mealMap = remember(meals) { meals.associateBy { it.id } }

    LazyColumn(
        modifier = Modifier.fillMaxSize(),
        contentPadding = PaddingValues(start = 16.dp, end = 16.dp, top = 12.dp, bottom = 104.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp),
    ) {
        item { SubpageHeader("Refeições da semana", "Toca num dia para editar", onBack) }
        items(PtFormat.weekDays.mapIndexed { i, p -> Triple(p.first, p.second, i) }, key = { it.first }) { (key, label, idx) ->
            val current = mealMap[key]
            EditorialCard(onClick = { editingDay = Triple(key, label, idx) }) {
                Column(verticalArrangement = Arrangement.spacedBy(4.dp)) {
                    Text(label, style = MaterialTheme.typography.titleMedium, color = MaterialTheme.colorScheme.primary)
                    Text(
                        text = "Almoço: ${current?.lunch?.ifBlank { "—" } ?: "—"}",
                        style = MaterialTheme.typography.bodyMedium,
                    )
                    Text(
                        text = "Jantar: ${current?.dinner?.ifBlank { "—" } ?: "—"}",
                        style = MaterialTheme.typography.bodyMedium,
                    )
                }
            }
        }
    }

    if (editingDay != null) {
        val (key, label, idx) = editingDay!!
        val existing = mealMap[key]
        MealDaySheet(
            dayLabel = label,
            initialLunch = existing?.lunch.orEmpty(),
            initialDinner = existing?.dinner.orEmpty(),
            onDismiss = { editingDay = null },
            onSave = { lunch, dinner ->
                onSaveMealDay(key, idx, lunch, dinner, existing != null)
                editingDay = null
            },
        )
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
private fun MealDaySheet(
    dayLabel: String,
    initialLunch: String,
    initialDinner: String,
    onDismiss: () -> Unit,
    onSave: (String, String) -> Unit,
) {
    var lunch by remember { mutableStateOf(initialLunch) }
    var dinner by remember { mutableStateOf(initialDinner) }
    ModalBottomSheet(onDismissRequest = onDismiss) {
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .padding(horizontal = 24.dp)
                .padding(bottom = 32.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp),
        ) {
            Text(dayLabel, style = MaterialTheme.typography.headlineSmall)
            OutlinedTextField(
                value = lunch, onValueChange = { lunch = it },
                label = { Text("Almoço") }, singleLine = true, shape = RoundedCornerShape(16.dp),
                modifier = Modifier.fillMaxWidth(),
            )
            OutlinedTextField(
                value = dinner, onValueChange = { dinner = it },
                label = { Text("Jantar") }, singleLine = true, shape = RoundedCornerShape(16.dp),
                modifier = Modifier.fillMaxWidth(),
            )
            Button(
                onClick = { onSave(lunch, dinner) },
                shape = RoundedCornerShape(28.dp),
                modifier = Modifier.fillMaxWidth().height(54.dp),
            ) { Text("Guardar refeições") }
        }
    }
}

@Composable
private fun ShoppingView(
    items: List<ShoppingItem>,
    onBack: () -> Unit,
    onAdd: (String, String) -> Unit,
    onToggle: (ShoppingItem) -> Unit,
    onDelete: (String) -> Unit,
    onClearChecked: () -> Unit,
) {
    var name by remember { mutableStateOf("") }
    var qty by remember { mutableStateOf("") }
    val pending = remember(items) { items.filter { !it.checked } }
    val checked = remember(items) { items.filter { it.checked } }

    LazyColumn(
        modifier = Modifier.fillMaxSize(),
        contentPadding = PaddingValues(start = 16.dp, end = 16.dp, top = 12.dp, bottom = 104.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp),
    ) {
        item { SubpageHeader("Lista de compras", "Sincronizada entre os dois", onBack) }
        item {
            EditorialCard {
                Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        OutlinedTextField(
                            value = name, onValueChange = { name = it },
                            label = { Text("Artigo") }, singleLine = true, shape = RoundedCornerShape(16.dp),
                            modifier = Modifier.weight(2f).testTag("shopping_name_input"),
                        )
                        OutlinedTextField(
                            value = qty, onValueChange = { qty = it },
                            label = { Text("Qtd") }, singleLine = true, shape = RoundedCornerShape(16.dp),
                            modifier = Modifier.weight(1f),
                        )
                    }
                    Button(
                        onClick = {
                            onAdd(name, qty)
                            name = ""
                            qty = ""
                        },
                        enabled = name.isNotBlank(),
                        shape = RoundedCornerShape(24.dp),
                        modifier = Modifier.fillMaxWidth().height(48.dp),
                    ) { Text("Adicionar à lista") }
                }
            }
        }
        if (items.isEmpty()) {
            item {
                EmptyStateCard(
                    icon = Icons.Rounded.ShoppingBasket,
                    title = "Lista de compras vazia",
                    description = "Adiciona aqui o que faltar em casa — aparece logo no telemóvel do outro.",
                )
            }
        } else {
            items(pending, key = { it.id }) { item ->
                ShoppingRow(item, onToggle = { onToggle(item) }, onDelete = { onDelete(item.id) })
            }
            if (checked.isNotEmpty()) {
                item {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically,
                    ) {
                        Text("Comprados (${checked.size})", style = MaterialTheme.typography.labelLarge)
                        TextButton(onClick = onClearChecked) { Text("Limpar comprados") }
                    }
                }
                items(checked, key = { it.id }) { item ->
                    ShoppingRow(item, onToggle = { onToggle(item) }, onDelete = { onDelete(item.id) })
                }
            }
        }
    }
}

@Composable
private fun ShoppingRow(item: ShoppingItem, onToggle: () -> Unit, onDelete: () -> Unit) {
    Surface(
        shape = RoundedCornerShape(18.dp),
        color = if (item.checked) MaterialTheme.colorScheme.surfaceContainerLow
        else MaterialTheme.colorScheme.surfaceContainerLowest,
        modifier = Modifier.fillMaxWidth(),
    ) {
        Row(verticalAlignment = Alignment.CenterVertically, modifier = Modifier.padding(horizontal = 4.dp, vertical = 2.dp)) {
            IconButton(onClick = onToggle) {
                Icon(
                    imageVector = if (item.checked) Icons.Rounded.CheckCircle else Icons.Rounded.RadioButtonUnchecked,
                    contentDescription = if (item.checked) "Comprado" else "Marcar comprado",
                    tint = if (item.checked) MaterialTheme.colorScheme.secondary else MaterialTheme.colorScheme.primary,
                )
            }
            Text(
                text = if (item.quantity.isNotBlank()) "${item.name} (${item.quantity})" else item.name,
                style = MaterialTheme.typography.bodyLarge,
                textDecoration = if (item.checked) TextDecoration.LineThrough else TextDecoration.None,
                color = if (item.checked) MaterialTheme.colorScheme.onSurfaceVariant else MaterialTheme.colorScheme.onBackground,
                modifier = Modifier.weight(1f),
            )
            IconButton(onClick = onDelete) {
                Icon(Icons.Outlined.Delete, contentDescription = "Apagar", modifier = Modifier.size(18.dp))
            }
        }
    }
}

@Composable
private fun MonthlyReviewView(
    reviews: List<MonthlyReview>,
    onBack: () -> Unit,
    onSave: (yearMonth: String, wentWell: String, toAdjust: String, exists: Boolean) -> Unit,
) {
    var selectedMonth by remember { mutableIntStateOf(1) }
    val yearMonth = remember(selectedMonth) { "2027-%02d".format(selectedMonth) }
    val existing = remember(reviews, yearMonth) { reviews.firstOrNull { it.yearMonth == yearMonth || it.id == yearMonth } }

    var wentWell by remember(existing, yearMonth) { mutableStateOf(existing?.wentWell.orEmpty()) }
    var toAdjust by remember(existing, yearMonth) { mutableStateOf(existing?.toAdjust.orEmpty()) }

    LazyColumn(
        modifier = Modifier.fillMaxSize(),
        contentPadding = PaddingValues(start = 16.dp, end = 16.dp, top = 12.dp, bottom = 104.dp),
        verticalArrangement = Arrangement.spacedBy(14.dp),
    ) {
        item { SubpageHeader("Revisão mensal", "5 minutos para celebrar e ajustar", onBack) }
        item {
            Row(
                modifier = Modifier.fillMaxWidth().horizontalScroll(rememberScrollState()),
                horizontalArrangement = Arrangement.spacedBy(8.dp),
            ) {
                (1..12).forEach { m ->
                    FilterChip(
                        selected = selectedMonth == m,
                        onClick = { selectedMonth = m },
                        label = { Text(PtFormat.shortMonthName(m)) },
                    )
                }
            }
        }
        item {
            EditorialCard {
                Column(verticalArrangement = Arrangement.spacedBy(14.dp)) {
                    Text(PtFormat.formatYearMonthToPt(yearMonth), style = MaterialTheme.typography.headlineSmall)
                    OutlinedTextField(
                        value = wentWell, onValueChange = { wentWell = it },
                        label = { Text("O que correu bem") },
                        minLines = 3,
                        shape = RoundedCornerShape(16.dp),
                        modifier = Modifier.fillMaxWidth(),
                    )
                    OutlinedTextField(
                        value = toAdjust, onValueChange = { toAdjust = it },
                        label = { Text("O que ajustar no próximo mês") },
                        minLines = 3,
                        shape = RoundedCornerShape(16.dp),
                        modifier = Modifier.fillMaxWidth(),
                    )
                    Button(
                        onClick = { onSave(yearMonth, wentWell, toAdjust, existing != null) },
                        shape = RoundedCornerShape(28.dp),
                        modifier = Modifier.fillMaxWidth().height(54.dp),
                    ) { Text("Guardar revisão") }
                }
            }
        }
    }
}

@Composable
private fun SettingsView(
    family: Family,
    currentUserId: String,
    activeInvites: List<InviteCode>,
    themeMode: ThemeMode,
    pinConfig: PinLockConfig,
    notificationSettings: NotificationSettings,
    onBack: () -> Unit,
    onGenerateInvite: () -> Unit,
    onRevokeInvite: (String) -> Unit,
    onUpdateFamilyDetails: (String, String) -> Unit,
    onSetThemeMode: (ThemeMode) -> Unit,
    onConfigurePin: () -> Unit,
    onDisablePin: () -> Unit,
    onLockNow: () -> Unit,
    onUpdateNotificationSettings: ((NotificationSettings) -> NotificationSettings) -> Unit,
    onTestNotification: () -> Unit,
    onShowMessage: (String) -> Unit,
    onSignOut: () -> Unit,
) {
    val clipboard = LocalClipboardManager.current
    var familyName by remember(family.name) { mutableStateOf(family.name) }
    var babyName by remember(family.babyName) { mutableStateOf(family.babyName) }
    val isOwner = family.ownerUid == currentUserId

    LazyColumn(
        modifier = Modifier.fillMaxSize(),
        contentPadding = PaddingValues(start = 16.dp, end = 16.dp, top = 12.dp, bottom = 104.dp),
        verticalArrangement = Arrangement.spacedBy(14.dp),
    ) {
        item { SubpageHeader("Definições", "Família, aparência e conta", onBack) }

        // Family Members & Invite
        item {
            EditorialCard {
                Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
                    Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        Icon(Icons.Rounded.Group, contentDescription = null, tint = MaterialTheme.colorScheme.primary)
                        Text("Família (${family.memberUids.size}/2 membros)", style = MaterialTheme.typography.titleMedium)
                    }
                    Text(
                        text = "• ${family.ownerName}" + if (family.partnerName.isNotBlank()) "\n• ${family.partnerName}" else "\n• À espera do 2.º membro",
                        style = MaterialTheme.typography.bodyMedium,
                        color = MaterialTheme.colorScheme.onSurfaceVariant,
                    )

                    if (isOwner && family.memberUids.size < 2) {
                        if (activeInvites.isEmpty()) {
                            Button(
                                onClick = onGenerateInvite,
                                shape = RoundedCornerShape(24.dp),
                                modifier = Modifier.fillMaxWidth().height(50.dp).testTag("generate_invite_button"),
                            ) {
                                Text("Gerar código de convite (uso único)")
                            }
                        } else {
                            activeInvites.forEach { inv ->
                                Surface(
                                    color = MaterialTheme.colorScheme.primaryContainer.copy(alpha = 0.6f),
                                    shape = RoundedCornerShape(16.dp),
                                    modifier = Modifier.fillMaxWidth(),
                                ) {
                                    Row(
                                        modifier = Modifier.padding(horizontal = 14.dp, vertical = 10.dp),
                                        verticalAlignment = Alignment.CenterVertically,
                                    ) {
                                        Column(modifier = Modifier.weight(1f)) {
                                            Text("Código ativo", style = MaterialTheme.typography.labelSmall)
                                            Text(inv.code, style = MaterialTheme.typography.headlineSmall, color = MaterialTheme.colorScheme.primary)
                                        }
                                        IconButton(onClick = {
                                            clipboard.setText(AnnotatedString(inv.code))
                                            onShowMessage("Código copiado.")
                                        }) {
                                            Icon(Icons.Rounded.ContentCopy, contentDescription = "Copiar código")
                                        }
                                        TextButton(onClick = { onRevokeInvite(inv.code) }) {
                                            Text("Anular")
                                        }
                                    }
                                }
                            }
                        }
                    }

                    OutlinedTextField(
                        value = familyName, onValueChange = { familyName = it },
                        label = { Text("Nome da família") }, singleLine = true, shape = RoundedCornerShape(16.dp),
                        modifier = Modifier.fillMaxWidth(),
                    )
                    OutlinedTextField(
                        value = babyName, onValueChange = { babyName = it },
                        label = { Text("Nome ou alcunha da bebé") }, singleLine = true, shape = RoundedCornerShape(16.dp),
                        modifier = Modifier.fillMaxWidth(),
                    )
                    OutlinedButton(
                        onClick = { onUpdateFamilyDetails(familyName, babyName) },
                        enabled = familyName.isNotBlank(),
                        shape = RoundedCornerShape(24.dp),
                        modifier = Modifier.fillMaxWidth().height(48.dp),
                    ) { Text("Guardar alterações") }
                }
            }
        }

        // Theme (permanent Monochrome Dark — V2.0)
        item {
            EditorialCard {
                Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    Row(
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(8.dp),
                    ) {
                        Icon(
                            imageVector = Icons.Rounded.DarkMode,
                            contentDescription = null,
                            tint = MaterialTheme.colorScheme.primary,
                        )
                        Text("Aparência · Monochrome Dark", style = MaterialTheme.typography.titleMedium)
                    }
                    Text(
                        text = "Modo escuro monocromático permanente (#090909 · #141414 · #1E1E1E · #FFFFFF), independente das definições do telemóvel.",
                        style = MaterialTheme.typography.bodySmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant,
                    )
                }
            }
        }

        // Phone + 4-digit PIN security
        item {
            EditorialCard {
                Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                    Row(
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(8.dp),
                    ) {
                        Icon(
                            imageVector = Icons.Rounded.Lock,
                            contentDescription = null,
                            tint = MaterialTheme.colorScheme.primary,
                        )
                        Text("Acesso com telemóvel e PIN", style = MaterialTheme.typography.titleMedium)
                    }
                    Text(
                        text = if (pinConfig.enabled && pinConfig.normalizedPhone.isNotBlank()) {
                            "Ativo · ${pinConfig.maskedPhone} · PIN de 4 dígitos"
                        } else {
                            "Desativado · define o teu telemóvel e PIN de 4 dígitos para acesso rápido."
                        },
                        style = MaterialTheme.typography.bodySmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant,
                    )
                    Button(
                        onClick = onConfigurePin,
                        shape = RoundedCornerShape(24.dp),
                        modifier = Modifier
                            .fillMaxWidth()
                            .height(48.dp)
                            .testTag("settings_configure_pin_button"),
                    ) {
                        Text(if (pinConfig.enabled) "Alterar telemóvel ou PIN" else "Configurar telemóvel e PIN")
                    }
                    if (pinConfig.enabled) {
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.spacedBy(8.dp),
                        ) {
                            OutlinedButton(
                                onClick = onLockNow,
                                shape = RoundedCornerShape(24.dp),
                                modifier = Modifier
                                    .weight(1f)
                                    .height(48.dp)
                                    .testTag("settings_lock_now_button"),
                            ) {
                                Text("Bloquear agora")
                            }
                            TextButton(
                                onClick = onDisablePin,
                                modifier = Modifier
                                    .height(48.dp)
                                    .testTag("settings_disable_pin_button"),
                            ) {
                                Text("Desativar")
                            }
                        }
                    }
                }
            }
        }

        // Scheduled Notifications (Europe/Lisbon)
        item {
            NotificationSettingsCard(
                settings = notificationSettings,
                onUpdateSettings = onUpdateNotificationSettings,
                onTestNotification = onTestNotification,
                onShowMessage = onShowMessage,
            )
        }

        item {
            OutlinedButton(
                onClick = onSignOut,
                shape = RoundedCornerShape(24.dp),
                modifier = Modifier.fillMaxWidth().height(52.dp).testTag("settings_sign_out_button"),
            ) {
                Icon(Icons.AutoMirrored.Rounded.Logout, contentDescription = null, modifier = Modifier.size(18.dp))
                Spacer(modifier = Modifier.size(8.dp))
                Text("Terminar sessão")
            }
        }
    }
}
