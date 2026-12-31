package com.example.data

import com.google.firebase.Firebase
import com.google.firebase.auth.auth
import com.google.firebase.firestore.DocumentSnapshot
import com.google.firebase.firestore.FieldValue
import com.google.firebase.firestore.FirebaseFirestore
import com.google.firebase.firestore.FirebaseFirestoreException
import com.google.firebase.firestore.snapshots
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.catch
import kotlinx.coroutines.flow.map
import kotlinx.coroutines.tasks.await
import java.util.UUID

class PlannerRepository(private val db: FirebaseFirestore) {

    private val auth = Firebase.auth

    private fun requireUserId(): String =
        auth.currentUser?.uid
            ?: throw IllegalStateException("Sessão iniciada com Google obrigatória.")

    private fun fam(familyId: String) = db.collection("families").document(familyId)

    private inline fun <reified T : Any> observeList(
        familyId: String,
        subcollection: String,
    ): Flow<List<T>> =
        fam(familyId).collection(subcollection)
            .snapshots()
            .map { snap ->
                snap.toObjects(T::class.java, DocumentSnapshot.ServerTimestampBehavior.ESTIMATE)
            }
            .catch { error ->
                logIfActive(error, OperationType.LIST, "families/$familyId/$subcollection")
                throw error
            }

    fun observeGoals(familyId: String): Flow<List<Goal>> = observeList(familyId, "goals")
    fun observeReminders(familyId: String): Flow<List<Reminder>> = observeList(familyId, "reminders")
    fun observeBigExpenses(familyId: String): Flow<List<BigExpense>> = observeList(familyId, "big_expenses")
    fun observeContracts(familyId: String): Flow<List<ContractItem>> = observeList(familyId, "contracts")
    fun observeBabyAppointments(familyId: String): Flow<List<BabyAppointment>> = observeList(familyId, "baby_appointments")
    fun observeBabyMemories(familyId: String): Flow<List<BabyMemory>> = observeList(familyId, "baby_memories")
    fun observeBabyExpenses(familyId: String): Flow<List<BabyExpense>> = observeList(familyId, "baby_expenses")
    fun observeMeals(familyId: String): Flow<List<MealDay>> = observeList(familyId, "meals")
    fun observeShopping(familyId: String): Flow<List<ShoppingItem>> = observeList(familyId, "shopping")
    fun observeReviews(familyId: String): Flow<List<MonthlyReview>> = observeList(familyId, "monthly_reviews")
    fun observeSuggestionTemplates(familyId: String): Flow<List<SuggestionTemplate>> =
        observeList(familyId, "suggestion_templates")
    fun observeHomeTasks(familyId: String): Flow<List<HomeTask>> = observeList(familyId, "home_tasks")
    fun observeCoupleDates(familyId: String): Flow<List<CoupleDate>> = observeList(familyId, "couple_dates")
    fun observeBabyChecklist(familyId: String): Flow<List<BabyChecklistItem>> = observeList(familyId, "baby_checklist")
    fun observeMonthlySavings(familyId: String): Flow<List<MonthlySaving>> = observeList(familyId, "monthly_savings")
    fun observeFamilyRecipes(familyId: String): Flow<List<FamilyRecipe>> = observeList(familyId, "family_recipes")
    fun observeImportantRecords(familyId: String): Flow<List<ImportantRecord>> = observeList(familyId, "important_records")
    fun observeMaintenanceItems(familyId: String): Flow<List<MaintenanceItem>> = observeList(familyId, "maintenance_items")

    // Keep compatibility with the first Web release's legacy profile document.
    // New profiles use current; legacy data is never deleted or silently migrated.
    fun observeBabyProfile(familyId: String): Flow<BabyProfile?> =
        observeList<BabyProfile>(familyId, "baby_profile").map { profiles ->
            profiles.firstOrNull { it.id == "current" }
                ?: profiles.firstOrNull { it.id == "main" }
        }

    fun observeFinanceTargets(familyId: String): Flow<FinanceTargets?> =
        fam(familyId).collection("finance_targets").document("2027")
            .snapshots()
            .map { snap ->
                if (!snap.exists()) null
                else snap.toObject(FinanceTargets::class.java, DocumentSnapshot.ServerTimestampBehavior.ESTIMATE)
            }
            .catch { error ->
                logIfActive(error, OperationType.GET, "families/$familyId/finance_targets/2027")
                throw error
            }

    // --- GOALS ---
    suspend fun saveGoal(
        familyId: String,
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
    ): Result<Unit> = runWrite(
        if (existingId.isNullOrBlank()) OperationType.CREATE else OperationType.UPDATE,
        "families/$familyId/goals/${existingId ?: "new"}",
    ) {
        val uid = requireUserId()
        val cleanTitle = title.trim().take(120)
        require(cleanTitle.isNotEmpty()) { "Indica o que queres alcançar." }
        val subtaskMaps = subtasks.take(30).map {
            mapOf(
                "id" to it.id.ifBlank { UUID.randomUUID().toString().take(8) },
                "title" to it.title.trim().take(120),
                "done" to it.done,
            )
        }
        val cleanCost = estimatedCost.coerceIn(0.0, 10_000_000.0)
        val cleanProgress = progress.coerceIn(0, 100)
        val col = fam(familyId).collection("goals")
        if (existingId.isNullOrBlank()) {
            val payload = buildMap<String, Any> {
                put("title", cleanTitle)
                put("area", area.name)
                if (targetDate.isNotBlank()) put("targetDate", targetDate.trim().take(20))
                put("estimatedCost", cleanCost)
                if (firstStep.isNotBlank()) put("firstStep", firstStep.trim().take(200))
                put("owner", owner.name)
                put("progress", cleanProgress)
                put("status", status.name)
                put("subtasks", subtaskMaps)
                put("createdByUid", uid)
                put("createdAt", FieldValue.serverTimestamp())
                put("updatedAt", FieldValue.serverTimestamp())
            }
            col.document().set(payload).await()
        } else {
            val payload = mapOf(
                "title" to cleanTitle,
                "area" to area.name,
                "targetDate" to targetDate.trim().take(20),
                "estimatedCost" to cleanCost,
                "firstStep" to firstStep.trim().take(200),
                "owner" to owner.name,
                "progress" to cleanProgress,
                "status" to status.name,
                "subtasks" to subtaskMaps,
                "updatedAt" to FieldValue.serverTimestamp(),
            )
            col.document(existingId).update(payload).await()
        }
    }

