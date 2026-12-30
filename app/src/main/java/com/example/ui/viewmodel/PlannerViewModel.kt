package com.example.ui.viewmodel

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.example.data.AppointmentKind
import com.example.data.BabyAppointment
import com.example.data.BabyBagCategory
import com.example.data.BabyChecklistItem
import com.example.data.BabyExpense
import com.example.data.BabyMemory
import com.example.data.BabyProfile
import com.example.data.BigExpense
import com.example.data.BillingCycle
import com.example.data.ContractItem
import com.example.data.ContractKind
import com.example.data.CoupleDate
import com.example.data.CoupleDateKind
import com.example.data.FamilyRecipe
import com.example.data.FinanceTargets
import com.example.data.Goal
import com.example.data.GoalArea
import com.example.data.GoalStatus
import com.example.data.HomeTask
import com.example.data.ImportantRecord
import com.example.data.ImportantRecordKind
import com.example.data.MaintenanceItem
import com.example.data.MaintenanceKind
import com.example.data.MealDay
import com.example.data.MonthlyReview
import com.example.data.MonthlySaving
import com.example.data.OwnerRole
import com.example.data.PlannerRepository
import com.example.data.Reminder
import com.example.data.ShoppingItem
import com.example.data.SubtaskItem
import com.example.data.SuggestionTemplate
import com.example.data.TaskFrequency
import com.example.data.friendlyFirestoreMessage
import com.google.firebase.firestore.FirebaseFirestoreException
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.catch
import kotlinx.coroutines.flow.stateIn
import kotlinx.coroutines.launch

