package com.example

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.AccountBalanceWallet
import androidx.compose.material.icons.outlined.ChildCare
import androidx.compose.material.icons.outlined.Flag
import androidx.compose.material.icons.outlined.Menu
import androidx.compose.material.icons.outlined.WbSunny
import androidx.compose.material.icons.rounded.AccountBalanceWallet
import androidx.compose.material.icons.rounded.Add
import androidx.compose.material.icons.rounded.ChildCare
import androidx.compose.material.icons.rounded.Flag
import androidx.compose.material.icons.rounded.Menu
import androidx.compose.material.icons.rounded.WbSunny
import androidx.compose.material3.Button
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.FloatingActionButton
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.NavigationBar
import androidx.compose.material3.NavigationBarItem
import androidx.compose.material3.NavigationBarItemDefaults
import androidx.compose.material3.Scaffold
import androidx.compose.material3.SnackbarHost
import androidx.compose.material3.SnackbarHostState
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.key
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.unit.dp
import androidx.credentials.CredentialManager
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.LifecycleEventObserver
import androidx.lifecycle.ViewModelProvider.AndroidViewModelFactory.Companion.APPLICATION_KEY
import androidx.lifecycle.compose.LocalLifecycleOwner
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.lifecycle.viewmodel.compose.viewModel
import androidx.lifecycle.viewmodel.initializer
import androidx.lifecycle.viewmodel.viewModelFactory
import com.example.data.Family
import com.example.data.FamilyRepository
import com.example.data.NotificationPreferences
import com.example.data.NotificationSettings
import com.example.data.PinLockConfig
import com.example.data.PinLockPreferences
import com.example.data.PinVerifyResult
import com.example.data.PlannerRepository
import com.example.data.ThemePreferences
import com.example.notifications.ReminderNotificationScheduler
import com.example.ui.auth.AuthScreen
import com.example.ui.auth.FamilySetupScreen
import com.example.ui.auth.PinSetupScreen
import com.example.ui.auth.PinUnlockScreen
import com.example.ui.auth.signOutUser
import com.example.ui.screens.BabyAppointmentSheet
import com.example.ui.screens.BebeScreen
import com.example.ui.screens.BigExpenseSheet
import com.example.ui.screens.FinancasScreen
import com.example.ui.screens.GoalEditorSheet
import com.example.ui.screens.HojeScreen
import com.example.ui.screens.MaisScreen
import com.example.ui.screens.MaisSubpage
import com.example.ui.screens.ObjetivosScreen
import com.example.ui.screens.QuickAddMenuSheet
import com.example.ui.screens.ReminderBottomSheet
import com.example.ui.theme.Nosso2027Theme
import com.example.ui.theme.ThemeMode
import com.example.ui.viewmodel.FamilyViewModel
import com.example.ui.viewmodel.PlannerViewModel
import com.example.ui.viewmodel.SessionState
import com.example.util.ExportHelper
import com.google.firebase.Firebase
import com.google.firebase.auth.FirebaseAuth
import com.google.firebase.auth.auth
import com.google.firebase.firestore.FirebaseFirestore
import kotlinx.coroutines.launch

private data class NavTab(
    val label: String,
    val selectedIcon: ImageVector,
    val unselectedIcon: ImageVector,
    val tag: String,
)

private val mainTabs = listOf(
    NavTab("Hoje", Icons.Rounded.WbSunny, Icons.Outlined.WbSunny, "nav_hoje"),
    NavTab("Objetivos", Icons.Rounded.Flag, Icons.Outlined.Flag, "nav_objetivos"),
    NavTab("Finanças", Icons.Rounded.AccountBalanceWallet, Icons.Outlined.AccountBalanceWallet, "nav_financas"),
    NavTab("Bebé", Icons.Rounded.ChildCare, Icons.Outlined.ChildCare, "nav_bebe"),
    NavTab("Mais", Icons.Rounded.Menu, Icons.Outlined.Menu, "nav_mais"),
)

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()
        val themePrefs = ThemePreferences(applicationContext)
        val pinPrefs = PinLockPreferences(applicationContext)
        val notificationPrefs = NotificationPreferences(applicationContext)
        ReminderNotificationScheduler.ensureChannel(applicationContext)
        setContent {
            val themeMode by themePrefs.themeMode.collectAsStateWithLifecycle(initialValue = ThemeMode.DARK)
            val notificationSettings by notificationPrefs.settings.collectAsStateWithLifecycle(initialValue = NotificationSettings())
            val scope = rememberCoroutineScope()
            LaunchedEffect(Unit) {
                themePrefs.migrateLegacyThemePreference()
            }
            Nosso2027Theme(themeMode = ThemeMode.DARK) {
                MachadosAppRoot(
                    themeMode = themeMode,
                    pinPrefs = pinPrefs,
                    notificationPrefs = notificationPrefs,
                    notificationSettings = notificationSettings,
                    onSetThemeMode = { mode -> scope.launch { themePrefs.setThemeMode(mode) } },
                )
            }
        }
    }
}