    suspend fun toggleGoalSubtask(
        familyId: String,
        goal: Goal,
        subtaskId: String,
    ): Result<Unit> = runWrite(OperationType.UPDATE, "families/$familyId/goals/${goal.id}") {
        requireUserId()
        val updated = goal.parsedSubtasks().map {
            if (it.id == subtaskId) it.copy(done = !it.done) else it
        }
        val newProgress = if (updated.isNotEmpty()) {
            (updated.count { it.done } * 100) / updated.size
        } else goal.progressInt
        val maps = updated.map { mapOf("id" to it.id, "title" to it.title, "done" to it.done) }
        val newStatus = if (updated.isNotEmpty() && updated.all { it.done }) GoalStatus.COMPLETED else GoalStatus.ACTIVE
        fam(familyId).collection("goals").document(goal.id).update(
            mapOf(
                "subtasks" to maps,
                "progress" to newProgress,
                "status" to newStatus.name,
                "updatedAt" to FieldValue.serverTimestamp(),
            ),
        ).await()
    }

    suspend fun updateGoalProgress(familyId: String, goalId: String, progress: Int): Result<Unit> =
        runWrite(OperationType.UPDATE, "families/$familyId/goals/$goalId") {
            requireUserId()
            val clamped = progress.coerceIn(0, 100)
            val status = if (clamped == 100) GoalStatus.COMPLETED else GoalStatus.ACTIVE
            fam(familyId).collection("goals").document(goalId).update(
                mapOf(
                    "progress" to clamped,
                    "status" to status.name,
                    "updatedAt" to FieldValue.serverTimestamp(),
                ),
            ).await()
        }

    suspend fun deleteGoal(familyId: String, goalId: String): Result<Unit> =
        runWrite(OperationType.DELETE, "families/$familyId/goals/$goalId") {
            requireUserId()
            fam(familyId).collection("goals").document(goalId).delete().await()
        }

    // --- REMINDERS ---
    suspend fun addReminder(
        familyId: String,
        title: String,
        dueDate: String,
        owner: OwnerRole,
    ): Result<Unit> = runWrite(OperationType.CREATE, "families/$familyId/reminders") {
        val uid = requireUserId()
        val clean = title.trim().take(120)
        require(clean.isNotEmpty()) { "Escreve um lembrete." }
        val payload = buildMap<String, Any> {
            put("title", clean)
            if (dueDate.isNotBlank()) put("dueDate", dueDate.trim().take(20))
            put("owner", owner.name)
            put("done", false)
            put("createdByUid", uid)
            put("createdAt", FieldValue.serverTimestamp())
            put("updatedAt", FieldValue.serverTimestamp())
        }
        fam(familyId).collection("reminders").document().set(payload).await()
    }

    suspend fun toggleReminder(familyId: String, reminder: Reminder): Result<Unit> =
        runWrite(OperationType.UPDATE, "families/$familyId/reminders/${reminder.id}") {
            requireUserId()
            fam(familyId).collection("reminders").document(reminder.id).update(
                mapOf(
                    "done" to !reminder.done,
                    "updatedAt" to FieldValue.serverTimestamp(),
                ),
            ).await()
        }

    suspend fun deleteReminder(familyId: String, id: String): Result<Unit> =
        runWrite(OperationType.DELETE, "families/$familyId/reminders/$id") {
            requireUserId()
            fam(familyId).collection("reminders").document(id).delete().await()
        }

    // --- FINANCE TARGETS ---
    suspend fun saveFinanceTargets(
        familyId: String,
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
    ): Result<Unit> = runWrite(
        if (exists) OperationType.UPDATE else OperationType.CREATE,
        "families/$familyId/finance_targets/2027",
    ) {
        val uid = requireUserId()
        val ref = fam(familyId).collection("finance_targets").document("2027")
        val common = mapOf(
            "year" to 2027,
            "monthlySaving" to monthlySaving.coerceIn(0.0, 10_000_000.0),
            "yearEndTotal" to yearEndTotal.coerceIn(0.0, 10_000_000.0),
            "emergencyFund" to emergencyFund.coerceIn(0.0, 10_000_000.0),
            "investment" to investment.coerceIn(0.0, 10_000_000.0),
            "debtPayoff" to debtPayoff.coerceIn(0.0, 10_000_000.0),
            "currentSaved" to currentSaved.coerceIn(0.0, 10_000_000.0),
            "currentEmergencyFund" to currentEmergencyFund.coerceIn(0.0, 10_000_000.0),
            "currentInvestment" to currentInvestment.coerceIn(0.0, 10_000_000.0),
            "currentDebtPaid" to currentDebtPaid.coerceIn(0.0, 10_000_000.0),
            "updatedAt" to FieldValue.serverTimestamp(),
        )
        if (exists) {
            ref.update(common).await()
        } else {
            ref.set(
                common + mapOf(
                    "createdByUid" to uid,
                    "createdAt" to FieldValue.serverTimestamp(),
                ),
            ).await()
        }
    }