class PlannerViewModel(
    private val repository: PlannerRepository,
    val familyId: String,
) : ViewModel() {

    private val _message = MutableStateFlow<String?>(null)
    val message: StateFlow<String?> = _message.asStateFlow()

    private val _errorBanner = MutableStateFlow<String?>(null)
    val errorBanner: StateFlow<String?> = _errorBanner.asStateFlow()

    fun clearMessage() { _message.value = null }
    fun clearErrorBanner() { _errorBanner.value = null }

    private fun <T> Flow<T>.toSafeState(initial: T): StateFlow<T> =
        this.catch { error ->
            val fsErr = generateSequence(error) { it.cause }
                .filterIsInstance<FirebaseFirestoreException>()
                .firstOrNull()
            if (fsErr == null && error is CancellationException) throw error
            _errorBanner.value = friendlyFirestoreMessage(fsErr ?: error)
            emit(initial)
        }.stateIn(
            scope = viewModelScope,
            started = SharingStarted.WhileSubscribed(5000L),
            initialValue = initial,
        )

    val goals: StateFlow<List<Goal>> = repository.observeGoals(familyId).toSafeState(emptyList())
    val reminders: StateFlow<List<Reminder>> = repository.observeReminders(familyId).toSafeState(emptyList())
    val financeTargets: StateFlow<FinanceTargets?> = repository.observeFinanceTargets(familyId).toSafeState(null)
    val bigExpenses: StateFlow<List<BigExpense>> = repository.observeBigExpenses(familyId).toSafeState(emptyList())
    val contracts: StateFlow<List<ContractItem>> = repository.observeContracts(familyId).toSafeState(emptyList())
    val babyAppointments: StateFlow<List<BabyAppointment>> = repository.observeBabyAppointments(familyId).toSafeState(emptyList())
    val babyMemories: StateFlow<List<BabyMemory>> = repository.observeBabyMemories(familyId).toSafeState(emptyList())
    val babyExpenses: StateFlow<List<BabyExpense>> = repository.observeBabyExpenses(familyId).toSafeState(emptyList())
    val meals: StateFlow<List<MealDay>> = repository.observeMeals(familyId).toSafeState(emptyList())
    val shopping: StateFlow<List<ShoppingItem>> = repository.observeShopping(familyId).toSafeState(emptyList())
    val reviews: StateFlow<List<MonthlyReview>> = repository.observeReviews(familyId).toSafeState(emptyList())
    val suggestionTemplates: StateFlow<List<SuggestionTemplate>> =
        repository.observeSuggestionTemplates(familyId).toSafeState(emptyList())
    val homeTasks: StateFlow<List<HomeTask>> = repository.observeHomeTasks(familyId).toSafeState(emptyList())
    val coupleDates: StateFlow<List<CoupleDate>> = repository.observeCoupleDates(familyId).toSafeState(emptyList())
    val babyProfile: StateFlow<BabyProfile?> = repository.observeBabyProfile(familyId).toSafeState(null)
    val babyChecklist: StateFlow<List<BabyChecklistItem>> =
        repository.observeBabyChecklist(familyId).toSafeState(emptyList())
    val monthlySavings: StateFlow<List<MonthlySaving>> =
        repository.observeMonthlySavings(familyId).toSafeState(emptyList())
    val familyRecipes: StateFlow<List<FamilyRecipe>> =
        repository.observeFamilyRecipes(familyId).toSafeState(emptyList())
    val importantRecords: StateFlow<List<ImportantRecord>> =
        repository.observeImportantRecords(familyId).toSafeState(emptyList())
    val maintenanceItems: StateFlow<List<MaintenanceItem>> =
        repository.observeMaintenanceItems(familyId).toSafeState(emptyList())

    private fun runMutation(successMessage: String? = null, block: suspend () -> Result<Unit>) {
        viewModelScope.launch {
            block()
                .onSuccess { if (successMessage != null) _message.value = successMessage }
                .onFailure { _message.value = friendlyFirestoreMessage(it) }
        }
    }

    // Goals
    fun saveGoal(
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
    ) = runMutation(if (existingId == null) "Objetivo guardado." else "Objetivo atualizado.") {
        repository.saveGoal(
            familyId, existingId, title, area, targetDate, estimatedCost,
            firstStep, owner, progress, status, subtasks,
        )
    }

    fun toggleGoalSubtask(goal: Goal, subtaskId: String) = runMutation {
        repository.toggleGoalSubtask(familyId, goal, subtaskId)
    }

    fun updateGoalProgress(goalId: String, progress: Int) = runMutation {
        repository.updateGoalProgress(familyId, goalId, progress)
    }

    fun deleteGoal(goalId: String) = runMutation("Objetivo removido.") {
        repository.deleteGoal(familyId, goalId)
    }

    // Suggestions
    fun saveSuggestion(existingId: String?, area: GoalArea, title: String, firstStep: String) =
        runMutation("Sugestão guardada.") {
            repository.saveSuggestionTemplate(familyId, existingId, area, title, firstStep)
        }

    fun deleteSuggestion(id: String) = runMutation("Sugestão removida.") {
        repository.deleteSuggestionTemplate(familyId, id)
    }

    // Reminders
    fun addReminder(title: String, dueDate: String, owner: OwnerRole) =
        runMutation("Lembrete adicionado.") {
            repository.addReminder(familyId, title, dueDate, owner)
        }

    fun toggleReminder(item: Reminder) = runMutation {
        repository.toggleReminder(familyId, item)
    }

    fun deleteReminder(id: String) = runMutation("Lembrete removido.") {
        repository.deleteReminder(familyId, id)
    }

    // Finance
    fun saveFinanceTargets(
        exists: Boolean,
        monthlySaving: Double,
        yearEndTotal: Double,
        emergencyFund: Double,
        investment: Double,
        debtPayoff: Double,
        currentSaved: Double,
        currentEmergencyFund: Double,
        currentInvestment: Double,
        currentDebtPaid: Double,
    ) = runMutation("Metas financeiras guardadas.") {
        repository.saveFinanceTargets(
            familyId, exists, monthlySaving, yearEndTotal, emergencyFund,
            investment, debtPayoff, currentSaved, currentEmergencyFund,
            currentInvestment, currentDebtPaid,
        )
    }

    fun saveBigExpense(
        existingId: String?,
        title: String,
        month: Int,
        amount: Double,
        category: String,
        paid: Boolean,
    ) = runMutation("Despesa guardada.") {
        repository.saveBigExpense(familyId, existingId, title, month, amount, category, paid)
    }

    fun toggleBigExpensePaid(item: BigExpense) = runMutation {
        repository.toggleBigExpensePaid(familyId, item)
    }

    fun deleteBigExpense(id: String) = runMutation("Despesa removida.") {
        repository.deleteBigExpense(familyId, id)
    }

    fun saveContract(
        existingId: String?,
        title: String,
        kind: ContractKind,
        cost: Double,
        billingCycle: BillingCycle,
        renewalDate: String,
        notes: String,
    ) = runMutation("Registo guardado.") {
        repository.saveContract(familyId, existingId, title, kind, cost, billingCycle, renewalDate, notes)
    }

    fun deleteContract(id: String) = runMutation("Registo removido.") {
        repository.deleteContract(familyId, id)
    }

    // Baby
    fun saveBabyAppointment(
        existingId: String?,
        title: String,
        kind: AppointmentKind,
        date: String,
        notes: String,
        completed: Boolean,
    ) = runMutation("Marcação guardada.") {
        repository.saveBabyAppointment(familyId, existingId, title, kind, date, notes, completed)
    }

    fun toggleBabyAppointment(item: BabyAppointment) = runMutation {
        repository.toggleBabyAppointmentDone(familyId, item)
    }

    fun deleteBabyAppointment(id: String) = runMutation("Marcação removida.") {
        repository.deleteBabyAppointment(familyId, id)
    }

    fun addBabyMemory(month: Int, year: Int, text: String) = runMutation("Memória guardada.") {
        repository.addBabyMemory(familyId, month, year, text)
    }

    fun deleteBabyMemory(id: String) = runMutation("Memória removida.") {
        repository.deleteBabyMemory(familyId, id)
    }

    fun addBabyExpense(title: String, month: Int, amount: Double) = runMutation("Despesa prevista adicionada.") {
        repository.addBabyExpense(familyId, title, month, amount)
    }

    fun toggleBabyExpense(item: BabyExpense) = runMutation {
        repository.toggleBabyExpense(familyId, item)
    }

    fun deleteBabyExpense(id: String) = runMutation("Despesa removida.") {
        repository.deleteBabyExpense(familyId, id)
    }

    // Meals, Shopping, Reviews
    fun saveMealDay(dayKey: String, dayIndex: Int, lunch: String, dinner: String, exists: Boolean) =
        runMutation("Refeições guardadas.") {
            repository.saveMealDay(familyId, dayKey, dayIndex, lunch, dinner, exists)
        }

    fun addShoppingItem(name: String, quantity: String) = runMutation {
        repository.addShoppingItem(familyId, name, quantity)
    }

    fun toggleShoppingItem(item: ShoppingItem) = runMutation {
        repository.toggleShoppingItem(familyId, item)
    }

    fun deleteShoppingItem(id: String) = runMutation {
        repository.deleteShoppingItem(familyId, id)
    }

    fun clearCheckedShopping(items: List<ShoppingItem>) = runMutation("Itens comprados limpos.") {
        repository.clearCheckedShoppingItems(familyId, items)
    }

    fun saveMonthlyReview(yearMonth: String, wentWell: String, toAdjust: String, exists: Boolean) =
        runMutation("Revisão mensal guardada.") {
            repository.saveMonthlyReview(familyId, yearMonth, wentWell, toAdjust, exists)
        }

    // Home tasks
    fun saveHomeTask(
        existingId: String?,
        title: String,
        frequency: TaskFrequency,
        owner: OwnerRole,
        room: String,
        done: Boolean,
    ) = runMutation("Tarefa de casa guardada.") {
        repository.saveHomeTask(familyId, existingId, title, frequency, owner, room, done)
    }

    fun toggleHomeTask(task: HomeTask) = runMutation {
        repository.toggleHomeTask(familyId, task)
    }

    fun resetDoneHomeTasks(tasks: List<HomeTask>) = runMutation("Tarefas concluídas repostas.") {
        repository.resetDoneHomeTasks(familyId, tasks)
    }

    fun deleteHomeTask(id: String) = runMutation("Tarefa removida.") {
        repository.deleteHomeTask(familyId, id)
    }

    // Couple dates & support network
    fun saveCoupleDate(
        existingId: String?,
        title: String,
        kind: CoupleDateKind,
        date: String,
        who: String,
        notes: String,
    ) = runMutation("Data guardada na agenda.") {
        repository.saveCoupleDate(familyId, existingId, title, kind, date, who, notes)
    }

    fun deleteCoupleDate(id: String) = runMutation("Data removida.") {
        repository.deleteCoupleDate(familyId, id)
    }

    // Baby practical profile & bag checklist
    fun saveBabyProfile(
        exists: Boolean,
        clothingSize: String,
        diaperSize: String,
        introducedFoods: String,
        allergiesNotes: String,
    ) = runMutation("Ficha prática guardada.") {
        repository.saveBabyProfile(familyId, exists, clothingSize, diaperSize, introducedFoods, allergiesNotes)
    }

    fun addBabyChecklistItem(title: String, category: BabyBagCategory) = runMutation {
        repository.addBabyChecklistItem(familyId, title, category)
    }

    fun toggleBabyChecklistItem(item: BabyChecklistItem) = runMutation {
        repository.toggleBabyChecklistItem(familyId, item)
    }

    fun resetBabyChecklist(items: List<BabyChecklistItem>) = runMutation("Mala pronta para voltar a preparar.") {
        repository.resetBabyChecklist(familyId, items)
    }

    fun deleteBabyChecklistItem(id: String) = runMutation {
        repository.deleteBabyChecklistItem(familyId, id)
    }

    // Monthly savings
    fun saveMonthlySaving(
        yearMonth: String,
        saved: Double,
        invested: Double,
        debtPaid: Double,
        notes: String,
        exists: Boolean,
    ) = runMutation("Poupança mensal guardada.") {
        repository.saveMonthlySaving(familyId, yearMonth, saved, invested, debtPaid, notes, exists)
    }

    // Family recipes
    fun saveFamilyRecipe(
        existingId: String?,
        title: String,
        freezable: Boolean,
        ingredients: List<String>,
        notes: String,
    ) = runMutation("Receita guardada.") {
        repository.saveFamilyRecipe(familyId, existingId, title, freezable, ingredients, notes)
    }

    fun deleteFamilyRecipe(id: String) = runMutation("Receita removida.") {
        repository.deleteFamilyRecipe(familyId, id)
    }

    fun addRecipeIngredientsToShopping(ingredients: List<String>) =
        runMutation("Ingredientes enviados para a lista de compras.") {
            repository.addRecipeIngredientsToShopping(familyId, ingredients)
        }

    // Important records (contacts & documents)
    fun saveImportantRecord(
        existingId: String?,
        title: String,
        kind: ImportantRecordKind,
        phone: String,
        reference: String,
        expiryDate: String,
        notes: String,
    ) = runMutation("Registo guardado.") {
        repository.saveImportantRecord(familyId, existingId, title, kind, phone, reference, expiryDate, notes)
    }

    fun deleteImportantRecord(id: String) = runMutation("Registo removido.") {
        repository.deleteImportantRecord(familyId, id)
    }

    // Maintenance items (car & home)
    fun saveMaintenanceItem(
        existingId: String?,
        title: String,
        kind: MaintenanceKind,
        dueDate: String,
        estimatedCost: Double,
        completed: Boolean,
        notes: String,
    ) = runMutation("Manutenção guardada.") {
        repository.saveMaintenanceItem(familyId, existingId, title, kind, dueDate, estimatedCost, completed, notes)
    }

    fun toggleMaintenanceItem(item: MaintenanceItem) = runMutation {
        repository.toggleMaintenanceItem(familyId, item)
    }

    fun deleteMaintenanceItem(id: String) = runMutation("Manutenção removida.") {
        repository.deleteMaintenanceItem(familyId, id)
    }
}