@Composable
private fun MachadosAppRoot(
    themeMode: ThemeMode,
    pinPrefs: PinLockPreferences,
    notificationPrefs: NotificationPreferences,
    notificationSettings: NotificationSettings,
    onSetThemeMode: (ThemeMode) -> Unit,
) {
    val context = LocalContext.current
    val scope = rememberCoroutineScope()
    val credentialManager = remember(context) { CredentialManager.create(context) }
    var currentUser by remember { mutableStateOf(Firebase.auth.currentUser) }

    DisposableEffect(Unit) {
        val listener = FirebaseAuth.AuthStateListener { auth ->
            currentUser = auth.currentUser
        }
        Firebase.auth.addAuthStateListener(listener)
        onDispose { Firebase.auth.removeAuthStateListener(listener) }
    }

    val user = currentUser
    if (user == null) {
        AuthScreen(onAuthSuccess = { currentUser = Firebase.auth.currentUser })
    } else {
        key(user.uid) {
            val pinConfig by remember(user.uid) { pinPrefs.observeConfig(user.uid) }
                .collectAsStateWithLifecycle(initialValue = null)
            var isPinUnlocked by remember(user.uid) { mutableStateOf(false) }
            var isEditingPin by remember(user.uid) { mutableStateOf(false) }
            var backgroundedAtMs by remember(user.uid) { mutableStateOf(0L) }
            val lifecycleOwner = LocalLifecycleOwner.current

            DisposableEffect(lifecycleOwner, user.uid) {
                val observer = LifecycleEventObserver { _, event ->
                    when (event) {
                        Lifecycle.Event.ON_STOP -> {
                            backgroundedAtMs = System.currentTimeMillis()
                        }
                        Lifecycle.Event.ON_START -> {
                            val elapsed = if (backgroundedAtMs > 0L) {
                                System.currentTimeMillis() - backgroundedAtMs
                            } else 0L
                            if (elapsed >= 5 * 60 * 1000L && pinConfig?.enabled == true) {
                                isPinUnlocked = false
                            }
                            backgroundedAtMs = 0L
                        }
                        else -> Unit
                    }
                }
                lifecycleOwner.lifecycle.addObserver(observer)
                onDispose { lifecycleOwner.lifecycle.removeObserver(observer) }
            }

            val cfg = pinConfig
            when {
                cfg == null -> {
                    Box(modifier = Modifier.fillMaxSize(), contentAlignment = Alignment.Center) {
                        CircularProgressIndicator(color = MaterialTheme.colorScheme.primary)
                    }
                }
                isEditingPin -> {
                    PinSetupScreen(
                        initialPhone = cfg.formattedPhone,
                        isChangingExisting = true,
                        onSave = { phone, pin ->
                            pinPrefs.savePhoneAndPin(user.uid, phone, pin).onSuccess {
                                isPinUnlocked = true
                                isEditingPin = false
                            }
                        },
                        onSkipOrCancel = { isEditingPin = false },
                    )
                }
                !cfg.configured -> {
                    PinSetupScreen(
                        initialPhone = "",
                        isChangingExisting = false,
                        onSave = { phone, pin ->
                            pinPrefs.savePhoneAndPin(user.uid, phone, pin).onSuccess {
                                isPinUnlocked = true
                            }
                        },
                        onSkipOrCancel = {
                            scope.launch {
                                pinPrefs.skipSetupForNow(user.uid)
                                isPinUnlocked = true
                            }
                        },
                    )
                }
                cfg.enabled && !isPinUnlocked -> {
                    val now = System.currentTimeMillis()
                    val lockSecs = if (cfg.lockedUntilMs > now) {
                        ((cfg.lockedUntilMs - now + 999L) / 1000L).toInt().coerceAtLeast(1)
                    } else 0
                    PinUnlockScreen(
                        defaultPhone = cfg.formattedPhone,
                        initialLockedSeconds = lockSecs,
                        onVerify = { phone, pin ->
                            pinPrefs.verifyPhoneAndPin(user.uid, phone, pin).also { result ->
                                if (result is PinVerifyResult.Success) {
                                    isPinUnlocked = true
                                }
                            }
                        },
                        onResetAndSignOut = {
                            scope.launch {
                                ReminderNotificationScheduler.cancelAllPendingForSignOut(
                                    context.applicationContext,
                                    notificationPrefs,
                                )
                                pinPrefs.clearForUser(user.uid)
                                signOutUser(credentialManager, scope)
                            }
                        },
                    )
                }
                else -> {
                    AuthenticatedSessionHost(
                        currentUserId = user.uid,
                        defaultDisplayName = user.displayName.orEmpty(),
                        themeMode = themeMode,
                        pinConfig = cfg,
                        notificationPrefs = notificationPrefs,
                        notificationSettings = notificationSettings,
                        onSetThemeMode = onSetThemeMode,
                        onConfigurePin = { isEditingPin = true },
                        onDisablePin = {
                            scope.launch { pinPrefs.disablePin(user.uid) }
                        },
                        onLockNow = { isPinUnlocked = false },
                    )
                }
            }
        }
    }
}