    // --- BIG EXPENSES ---
    suspend fun saveBigExpense(
        familyId: String,
        existingId: String?,
        title: String,
        month: Int,
        amount: Double,
        category: String,
        paid: Boolean,
    ): Result<Unit> = runWrite(
        if (existingId.isNullOrBlank()) OperationType.CREATE else OperationType.UPDATE,
        "families/$familyId/big_expenses",
    ) {
        val uid = requireUserId()
        val clean = title.trim().take(120)
        require(clean.isNotEmpty()) { "Indica a descrição da despesa." }
        val col = fam(familyId).collection("big_expenses")
        if (existingId.isNullOrBlank()) {
            val payload = buildMap<String, Any> {
                put("title", clean)
                put("month", month.coerceIn(1, 12))
                put("amount", amount.coerceIn(0.0, 10_000_000.0))
                if (category.isNotBlank()) put("category", category.trim().take(60))
                put("paid", paid)
                put("createdByUid", uid)
                put("createdAt", FieldValue.serverTimestamp())
                put("updatedAt", FieldValue.serverTimestamp())
            }
            col.document().set(payload).await()
        } else {
            col.document(existingId).update(
                mapOf(
                    "title" to clean,
                    "month" to month.coerceIn(1, 12),
                    "amount" to amount.coerceIn(0.0, 10_000_000.0),
                    "category" to category.trim().take(60),
                    "paid" to paid,
                    "updatedAt" to FieldValue.serverTimestamp(),
                ),
            ).await()
        }
    }

    suspend fun toggleBigExpensePaid(familyId: String, expense: BigExpense): Result<Unit> =
        runWrite(OperationType.UPDATE, "families/$familyId/big_expenses/${expense.id}") {
            requireUserId()
            fam(familyId).collection("big_expenses").document(expense.id).update(
                mapOf("paid" to !expense.paid, "updatedAt" to FieldValue.serverTimestamp()),
            ).await()
        }

    suspend fun deleteBigExpense(familyId: String, id: String): Result<Unit> =
        runWrite(OperationType.DELETE, "families/$familyId/big_expenses/$id") {
            requireUserId()
            fam(familyId).collection("big_expenses").document(id).delete().await()
        }

    // --- CONTRACTS ---
    suspend fun saveContract(
        familyId: String,
        existingId: String?,
        title: String,
        kind: ContractKind,
        cost: Double,
        billingCycle: BillingCycle,
        renewalDate: String,
        notes: String,
    ): Result<Unit> = runWrite(
        if (existingId.isNullOrBlank()) OperationType.CREATE else OperationType.UPDATE,
        "families/$familyId/contracts",
    ) {
        val uid = requireUserId()
        val clean = title.trim().take(120)
        require(clean.isNotEmpty()) { "Indica o nome do contrato ou subscrição." }
        val col = fam(familyId).collection("contracts")
        if (existingId.isNullOrBlank()) {
            val payload = buildMap<String, Any> {
                put("title", clean)
                put("kind", kind.name)
                put("cost", cost.coerceIn(0.0, 10_000_000.0))
                put("billingCycle", billingCycle.name)
                if (renewalDate.isNotBlank()) put("renewalDate", renewalDate.trim().take(20))
                if (notes.isNotBlank()) put("notes", notes.trim().take(300))
                put("createdByUid", uid)
                put("createdAt", FieldValue.serverTimestamp())
                put("updatedAt", FieldValue.serverTimestamp())
            }
            col.document().set(payload).await()
        } else {
            col.document(existingId).update(
                mapOf(
                    "title" to clean,
                    "kind" to kind.name,
                    "cost" to cost.coerceIn(0.0, 10_000_000.0),
                    "billingCycle" to billingCycle.name,
                    "renewalDate" to renewalDate.trim().take(20),
                    "notes" to notes.trim().take(300),
                    "updatedAt" to FieldValue.serverTimestamp(),
                ),
            ).await()
        }
    }

    suspend fun deleteContract(familyId: String, id: String): Result<Unit> =
        runWrite(OperationType.DELETE, "families/$familyId/contracts/$id") {
            requireUserId()
            fam(familyId).collection("contracts").document(id).delete().await()
        }

    // --- BABY ---
    suspend fun saveBabyAppointment(
        familyId: String,
        existingId: String?,
        title: String,
        kind: AppointmentKind,
        date: String,
        notes: String,
        completed: Boolean,
    ): Result<Unit> = runWrite(
        if (existingId.isNullOrBlank()) OperationType.CREATE else OperationType.UPDATE,
        "families/$familyId/baby_appointments",
    ) {
        val uid = requireUserId()
        val clean = title.trim().take(120)
        require(clean.isNotEmpty()) { "Indica o título da consulta ou vacina." }
        val col = fam(familyId).collection("baby_appointments")
        if (existingId.isNullOrBlank()) {
            val payload = buildMap<String, Any> {
                put("title", clean)
                put("kind", kind.name)
                if (date.isNotBlank()) put("date", date.trim().take(20))
                if (notes.isNotBlank()) put("notes", notes.trim().take(300))
                put("completed", completed)
                put("createdByUid", uid)
                put("createdAt", FieldValue.serverTimestamp())
                put("updatedAt", FieldValue.serverTimestamp())
            }
            col.document().set(payload).await()
        } else {
            col.document(existingId).update(
                mapOf(
                    "title" to clean,
                    "kind" to kind.name,
                    "date" to date.trim().take(20),
                    "notes" to notes.trim().take(300),
                    "completed" to completed,
                    "updatedAt" to FieldValue.serverTimestamp(),
                ),
            ).await()
        }
    }

    suspend fun toggleBabyAppointmentDone(familyId: String, item: BabyAppointment): Result<Unit> =
        runWrite(OperationType.UPDATE, "families/$familyId/baby_appointments/${item.id}") {
            requireUserId()
            fam(familyId).collection("baby_appointments").document(item.id).update(
                mapOf("completed" to !item.completed, "updatedAt" to FieldValue.serverTimestamp()),
            ).await()
        }

    suspend fun deleteBabyAppointment(familyId: String, id: String): Result<Unit> =
        runWrite(OperationType.DELETE, "families/$familyId/baby_appointments/$id") {
            requireUserId()
            fam(familyId).collection("baby_appointments").document(id).delete().await()
        }

    suspend fun addBabyMemory(familyId: String, month: Int, year: Int, text: String): Result<Unit> =
        runWrite(OperationType.CREATE, "families/$familyId/baby_memories") {
            val uid = requireUserId()
            val clean = text.trim().take(1000)
            require(clean.isNotEmpty()) { "Escreve uma memória ou marco." }
            fam(familyId).collection("baby_memories").document().set(
                mapOf(
                    "month" to month.coerceIn(1, 12),
                    "year" to year.coerceIn(2026, 2100),
                    "text" to clean,
                    "createdByUid" to uid,
                    "createdAt" to FieldValue.serverTimestamp(),
                    "updatedAt" to FieldValue.serverTimestamp(),
                ),
            ).await()
        }

    suspend fun deleteBabyMemory(familyId: String, id: String): Result<Unit> =
        runWrite(OperationType.DELETE, "families/$familyId/baby_memories/$id") {
            requireUserId()
            fam(familyId).collection("baby_memories").document(id).delete().await()
        }

    suspend fun addBabyExpense(
        familyId: String,
        title: String,
        month: Int,
        amount: Double,
    ): Result<Unit> = runWrite(OperationType.CREATE, "families/$familyId/baby_expenses") {
        val uid = requireUserId()
        val clean = title.trim().take(120)
        require(clean.isNotEmpty()) { "Indica o item ou despesa." }
        fam(familyId).collection("baby_expenses").document().set(
            mapOf(
                "title" to clean,
                "month" to month.coerceIn(1, 12),
                "amount" to amount.coerceIn(0.0, 10_000_000.0),
                "purchased" to false,
                "createdByUid" to uid,
                "createdAt" to FieldValue.serverTimestamp(),
                "updatedAt" to FieldValue.serverTimestamp(),
            ),
        ).await()
    }

    suspend fun toggleBabyExpense(familyId: String, item: BabyExpense): Result<Unit> =
        runWrite(OperationType.UPDATE, "families/$familyId/baby_expenses/${item.id}") {
            requireUserId()
            fam(familyId).collection("baby_expenses").document(item.id).update(
                mapOf("purchased" to !item.purchased, "updatedAt" to FieldValue.serverTimestamp()),
            ).await()
        }

    suspend fun deleteBabyExpense(familyId: String, id: String): Result<Unit> =
        runWrite(OperationType.DELETE, "families/$familyId/baby_expenses/$id") {
            requireUserId()
            fam(familyId).collection("baby_expenses").document(id).delete().await()
        }

    // --- MEALS, SHOPPING, REVIEWS, TEMPLATES ---
    suspend fun saveMealDay(
        familyId: String,
        dayKey: String,
        dayIndex: Int,
        lunch: String,
        dinner: String,
        exists: Boolean,
    ): Result<Unit> = runWrite(
        if (exists) OperationType.UPDATE else OperationType.CREATE,
        "families/$familyId/meals/$dayKey",
    ) {
        val uid = requireUserId()
        val ref = fam(familyId).collection("meals").document(dayKey)
        if (exists) {
            ref.update(
                mapOf(
                    "dayIndex" to dayIndex.coerceIn(0, 6),
                    "lunch" to lunch.trim().take(160),
                    "dinner" to dinner.trim().take(160),
                    "updatedAt" to FieldValue.serverTimestamp(),
                ),
            ).await()
        } else {
            val payload = buildMap<String, Any> {
                put("dayIndex", dayIndex.coerceIn(0, 6))
                put("lunch", lunch.trim().take(160))
                put("dinner", dinner.trim().take(160))
                put("createdByUid", uid)
                put("createdAt", FieldValue.serverTimestamp())
                put("updatedAt", FieldValue.serverTimestamp())
            }
            ref.set(payload).await()
        }
    }

    suspend fun addShoppingItem(familyId: String, name: String, quantity: String): Result<Unit> =
        runWrite(OperationType.CREATE, "families/$familyId/shopping") {
            val uid = requireUserId()
            val clean = name.trim().take(120)
            require(clean.isNotEmpty()) { "Escreve o nome do artigo." }
            val payload = buildMap<String, Any> {
                put("name", clean)
                if (quantity.isNotBlank()) put("quantity", quantity.trim().take(40))
                put("checked", false)
                put("createdByUid", uid)
                put("createdAt", FieldValue.serverTimestamp())
                put("updatedAt", FieldValue.serverTimestamp())
            }
            fam(familyId).collection("shopping").document().set(payload).await()
        }