@Composable
private fun AuthenticatedSessionHost(
    currentUserId: String,
    defaultDisplayName: String,
    themeMode: ThemeMode,
    pinConfig: PinLockConfig,
    notificationPrefs: NotificationPreferences,
    notificationSettings: NotificationSettings,
    onSetThemeMode: (ThemeMode) -> Unit,
    onConfigurePin: () -> Unit,
    onDisablePin: () -> Unit,
    onLockNow: () -> Unit,
) {
    val context = LocalContext.current
    val scope = rememberCoroutineScope()
    val credentialManager = remember(context) { CredentialManager.create(context) }

    val familyViewModel: FamilyViewModel = viewModel(
        key = "family_$currentUserId",
        factory = viewModelFactory {
            initializer {
                val app = checkNotNull(this[APPLICATION_KEY])
                val db = FirebaseFirestore.getInstance(app.getString(R.string.firestore_database_id))
                FamilyViewModel(FamilyRepository(db), currentUserId)
            }
        },
    )

    val sessionState by familyViewModel.sessionState.collectAsStateWithLifecycle()
    val activeInvites by familyViewModel.activeInvites.collectAsStateWithLifecycle()
    val isBusy by familyViewModel.isBusy.collectAsStateWithLifecycle()
    val errorMsg by familyViewModel.errorMessage.collectAsStateWithLifecycle()
    val familyNotice by familyViewModel.notice.collectAsStateWithLifecycle()

    val doSignOut: () -> Unit = {
        scope.launch {
            ReminderNotificationScheduler.cancelAllPendingForSignOut(
                context.applicationContext,
                notificationPrefs,
            )
            signOutUser(credentialManager, scope)
        }
    }

    when (val state = sessionState) {
        SessionState.Loading -> {
            Box(modifier = Modifier.fillMaxSize(), contentAlignment = Alignment.Center) {
                CircularProgressIndicator(color = MaterialTheme.colorScheme.primary)
            }
        }
        is SessionState.Error -> {
            Box(
                modifier = Modifier.fillMaxSize().padding(32.dp),
                contentAlignment = Alignment.Center,
            ) {
                Column(horizontalAlignment = Alignment.CenterHorizontally) {
                    Text("Não foi possível carregar", style = MaterialTheme.typography.headlineSmall)
                    Spacer(modifier = Modifier.height(8.dp))
                    Text(state.message, style = MaterialTheme.typography.bodyMedium)
                    Spacer(modifier = Modifier.height(16.dp))
                    Button(onClick = doSignOut) { Text("Terminar sessão") }
                }
            }
        }
        is SessionState.NeedsFamily -> {
            FamilySetupScreen(
                defaultUserName = state.profile?.displayName?.ifBlank { defaultDisplayName } ?: defaultDisplayName,
                isBusy = isBusy,
                errorMessage = errorMsg,
                onCreateFamily = { fName, oName, bName -> familyViewModel.createFamily(fName, oName, bName) },
                onJoinFamily = { code, myName -> familyViewModel.joinFamily(code, myName) },
                onSignOut = doSignOut,
            )
        }
        is SessionState.Ready -> {
            key(state.family.id) {
                PlannerWorkspace(
                    currentUserId = currentUserId,
                    family = state.family,
                    activeInvites = activeInvites,
                    familyNotice = familyNotice,
                    onConsumeFamilyNotice = familyViewModel::clearNotice,
                    themeMode = themeMode,
                    pinConfig = pinConfig,
                    notificationPrefs = notificationPrefs,
                    notificationSettings = notificationSettings,
                    onSetThemeMode = onSetThemeMode,
                    onConfigurePin = onConfigurePin,
                    onDisablePin = onDisablePin,
                    onLockNow = onLockNow,
                    onGenerateInvite = { familyViewModel.generateInvite(state.family) },
                    onRevokeInvite = familyViewModel::revokeInvite,
                    onUpdateFamilyDetails = { n, b -> familyViewModel.updateFamilyDetails(state.family.id, n, b) },
                    onSignOut = doSignOut,
                )
            }
        }
    }
}