    suspend fun toggleShoppingItem(familyId: String, item: ShoppingItem): Result<Unit> =
        runWrite(OperationType.UPDATE, "families/$familyId/shopping/${item.id}") {
            requireUserId()
            fam(familyId).collection("shopping").document(item.id).update(
                mapOf("checked" to !item.checked, "updatedAt" to FieldValue.serverTimestamp()),
            ).await()
        }

    suspend fun deleteShoppingItem(familyId: String, id: String): Result<Unit> =
        runWrite(OperationType.DELETE, "families/$familyId/shopping/$id") {
            requireUserId()
            fam(familyId).collection("shopping").document(id).delete().await()
        }

    suspend fun clearCheckedShoppingItems(familyId: String, items: List<ShoppingItem>): Result<Unit> =
        runWrite(OperationType.DELETE, "families/$familyId/shopping") {
            requireUserId()
            val checked = items.filter { it.checked }
            if (checked.isEmpty()) return@runWrite
            val batch = db.batch()
            checked.forEach { batch.delete(fam(familyId).collection("shopping").document(it.id)) }
            batch.commit().await()
        }

    suspend fun saveMonthlyReview(
        familyId: String,
        yearMonth: String,
        wentWell: String,
        toAdjust: String,
        exists: Boolean,
    ): Result<Unit> = runWrite(
        if (exists) OperationType.UPDATE else OperationType.CREATE,
        "families/$familyId/monthly_reviews/$yearMonth",
    ) {
        val uid = requireUserId()
        val ref = fam(familyId).collection("monthly_reviews").document(yearMonth)
        if (exists) {
            ref.update(
                mapOf(
                    "yearMonth" to yearMonth,
                    "wentWell" to wentWell.trim().take(1500),
                    "toAdjust" to toAdjust.trim().take(1500),
                    "updatedAt" to FieldValue.serverTimestamp(),
                ),
            ).await()
        } else {
            ref.set(
                mapOf(
                    "yearMonth" to yearMonth,
                    "wentWell" to wentWell.trim().take(1500),
                    "toAdjust" to toAdjust.trim().take(1500),
                    "createdByUid" to uid,
                    "createdAt" to FieldValue.serverTimestamp(),
                    "updatedAt" to FieldValue.serverTimestamp(),
                ),
            ).await()
        }
    }

    suspend fun saveSuggestionTemplate(
        familyId: String,
        existingId: String?,
        area: GoalArea,
        title: String,
        firstStep: String,
        hidden: Boolean = false,
    ): Result<Unit> = runWrite(
        if (existingId.isNullOrBlank()) OperationType.CREATE else OperationType.UPDATE,
        "families/$familyId/suggestion_templates",
    ) {
        val uid = requireUserId()
        val cleanTitle = title.trim().take(120)
        require(cleanTitle.isNotEmpty()) { "Escreve o texto da sugestão." }
        val col = fam(familyId).collection("suggestion_templates")
        if (existingId.isNullOrBlank()) {
            val payload = buildMap<String, Any> {
                put("area", area.name)
                put("title", cleanTitle)
                if (firstStep.isNotBlank()) put("firstStep", firstStep.trim().take(200))
                put("hidden", hidden)
                put("createdByUid", uid)
                put("createdAt", FieldValue.serverTimestamp())
                put("updatedAt", FieldValue.serverTimestamp())
            }
            col.document().set(payload).await()
        } else {
            col.document(existingId).update(
                mapOf(
                    "area" to area.name,
                    "title" to cleanTitle,
                    "firstStep" to firstStep.trim().take(200),
                    "hidden" to hidden,
                    "updatedAt" to FieldValue.serverTimestamp(),
                ),
            ).await()
        }
    }

    suspend fun deleteSuggestionTemplate(familyId: String, id: String): Result<Unit> =
        runWrite(OperationType.DELETE, "families/$familyId/suggestion_templates/$id") {
            requireUserId()
            fam(familyId).collection("suggestion_templates").document(id).delete().await()
        }

    // --- HOME TASKS ---
    suspend fun saveHomeTask(
        familyId: String,
        existingId: String?,
        title: String,
        frequency: TaskFrequency,
        owner: OwnerRole,
        room: String,
        done: Boolean,
    ): Result<Unit> = runWrite(
        if (existingId.isNullOrBlank()) OperationType.CREATE else OperationType.UPDATE,
        "families/$familyId/home_tasks",
    ) {
        val uid = requireUserId()
        val clean = title.trim().take(120)
        require(clean.isNotEmpty()) { "Indica a tarefa de casa." }
        val col = fam(familyId).collection("home_tasks")
        if (existingId.isNullOrBlank()) {
            val payload = buildMap<String, Any> {
                put("title", clean)
                put("frequency", frequency.name)
                put("owner", owner.name)
                if (room.isNotBlank()) put("room", room.trim().take(60))
                put("done", done)
                put("createdByUid", uid)
                put("createdAt", FieldValue.serverTimestamp())
                put("updatedAt", FieldValue.serverTimestamp())
            }
            col.document().set(payload).await()
        } else {
            col.document(existingId).update(
                mapOf(
                    "title" to clean,
                    "frequency" to frequency.name,
                    "owner" to owner.name,
                    "room" to room.trim().take(60),
                    "done" to done,
                    "updatedAt" to FieldValue.serverTimestamp(),
                ),
            ).await()
        }
    }

    suspend fun toggleHomeTask(familyId: String, task: HomeTask): Result<Unit> =
        runWrite(OperationType.UPDATE, "families/$familyId/home_tasks/${task.id}") {
            requireUserId()
            fam(familyId).collection("home_tasks").document(task.id).update(
                mapOf("done" to !task.done, "updatedAt" to FieldValue.serverTimestamp()),
            ).await()
        }

    suspend fun resetDoneHomeTasks(familyId: String, tasks: List<HomeTask>): Result<Unit> =
        runWrite(OperationType.UPDATE, "families/$familyId/home_tasks") {
            requireUserId()
            val doneTasks = tasks.filter { it.done }
            if (doneTasks.isEmpty()) return@runWrite
            val batch = db.batch()
            doneTasks.forEach { t ->
                batch.update(
                    fam(familyId).collection("home_tasks").document(t.id),
                    mapOf("done" to false, "updatedAt" to FieldValue.serverTimestamp()),
                )
            }
            batch.commit().await()
        }

    suspend fun deleteHomeTask(familyId: String, id: String): Result<Unit> =
        runWrite(OperationType.DELETE, "families/$familyId/home_tasks/$id") {
            requireUserId()
            fam(familyId).collection("home_tasks").document(id).delete().await()
        }

    // --- COUPLE DATES & SUPPORT NETWORK ---
    suspend fun saveCoupleDate(
        familyId: String,
        existingId: String?,
        title: String,
        kind: CoupleDateKind,
        date: String,
        who: String,
        notes: String,
    ): Result<Unit> = runWrite(
        if (existingId.isNullOrBlank()) OperationType.CREATE else OperationType.UPDATE,
        "families/$familyId/couple_dates",
    ) {
        val uid = requireUserId()
        val clean = title.trim().take(120)
        require(clean.isNotEmpty()) { "Indica o título da data ou apoio." }
        val col = fam(familyId).collection("couple_dates")
        if (existingId.isNullOrBlank()) {
            val payload = buildMap<String, Any> {
                put("title", clean)
                put("kind", kind.name)
                if (date.isNotBlank()) put("date", date.trim().take(20))
                if (who.isNotBlank()) put("who", who.trim().take(80))
                if (notes.isNotBlank()) put("notes", notes.trim().take(300))
                put("createdByUid", uid)
                put("createdAt", FieldValue.serverTimestamp())
                put("updatedAt", FieldValue.serverTimestamp())
            }
            col.document().set(payload).await()
        } else {
            col.document(existingId).update(
                mapOf(
                    "title" to clean,
                    "kind" to kind.name,
                    "date" to date.trim().take(20),
                    "who" to who.trim().take(80),
                    "notes" to notes.trim().take(300),
                    "updatedAt" to FieldValue.serverTimestamp(),
                ),
            ).await()
        }
    }

    suspend fun deleteCoupleDate(familyId: String, id: String): Result<Unit> =
        runWrite(OperationType.DELETE, "families/$familyId/couple_dates/$id") {
            requireUserId()
            fam(familyId).collection("couple_dates").document(id).delete().await()
        }

    // --- BABY PRACTICAL PROFILE & BAG CHECKLIST ---
    suspend fun saveBabyProfile(
        familyId: String,
        exists: Boolean,
        clothingSize: String,
        diaperSize: String,
        introducedFoods: String,
        allergiesNotes: String,
    ): Result<Unit> = runWrite(
        if (exists) OperationType.UPDATE else OperationType.CREATE,
        "families/$familyId/baby_profile/current",
    ) {
        val uid = requireUserId()
        val current = fam(familyId).collection("baby_profile").document("current")
        val legacy = fam(familyId).collection("baby_profile").document("main")
        val fields = mapOf(
            "clothingSize" to clothingSize.trim().take(60),
            "diaperSize" to diaperSize.trim().take(60),
            "introducedFoods" to introducedFoods.trim().take(1000),
            "allergiesNotes" to allergiesNotes.trim().take(500),
            "updatedAt" to FieldValue.serverTimestamp(),
        )
        db.runTransaction { transaction ->
            val currentSnap = transaction.get(current)
            val legacySnap = transaction.get(legacy)
            check(!(currentSnap.exists() && legacySnap.exists())) {
                "Existem dois perfis do bebé. É necessário reconciliá-los antes de editar; nenhum foi alterado."
            }
            when {
                currentSnap.exists() -> transaction.update(current, fields)
                legacySnap.exists() -> transaction.update(legacy, fields)
                else -> transaction.set(current, fields + mapOf(
                    "createdByUid" to uid,
                    "createdAt" to FieldValue.serverTimestamp(),
                ))
            }
            Unit
        }.await()
    }

    suspend fun addBabyChecklistItem(
        familyId: String,
        title: String,
        category: BabyBagCategory,
    ): Result<Unit> = runWrite(OperationType.CREATE, "families/$familyId/baby_checklist") {
        val uid = requireUserId()
        val clean = title.trim().take(120)
        require(clean.isNotEmpty()) { "Indica o item para a mala." }
        fam(familyId).collection("baby_checklist").document().set(
            mapOf(
                "title" to clean,
                "category" to category.name,
                "packed" to false,
                "createdByUid" to uid,
                "createdAt" to FieldValue.serverTimestamp(),
                "updatedAt" to FieldValue.serverTimestamp(),
            ),
        ).await()
    }