@Composable
private fun PlannerWorkspace(
    currentUserId: String,
    family: Family,
    activeInvites: List<com.example.data.InviteCode>,
    familyNotice: String?,
    onConsumeFamilyNotice: () -> Unit,
    themeMode: ThemeMode,
    pinConfig: PinLockConfig,
    notificationPrefs: NotificationPreferences,
    notificationSettings: NotificationSettings,
    onSetThemeMode: (ThemeMode) -> Unit,
    onConfigurePin: () -> Unit,
    onDisablePin: () -> Unit,
    onLockNow: () -> Unit,
    onGenerateInvite: () -> Unit,
    onRevokeInvite: (String) -> Unit,
    onUpdateFamilyDetails: (String, String) -> Unit,
    onSignOut: () -> Unit,
) {
    val context = LocalContext.current
    val snackbarHostState = remember { SnackbarHostState() }
    val scope = rememberCoroutineScope()

    val vm: PlannerViewModel = viewModel(
        key = "planner_${currentUserId}_${family.id}",
        factory = viewModelFactory {
            initializer {
                val app = checkNotNull(this[APPLICATION_KEY])
                val db = FirebaseFirestore.getInstance(app.getString(R.string.firestore_database_id))
                PlannerViewModel(PlannerRepository(db), family.id)
            }
        },
    )

    val goals by vm.goals.collectAsStateWithLifecycle()
    val reminders by vm.reminders.collectAsStateWithLifecycle()
    val targets by vm.financeTargets.collectAsStateWithLifecycle()
    val bigExpenses by vm.bigExpenses.collectAsStateWithLifecycle()
    val contracts by vm.contracts.collectAsStateWithLifecycle()
    val babyAppointments by vm.babyAppointments.collectAsStateWithLifecycle()
    val babyMemories by vm.babyMemories.collectAsStateWithLifecycle()
    val babyExpenses by vm.babyExpenses.collectAsStateWithLifecycle()
    val babyProfile by vm.babyProfile.collectAsStateWithLifecycle()
    val babyChecklist by vm.babyChecklist.collectAsStateWithLifecycle()
    val meals by vm.meals.collectAsStateWithLifecycle()
    val shopping by vm.shopping.collectAsStateWithLifecycle()
    val homeTasks by vm.homeTasks.collectAsStateWithLifecycle()
    val coupleDates by vm.coupleDates.collectAsStateWithLifecycle()
    val monthlySavings by vm.monthlySavings.collectAsStateWithLifecycle()
    val familyRecipes by vm.familyRecipes.collectAsStateWithLifecycle()
    val importantRecords by vm.importantRecords.collectAsStateWithLifecycle()
    val maintenanceItems by vm.maintenanceItems.collectAsStateWithLifecycle()
    val reviews by vm.reviews.collectAsStateWithLifecycle()
    val suggestions by vm.suggestionTemplates.collectAsStateWithLifecycle()
    val msg by vm.message.collectAsStateWithLifecycle()
    val errBanner by vm.errorBanner.collectAsStateWithLifecycle()

    LaunchedEffect(
        notificationSettings.enabled,
        notificationSettings.hour,
        notificationSettings.minute,
        notificationSettings.notifyDeadlines,
        notificationSettings.notifyBaby,
        notificationSettings.notifyRenewals,
        notificationSettings.notifyMonthlyReview,
        notificationSettings.notifyCoupleDates,
        notificationSettings.notifyDocuments,
        notificationSettings.notifyMaintenance,
        goals,
        reminders,
        contracts,
        babyAppointments,
        coupleDates,
        importantRecords,
        maintenanceItems,
    ) {
        ReminderNotificationScheduler.syncScheduledReminders(
            context = context.applicationContext,
            prefs = notificationPrefs,
            settings = notificationSettings,
            goals = goals,
            reminders = reminders,
            contracts = contracts,
            babyAppointments = babyAppointments,
            coupleDates = coupleDates,
            importantRecords = importantRecords,
            maintenanceItems = maintenanceItems,
        )
    }

    LaunchedEffect(msg) {
        if (msg != null) {
            snackbarHostState.showSnackbar(msg!!)
            vm.clearMessage()
        }
    }
    LaunchedEffect(errBanner) {
        if (errBanner != null) {
            snackbarHostState.showSnackbar(errBanner!!)
            vm.clearErrorBanner()
        }
    }
    LaunchedEffect(familyNotice) {
        if (familyNotice != null) {
            snackbarHostState.showSnackbar(familyNotice)
            onConsumeFamilyNotice()
        }
    }

    var selectedTab by remember { mutableIntStateOf(0) }
    var maisInitialSubpage by remember { mutableStateOf(MaisSubpage.MENU) }
    var showQuickAddMenu by remember { mutableStateOf(false) }
    var showQuickReminder by remember { mutableStateOf(false) }
    var showQuickGoal by remember { mutableStateOf(false) }
    var showQuickExpense by remember { mutableStateOf(false) }
    var showQuickBabyAppt by remember { mutableStateOf(false) }

    val showToast: (String) -> Unit = { text ->
        scope.launch { snackbarHostState.showSnackbar(text) }
    }

    Scaffold(
        containerColor = MaterialTheme.colorScheme.background,
        snackbarHost = { SnackbarHost(snackbarHostState) },
        floatingActionButton = {
            if (selectedTab == 0) {
                FloatingActionButton(
                    onClick = { showQuickAddMenu = true },
                    shape = CircleShape,
                    containerColor = MaterialTheme.colorScheme.primary,
                    contentColor = MaterialTheme.colorScheme.onPrimary,
                    modifier = Modifier.testTag("quick_add_fab"),
                ) {
                    Icon(Icons.Rounded.Add, contentDescription = "Registo rápido")
                }
            }
        },
        bottomBar = {
            NavigationBar(
                containerColor = MaterialTheme.colorScheme.surfaceContainerLow,
                tonalElevation = 0.dp,
            ) {
                mainTabs.forEachIndexed { idx, tab ->
                    NavigationBarItem(
                        selected = selectedTab == idx,
                        onClick = {
                            selectedTab = idx
                            if (idx != 4) maisInitialSubpage = MaisSubpage.MENU
                        },
                        icon = {
                            Icon(
                                imageVector = if (selectedTab == idx) tab.selectedIcon else tab.unselectedIcon,
                                contentDescription = tab.label,
                            )
                        },
                        label = { Text(tab.label, maxLines = 1) },
                        colors = NavigationBarItemDefaults.colors(
                            selectedIconColor = MaterialTheme.colorScheme.primary,
                            selectedTextColor = MaterialTheme.colorScheme.primary,
                            indicatorColor = MaterialTheme.colorScheme.primaryContainer,
                            unselectedIconColor = MaterialTheme.colorScheme.onSurfaceVariant,
                            unselectedTextColor = MaterialTheme.colorScheme.onSurfaceVariant,
                        ),
                        modifier = Modifier.testTag(tab.tag),
                    )
                }
            }
        },
    ) { innerPadding ->
        Box(
            modifier = Modifier
                .fillMaxSize()
                .padding(innerPadding),
        ) {
            when (selectedTab) {
                0 -> HojeScreen(
                    family = family,
                    goals = goals,
                    reminders = reminders,
                    contracts = contracts,
                    babyAppointments = babyAppointments,
                    coupleDates = coupleDates,
                    importantRecords = importantRecords,
                    maintenanceItems = maintenanceItems,
                    onToggleReminder = vm::toggleReminder,
                    onDeleteReminder = vm::deleteReminder,
                    onAddReminder = vm::addReminder,
                    onNavigateToObjectives = { selectedTab = 1 },
                    onNavigateToSettings = {
                        maisInitialSubpage = MaisSubpage.SETTINGS
                        selectedTab = 4
                    },
                    onOpenQuickAdd = { showQuickAddMenu = true },
                )
                1 -> ObjetivosScreen(
                    goals = goals,
                    suggestionTemplates = suggestions,
                    onSaveGoal = vm::saveGoal,
                    onToggleSubtask = vm::toggleGoalSubtask,
                    onUpdateProgress = vm::updateGoalProgress,
                    onDeleteGoal = vm::deleteGoal,
                    onSaveSuggestion = vm::saveSuggestion,
                    onDeleteSuggestion = vm::deleteSuggestion,
                )
                2 -> FinancasScreen(
                    targets = targets,
                    monthlySavings = monthlySavings,
                    bigExpenses = bigExpenses,
                    contracts = contracts,
                    onSaveTargets = vm::saveFinanceTargets,
                    onSaveMonthlySaving = vm::saveMonthlySaving,
                    onSaveBigExpense = vm::saveBigExpense,
                    onToggleBigExpensePaid = vm::toggleBigExpensePaid,
                    onDeleteBigExpense = vm::deleteBigExpense,
                    onSaveContract = vm::saveContract,
                    onDeleteContract = vm::deleteContract,
                )
                3 -> BebeScreen(
                    family = family,
                    appointments = babyAppointments,
                    memories = babyMemories,
                    expenses = babyExpenses,
                    profile = babyProfile,
                    checklist = babyChecklist,
                    onSaveAppointment = vm::saveBabyAppointment,
                    onToggleAppointment = vm::toggleBabyAppointment,
                    onDeleteAppointment = vm::deleteBabyAppointment,
                    onAddMemory = vm::addBabyMemory,
                    onDeleteMemory = vm::deleteBabyMemory,
                    onAddExpense = vm::addBabyExpense,
                    onToggleExpense = vm::toggleBabyExpense,
                    onDeleteExpense = vm::deleteBabyExpense,
                    onSaveProfile = vm::saveBabyProfile,
                    onAddChecklistItem = vm::addBabyChecklistItem,
                    onToggleChecklistItem = vm::toggleBabyChecklistItem,
                    onResetChecklist = { vm.resetBabyChecklist(babyChecklist) },
                    onDeleteChecklistItem = vm::deleteBabyChecklistItem,
                )
                4 -> MaisScreen(
                    family = family,
                    currentUserId = currentUserId,
                    activeInvites = activeInvites,
                    meals = meals,
                    recipes = familyRecipes,
                    shopping = shopping,
                    homeTasks = homeTasks,
                    coupleDates = coupleDates,
                    importantRecords = importantRecords,
                    maintenanceItems = maintenanceItems,
                    reviews = reviews,
                    themeMode = themeMode,
                    pinConfig = pinConfig,
                    notificationSettings = notificationSettings,
                    initialSubpage = maisInitialSubpage,
                    onSubpageConsumed = { maisInitialSubpage = MaisSubpage.MENU },
                    onSaveMealDay = vm::saveMealDay,
                    onSaveRecipe = vm::saveFamilyRecipe,
                    onDeleteRecipe = vm::deleteFamilyRecipe,
                    onSendRecipeIngredientsToShopping = vm::addRecipeIngredientsToShopping,
                    onAddShoppingItem = vm::addShoppingItem,
                    onToggleShoppingItem = vm::toggleShoppingItem,
                    onDeleteShoppingItem = vm::deleteShoppingItem,
                    onClearCheckedShopping = { vm.clearCheckedShopping(shopping) },
                    onSaveHomeTask = vm::saveHomeTask,
                    onToggleHomeTask = vm::toggleHomeTask,
                    onResetDoneHomeTasks = { vm.resetDoneHomeTasks(homeTasks) },
                    onDeleteHomeTask = vm::deleteHomeTask,
                    onSaveCoupleDate = vm::saveCoupleDate,
                    onDeleteCoupleDate = vm::deleteCoupleDate,
                    onSaveImportantRecord = vm::saveImportantRecord,
                    onDeleteImportantRecord = vm::deleteImportantRecord,
                    onSaveMaintenanceItem = vm::saveMaintenanceItem,
                    onToggleMaintenanceItem = vm::toggleMaintenanceItem,
                    onDeleteMaintenanceItem = vm::deleteMaintenanceItem,
                    onSaveMonthlyReview = vm::saveMonthlyReview,
                    onGenerateInvite = onGenerateInvite,
                    onRevokeInvite = onRevokeInvite,
                    onUpdateFamilyDetails = onUpdateFamilyDetails,
                    onSetThemeMode = onSetThemeMode,
                    onConfigurePin = onConfigurePin,
                    onDisablePin = onDisablePin,
                    onLockNow = onLockNow,
                    onUpdateNotificationSettings = { transform ->
                        scope.launch { notificationPrefs.updateSettings(transform) }
                    },
                    onTestNotification = {
                        val sent = ReminderNotificationScheduler.sendTestNotification(
                            context.applicationContext,
                            notificationSettings,
                        )
                        showToast(
                            if (sent) "Notificação de teste enviada."
                            else "Ativa a permissão de notificações do Android para testar.",
                        )
                    },
                    onExportCsv = {
                        val ok = ExportHelper.shareCsvExport(
                            context, family.name, goals, reminders, bigExpenses,
                            contracts, babyAppointments, babyMemories, babyExpenses, reviews,
                            homeTasks, coupleDates, monthlySavings, importantRecords, maintenanceItems,
                        )
                        if (!ok) showToast("Não foi possível exportar o ficheiro CSV.")
                    },
                    onExportIcs = {
                        val count = ExportHelper.shareIcsCalendar(
                            context, family.name, goals, reminders, contracts,
                            babyAppointments, coupleDates, importantRecords, maintenanceItems,
                        )
                        when {
                            count == 0 -> showToast("Ainda não tens datas registadas para exportar.")
                            count < 0 -> showToast("Não foi possível criar o ficheiro .ics.")
                        }
                    },
                    onExportPdf = {
                        val ok = ExportHelper.sharePdfRetrospective(
                            context = context,
                            familyName = family.name,
                            babyName = family.babyName,
                            goals = goals,
                            monthlySavings = monthlySavings,
                            babyMemories = babyMemories,
                            reviews = reviews,
                        )
                        if (!ok) showToast("Não foi possível gerar o PDF.")
                    },
                    onShowMessage = showToast,
                    onSignOut = onSignOut,
                )
            }
        }
    }

    if (showQuickAddMenu) {
        QuickAddMenuSheet(
            onDismiss = { showQuickAddMenu = false },
            onPickReminder = {
                showQuickAddMenu = false
                showQuickReminder = true
            },
            onPickGoal = {
                showQuickAddMenu = false
                showQuickGoal = true
            },
            onPickExpense = {
                showQuickAddMenu = false
                showQuickExpense = true
            },
            onPickBabyAppointment = {
                showQuickAddMenu = false
                showQuickBabyAppt = true
            },
            onPickShopping = {
                showQuickAddMenu = false
                maisInitialSubpage = MaisSubpage.SHOPPING
                selectedTab = 4
            },
        )
    }

    if (showQuickReminder) {
        ReminderBottomSheet(
            onDismiss = { showQuickReminder = false },
            onSave = { title, date, owner ->
                vm.addReminder(title, date, owner)
                showQuickReminder = false
            },
        )
    }

    if (showQuickGoal) {
        GoalEditorSheet(
            initial = null,
            onDismiss = { showQuickGoal = false },
            onSave = { title, area, targetDate, cost, firstStep, owner, progress, status, subtasks ->
                vm.saveGoal(null, title, area, targetDate, cost, firstStep, owner, progress, status, subtasks)
                showQuickGoal = false
            },
        )
    }

    if (showQuickExpense) {
        BigExpenseSheet(
            initial = null,
            onDismiss = { showQuickExpense = false },
            onSave = { title, month, amount, cat, paid ->
                vm.saveBigExpense(null, title, month, amount, cat, paid)
                showQuickExpense = false
            },
        )
    }

    if (showQuickBabyAppt) {
        BabyAppointmentSheet(
            initial = null,
            onDismiss = { showQuickBabyAppt = false },
            onSave = { title, kind, date, notes, done ->
                vm.saveBabyAppointment(null, title, kind, date, notes, done)
                showQuickBabyAppt = false
            },
        )
    }
}