    suspend fun toggleBabyChecklistItem(familyId: String, item: BabyChecklistItem): Result<Unit> =
        runWrite(OperationType.UPDATE, "families/$familyId/baby_checklist/${item.id}") {
            requireUserId()
            fam(familyId).collection("baby_checklist").document(item.id).update(
                mapOf("packed" to !item.packed, "updatedAt" to FieldValue.serverTimestamp()),
            ).await()
        }

    suspend fun resetBabyChecklist(familyId: String, items: List<BabyChecklistItem>): Result<Unit> =
        runWrite(OperationType.UPDATE, "families/$familyId/baby_checklist") {
            requireUserId()
            val packed = items.filter { it.packed }
            if (packed.isEmpty()) return@runWrite
            val batch = db.batch()
            packed.forEach { item ->
                batch.update(
                    fam(familyId).collection("baby_checklist").document(item.id),
                    mapOf("packed" to false, "updatedAt" to FieldValue.serverTimestamp()),
                )
            }
            batch.commit().await()
        }

    suspend fun deleteBabyChecklistItem(familyId: String, id: String): Result<Unit> =
        runWrite(OperationType.DELETE, "families/$familyId/baby_checklist/$id") {
            requireUserId()
            fam(familyId).collection("baby_checklist").document(id).delete().await()
        }

    // --- MONTHLY SAVINGS ---
    suspend fun saveMonthlySaving(
        familyId: String,
        yearMonth: String,
        saved: Double,
        invested: Double,
        debtPaid: Double,
        notes: String,
        exists: Boolean,
    ): Result<Unit> = runWrite(
        if (exists) OperationType.UPDATE else OperationType.CREATE,
        "families/$familyId/monthly_savings/$yearMonth",
    ) {
        val uid = requireUserId()
        val ref = fam(familyId).collection("monthly_savings").document(yearMonth)
        val s = saved.coerceIn(0.0, 10_000_000.0)
        val i = invested.coerceIn(0.0, 10_000_000.0)
        val d = debtPaid.coerceIn(0.0, 10_000_000.0)
        val n = notes.trim().take(300)
        if (exists) {
            ref.update(
                mapOf(
                    "saved" to s,
                    "invested" to i,
                    "debtPaid" to d,
                    "notes" to n,
                    "updatedAt" to FieldValue.serverTimestamp(),
                ),
            ).await()
        } else {
            val payload = buildMap<String, Any> {
                put("yearMonth", yearMonth)
                put("saved", s)
                put("invested", i)
                put("debtPaid", d)
                if (n.isNotEmpty()) put("notes", n)
                put("createdByUid", uid)
                put("createdAt", FieldValue.serverTimestamp())
                put("updatedAt", FieldValue.serverTimestamp())
            }
            ref.set(payload).await()
        }
    }

    // --- FAMILY RECIPES ---
    suspend fun saveFamilyRecipe(
        familyId: String,
        existingId: String?,
        title: String,
        freezable: Boolean,
        ingredients: List<String>,
        notes: String,
    ): Result<Unit> = runWrite(
        if (existingId.isNullOrBlank()) OperationType.CREATE else OperationType.UPDATE,
        "families/$familyId/family_recipes",
    ) {
        val uid = requireUserId()
        val cleanTitle = title.trim().take(120)
        require(cleanTitle.isNotEmpty()) { "Indica o nome da receita." }
        val cleanIngredients = ingredients.map { it.trim().take(80) }.filter { it.isNotEmpty() }.take(40)
        val cleanNotes = notes.trim().take(500)
        val col = fam(familyId).collection("family_recipes")
        if (existingId.isNullOrBlank()) {
            val payload = buildMap<String, Any> {
                put("title", cleanTitle)
                put("freezable", freezable)
                put("ingredients", cleanIngredients)
                if (cleanNotes.isNotEmpty()) put("notes", cleanNotes)
                put("createdByUid", uid)
                put("createdAt", FieldValue.serverTimestamp())
                put("updatedAt", FieldValue.serverTimestamp())
            }
            col.document().set(payload).await()
        } else {
            col.document(existingId).update(
                mapOf(
                    "title" to cleanTitle,
                    "freezable" to freezable,
                    "ingredients" to cleanIngredients,
                    "notes" to cleanNotes,
                    "updatedAt" to FieldValue.serverTimestamp(),
                ),
            ).await()
        }
    }

    suspend fun deleteFamilyRecipe(familyId: String, id: String): Result<Unit> =
        runWrite(OperationType.DELETE, "families/$familyId/family_recipes/$id") {
            requireUserId()
            fam(familyId).collection("family_recipes").document(id).delete().await()
        }

    suspend fun addRecipeIngredientsToShopping(
        familyId: String,
        ingredients: List<String>,
    ): Result<Unit> = runWrite(OperationType.CREATE, "families/$familyId/shopping") {
        val uid = requireUserId()
        val clean = ingredients.map { it.trim().take(120) }.filter { it.isNotEmpty() }.take(40)
        if (clean.isEmpty()) return@runWrite
        val batch = db.batch()
        clean.forEach { itemName ->
            val docRef = fam(familyId).collection("shopping").document()
            batch.set(
                docRef,
                mapOf(
                    "name" to itemName,
                    "checked" to false,
                    "createdByUid" to uid,
                    "createdAt" to FieldValue.serverTimestamp(),
                    "updatedAt" to FieldValue.serverTimestamp(),
                ),
            )
        }
        batch.commit().await()
    }

    // --- IMPORTANT RECORDS (CONTACTS & DOCUMENTS) ---
    suspend fun saveImportantRecord(
        familyId: String,
        existingId: String?,
        title: String,
        kind: ImportantRecordKind,
        phone: String,
        reference: String,
        expiryDate: String,
        notes: String,
    ): Result<Unit> = runWrite(
        if (existingId.isNullOrBlank()) OperationType.CREATE else OperationType.UPDATE,
        "families/$familyId/important_records",
    ) {
        val uid = requireUserId()
        val cleanTitle = title.trim().take(120)
        require(cleanTitle.isNotEmpty()) { "Indica o título do contacto ou documento." }
        val col = fam(familyId).collection("important_records")
        if (existingId.isNullOrBlank()) {
            val payload = buildMap<String, Any> {
                put("title", cleanTitle)
                put("kind", kind.name)
                if (phone.isNotBlank()) put("phone", phone.trim().take(40))
                if (reference.isNotBlank()) put("reference", reference.trim().take(80))
                if (expiryDate.isNotBlank()) put("expiryDate", expiryDate.trim().take(20))
                if (notes.isNotBlank()) put("notes", notes.trim().take(300))
                put("createdByUid", uid)
                put("createdAt", FieldValue.serverTimestamp())
                put("updatedAt", FieldValue.serverTimestamp())
            }
            col.document().set(payload).await()
        } else {
            col.document(existingId).update(
                mapOf(
                    "title" to cleanTitle,
                    "kind" to kind.name,
                    "phone" to phone.trim().take(40),
                    "reference" to reference.trim().take(80),
                    "expiryDate" to expiryDate.trim().take(20),
                    "notes" to notes.trim().take(300),
                    "updatedAt" to FieldValue.serverTimestamp(),
                ),
            ).await()
        }
    }

    suspend fun deleteImportantRecord(familyId: String, id: String): Result<Unit> =
        runWrite(OperationType.DELETE, "families/$familyId/important_records/$id") {
            requireUserId()
            fam(familyId).collection("important_records").document(id).delete().await()
        }

    // --- MAINTENANCE ITEMS (CAR & HOME) ---
    suspend fun saveMaintenanceItem(
        familyId: String,
        existingId: String?,
        title: String,
        kind: MaintenanceKind,
        dueDate: String,
        estimatedCost: Double,
        completed: Boolean,
        notes: String,
    ): Result<Unit> = runWrite(
        if (existingId.isNullOrBlank()) OperationType.CREATE else OperationType.UPDATE,
        "families/$familyId/maintenance_items",
    ) {
        val uid = requireUserId()
        val cleanTitle = title.trim().take(120)
        require(cleanTitle.isNotEmpty()) { "Indica o item de manutenção." }
        val cleanCost = estimatedCost.coerceIn(0.0, 10_000_000.0)
        val col = fam(familyId).collection("maintenance_items")
        if (existingId.isNullOrBlank()) {
            val payload = buildMap<String, Any> {
                put("title", cleanTitle)
                put("kind", kind.name)
                if (dueDate.isNotBlank()) put("dueDate", dueDate.trim().take(20))
                put("estimatedCost", cleanCost)
                put("completed", completed)
                if (notes.isNotBlank()) put("notes", notes.trim().take(300))
                put("createdByUid", uid)
                put("createdAt", FieldValue.serverTimestamp())
                put("updatedAt", FieldValue.serverTimestamp())
            }
            col.document().set(payload).await()
        } else {
            col.document(existingId).update(
                mapOf(
                    "title" to cleanTitle,
                    "kind" to kind.name,
                    "dueDate" to dueDate.trim().take(20),
                    "estimatedCost" to cleanCost,
                    "completed" to completed,
                    "notes" to notes.trim().take(300),
                    "updatedAt" to FieldValue.serverTimestamp(),
                ),
            ).await()
        }
    }

    suspend fun toggleMaintenanceItem(familyId: String, item: MaintenanceItem): Result<Unit> =
        runWrite(OperationType.UPDATE, "families/$familyId/maintenance_items/${item.id}") {
            requireUserId()
            fam(familyId).collection("maintenance_items").document(item.id).update(
                mapOf("completed" to !item.completed, "updatedAt" to FieldValue.serverTimestamp()),
            ).await()
        }

    suspend fun deleteMaintenanceItem(familyId: String, id: String): Result<Unit> =
        runWrite(OperationType.DELETE, "families/$familyId/maintenance_items/$id") {
            requireUserId()
            fam(familyId).collection("maintenance_items").document(id).delete().await()
        }

    private suspend fun runWrite(
        op: OperationType,
        path: String,
        block: suspend () -> Unit,
    ): Result<Unit> = try {
        block()
        Result.success(Unit)
    } catch (e: CancellationException) {
        throw e
    } catch (e: Exception) {
        handleFirestoreError(e, op, path)
        Result.failure(e)
    }

    private fun logIfActive(error: Throwable, op: OperationType, path: String) {
        val fsError = generateSequence(error) { it.cause }
            .filterIsInstance<FirebaseFirestoreException>()
            .firstOrNull()
        if (fsError == null && error is CancellationException) return
        val ex = fsError ?: (error as? Exception) ?: return
        if (auth.currentUser != null) {
            handleFirestoreError(ex, op, path)
        }
    }
}
