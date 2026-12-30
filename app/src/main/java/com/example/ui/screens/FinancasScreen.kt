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
import androidx.compose.material.icons.rounded.AccountBalanceWallet
import androidx.compose.material.icons.rounded.Add
import androidx.compose.material.icons.rounded.CheckCircle
import androidx.compose.material.icons.rounded.Description
import androidx.compose.material.icons.rounded.RadioButtonUnchecked
import androidx.compose.material.icons.rounded.Savings
import androidx.compose.material3.Button
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.FilterChip
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.LinearProgressIndicator
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.ModalBottomSheet
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.SegmentedButton
import androidx.compose.material3.SegmentedButtonDefaults
import androidx.compose.material3.SingleChoiceSegmentedButtonRow
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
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
import androidx.compose.ui.unit.dp
import com.example.data.BigExpense
import com.example.data.BillingCycle
import com.example.data.ContractItem
import com.example.data.ContractKind
import com.example.data.FinanceTargets
import com.example.data.MonthlySaving
import com.example.data.PtFormat
import com.example.ui.components.EditorialCard
import com.example.ui.components.EmptyStateCard
import com.example.ui.components.IsoDateField
import com.example.ui.components.PillBadge
import com.example.ui.components.SectionHeader
import com.example.ui.components.parseEuroInput

@Composable
fun FinancasScreen(
    targets: FinanceTargets?,
    monthlySavings: List<MonthlySaving>,
    bigExpenses: List<BigExpense>,
    contracts: List<ContractItem>,
    onSaveTargets: (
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
    ) -> Unit,
    onSaveMonthlySaving: (yearMonth: String, saved: Double, invested: Double, debtPaid: Double, notes: String, exists: Boolean) -> Unit,
    onSaveBigExpense: (existingId: String?, title: String, month: Int, amount: Double, category: String, paid: Boolean) -> Unit,
    onToggleBigExpensePaid: (BigExpense) -> Unit,
    onDeleteBigExpense: (String) -> Unit,
    onSaveContract: (existingId: String?, title: String, kind: ContractKind, cost: Double, billingCycle: BillingCycle, renewalDate: String, notes: String) -> Unit,
    onDeleteContract: (String) -> Unit,
) {
    var tab by remember { mutableIntStateOf(0) } // 0 = Metas, 1 = Mensal, 2 = Despesas, 3 = Contratos
    var showTargetsSheet by remember { mutableStateOf(false) }
    var editingMonthYm by remember { mutableStateOf<String?>(null) }
    val mapByYm = remember(monthlySavings) {
        monthlySavings.associateBy { it.yearMonth.ifBlank { it.id } }
    }
    var showExpenseSheet by remember { mutableStateOf(false) }
    var editingExpense by remember { mutableStateOf<BigExpense?>(null) }
    var showContractSheet by remember { mutableStateOf(false) }
    var editingContract by remember { mutableStateOf<ContractItem?>(null) }

    val totalBigExpenses = remember(bigExpenses) { bigExpenses.sumOf { it.amount } }
    val paidBigExpenses = remember(bigExpenses) { bigExpenses.filter { it.paid }.sumOf { it.amount } }
    val monthlyEquivalentContracts = remember(contracts) {
        contracts.sumOf { if (it.cycle == BillingCycle.MENSAL) it.cost else it.cost / 12.0 }
    }

    LazyColumn(
        modifier = Modifier.fillMaxSize(),
        contentPadding = PaddingValues(start = 20.dp, end = 20.dp, top = 18.dp, bottom = 104.dp),
        verticalArrangement = Arrangement.spacedBy(16.dp),
    ) {
        item {
            Column {
                Text(
                    text = "Finanças",
                    style = MaterialTheme.typography.displayMedium,
                    color = MaterialTheme.colorScheme.onBackground,
                )
                Text(
                    text = "Tudo planeado em euros (€)",
                    style = MaterialTheme.typography.bodyMedium,
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                )
            }
        }

        item {
            SingleChoiceSegmentedButtonRow(modifier = Modifier.fillMaxWidth()) {
                val tabs = listOf("Metas", "Mensal", "Despesas", "Contratos")
                tabs.forEachIndexed { index, label ->
                    SegmentedButton(
                        selected = tab == index,
                        onClick = { tab = index },
                        shape = SegmentedButtonDefaults.itemShape(index = index, count = tabs.size),
                    ) {
                        Text(label, maxLines = 1, style = MaterialTheme.typography.labelMedium)
                    }
                }
            }
        }

        when (tab) {
            0 -> {
                item {
                    SectionHeader(
                        title = "Metas de 2027",
                        subtitle = "Poupança, reserva, investimento e dívida",
                        actionLabel = if (targets == null) "Definir" else "Editar",
                        onAction = { showTargetsSheet = true },
                    )
                }
                if (targets == null) {
                    item {
                        EmptyStateCard(
                            icon = Icons.Rounded.Savings,
                            title = "Ainda sem metas definidas",
                            description = "Regista quanto querem poupar por mês, o objetivo anual, fundo de emergência, investimento e amortização de dívida.",
                            actionLabel = "Definir metas (€)",
                            onAction = { showTargetsSheet = true },
                        )
                    }
                } else {
                    item {
                        EditorialCard(
                            containerColor = MaterialTheme.colorScheme.secondaryContainer.copy(alpha = 0.55f),
                            border = null,
                            onClick = { showTargetsSheet = true },
                        ) {
                            Column(verticalArrangement = Arrangement.spacedBy(4.dp)) {
                                Text(
                                    text = "Poupança mensal definida",
                                    style = MaterialTheme.typography.labelMedium,
                                    color = MaterialTheme.colorScheme.onSecondaryContainer,
                                )
                                Text(
                                    text = PtFormat.eur(targets.monthlySaving),
                                    style = MaterialTheme.typography.displayMedium,
                                    color = MaterialTheme.colorScheme.onBackground,
                                )
                                Text(
                                    text = "Equivalente anual: ${PtFormat.eur(targets.monthlySaving * 12)}",
                                    style = MaterialTheme.typography.bodySmall,
                                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                                )
                            }
                        }
                    }
                    item { FinanceProgressCard("Total no fim do ano", targets.currentSaved, targets.yearEndTotal) }
                    item { FinanceProgressCard("Fundo de emergência", targets.currentEmergencyFund, targets.emergencyFund) }
                    item { FinanceProgressCard("Investimento", targets.currentInvestment, targets.investment) }
                    item { FinanceProgressCard("Amortização de dívida", targets.currentDebtPaid, targets.debtPayoff) }
                }
            }

            1 -> {
                item {
                    SectionHeader(
                        title = "Histórico mensal",
                        subtitle = "Toca num mês para registar valores reais",
                    )
                }
                item {
                    MonthlySavingsChartCard(
                        savings = monthlySavings,
                        monthlyTarget = targets?.monthlySaving ?: 0.0,
                    )
                }
                items((1..12).toList(), key = { "ms_$it" }) { m ->
                    val ym = "2027-%02d".format(m)
                    val entry = mapByYm[ym]
                    EditorialCard(
                        onClick = { editingMonthYm = ym },
                        containerColor = if (entry != null) MaterialTheme.colorScheme.surfaceContainerLowest
                        else MaterialTheme.colorScheme.surfaceContainerLow,
                    ) {
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.CenterVertically,
                        ) {
                            Column(modifier = Modifier.weight(1f)) {
                                Text(
                                    text = PtFormat.monthName(m),
                                    style = MaterialTheme.typography.titleSmall,
                                )
                                Text(
                                    text = if (entry != null) {
                                        "Poupança ${PtFormat.eur(entry.saved)} · Inv. ${PtFormat.eur(entry.invested)}" +
                                            if (entry.debtPaid > 0) " · Dívida ${PtFormat.eur(entry.debtPaid)}" else ""
                                    } else {
                                        "Sem registo — toca para preencher"
                                    },
                                    style = MaterialTheme.typography.bodySmall,
                                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                                )
                            }
                            Text(
                                text = if (entry != null) PtFormat.eur(entry.totalMonthly) else "—",
                                style = MaterialTheme.typography.titleMedium,
                                color = if (entry != null) MaterialTheme.colorScheme.primary
                                else MaterialTheme.colorScheme.onSurfaceVariant,
                            )
                        }
                    }
                }
            }

            2 -> {
                item {
                    SectionHeader(
                        title = "Grandes despesas",
                        subtitle = "Total previsto: ${PtFormat.eur(totalBigExpenses)} · Pago: ${PtFormat.eur(paidBigExpenses)}",
                        actionLabel = "+ Despesa",
                        onAction = {
                            editingExpense = null
                            showExpenseSheet = true
                        },
                    )
                }
                if (bigExpenses.isEmpty()) {
                    item {
                        EmptyStateCard(
                            icon = Icons.Rounded.AccountBalanceWallet,
                            title = "Sem grandes despesas registadas",
                            description = "Aponta por mês despesas como férias, revisão do carro, seguros anuais ou creche.",
                            actionLabel = "Adicionar despesa",
                            onAction = {
                                editingExpense = null
                                showExpenseSheet = true
                            },
                        )
                    }
                } else {
                    val grouped = bigExpenses.sortedBy { it.month }.groupBy { it.month.toInt() }
                    grouped.forEach { (month, list) ->
                        item(key = "exp_month_$month") {
                            Row(
                                modifier = Modifier.fillMaxWidth().padding(top = 6.dp),
                                horizontalArrangement = Arrangement.SpaceBetween,
                            ) {
                                Text(
                                    text = PtFormat.monthName(month),
                                    style = MaterialTheme.typography.titleMedium,
                                    color = MaterialTheme.colorScheme.primary,
                                )
                                Text(
                                    text = PtFormat.eur(list.sumOf { it.amount }),
                                    style = MaterialTheme.typography.labelLarge,
                                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                                )
                            }
                        }
                        items(list, key = { it.id }) { exp ->
                            EditorialCard(onClick = {
                                editingExpense = exp
                                showExpenseSheet = true
                            }) {
                                Row(verticalAlignment = Alignment.CenterVertically) {
                                    IconButton(onClick = { onToggleBigExpensePaid(exp) }) {
                                        Icon(
                                            imageVector = if (exp.paid) Icons.Rounded.CheckCircle
                                            else Icons.Rounded.RadioButtonUnchecked,
                                            contentDescription = if (exp.paid) "Despesa paga" else "Marcar como paga",
                                            tint = if (exp.paid) MaterialTheme.colorScheme.secondary
                                            else MaterialTheme.colorScheme.primary,
                                        )
                                    }
                                    Column(modifier = Modifier.weight(1f)) {
                                        Text(exp.title, style = MaterialTheme.typography.titleSmall)
                                        if (exp.category.isNotBlank()) {
                                            Text(
                                                exp.category,
                                                style = MaterialTheme.typography.bodySmall,
                                                color = MaterialTheme.colorScheme.onSurfaceVariant,
                                            )
                                        }
                                    }
                                    Text(
                                        text = PtFormat.eur(exp.amount),
                                        style = MaterialTheme.typography.titleMedium,
                                        color = MaterialTheme.colorScheme.onBackground,
                                    )
                                }
                            }
                        }
                    }
                }
            }

            3 -> {
                item {
                    SectionHeader(
                        title = "Seguros e contratos",
                        subtitle = "Peso mensal estimado: ${PtFormat.eur(monthlyEquivalentContracts)}",
                        actionLabel = "+ Registo",
                        onAction = {
                            editingContract = null
                            showContractSheet = true
                        },
                    )
                }
                if (contracts.isEmpty()) {
                    item {
                        EmptyStateCard(
                            icon = Icons.Rounded.Description,
                            title = "Sem seguros ou subscrições",
                            description = "Regista seguros, contratos da casa e subscrições com a data de renovação para nunca seres apanhado de surpresa.",
                            actionLabel = "Adicionar contrato",
                            onAction = {
                                editingContract = null
                                showContractSheet = true
                            },
                        )
                    }
                } else {
                    items(
                        contracts.sortedBy { it.renewalDate.ifBlank { "9999-12-31" } },
                        key = { it.id },
                    ) { contract ->
                        EditorialCard(onClick = {
                            editingContract = contract
                            showContractSheet = true
                        }) {
                            Column(verticalArrangement = Arrangement.spacedBy(6.dp)) {
                                Row(
                                    modifier = Modifier.fillMaxWidth(),
                                    horizontalArrangement = Arrangement.SpaceBetween,
                                    verticalAlignment = Alignment.CenterVertically,
                                ) {
                                    PillBadge(text = contract.contractKind.label)
                                    Text(
                                        text = "${PtFormat.eur(contract.cost)} / ${contract.cycle.label.lowercase()}",
                                        style = MaterialTheme.typography.titleSmall,
                                        color = MaterialTheme.colorScheme.primary,
                                    )
                                }
                                Text(contract.title, style = MaterialTheme.typography.titleMedium)
                                if (contract.renewalDate.isNotBlank()) {
                                    Text(
                                        text = "Renovação: ${PtFormat.formatIsoToPt(contract.renewalDate)}",
                                        style = MaterialTheme.typography.bodySmall,
                                        color = MaterialTheme.colorScheme.onSurfaceVariant,
                                    )
                                }
                                if (contract.notes.isNotBlank()) {
                                    Text(
                                        text = contract.notes,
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
    }

    if (showTargetsSheet) {
        FinanceTargetsSheet(
            initial = targets,
            onDismiss = { showTargetsSheet = false },
            onSave = { m, yEnd, em, inv, debt, curS, curEm, curInv, curDebt ->
                onSaveTargets(targets != null, m, yEnd, em, inv, debt, curS, curEm, curInv, curDebt)
                showTargetsSheet = false
            },
        )
    }

    if (showExpenseSheet) {
        BigExpenseSheet(
            initial = editingExpense,
            onDismiss = { showExpenseSheet = false },
            onDelete = editingExpense?.let { e ->
                {
                    onDeleteBigExpense(e.id)
                    showExpenseSheet = false
                }
            },
            onSave = { title, month, amount, cat, paid ->
                onSaveBigExpense(editingExpense?.id, title, month, amount, cat, paid)
                showExpenseSheet = false
            },
        )
    }

    if (showContractSheet) {
        ContractSheet(
            initial = editingContract,
            onDismiss = { showContractSheet = false },
            onDelete = editingContract?.let { c ->
                {
                    onDeleteContract(c.id)
                    showContractSheet = false
                }
            },
            onSave = { title, kind, cost, cycle, renewal, notes ->
                onSaveContract(editingContract?.id, title, kind, cost, cycle, renewal, notes)
                showContractSheet = false
            },
        )
    }

    val targetYm = editingMonthYm
    if (targetYm != null) {
        val existingEntry = monthlySavings.firstOrNull { it.yearMonth == targetYm || it.id == targetYm }
        MonthlySavingSheet(
            yearMonth = targetYm,
            initial = existingEntry,
            onDismiss = { editingMonthYm = null },
            onSave = { saved, invested, debtPaid, notes ->
                onSaveMonthlySaving(targetYm, saved, invested, debtPaid, notes, existingEntry != null)
                editingMonthYm = null
            },
        )
    }
}

@Composable
private fun FinanceProgressCard(label: String, current: Double, target: Double) {
    val ratio = if (target > 0) (current / target).toFloat().coerceIn(0f, 1f) else 0f
    EditorialCard {
        Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Text(label, style = MaterialTheme.typography.titleSmall)
                Text(
                    text = "${(ratio * 100).toInt()}%",
                    style = MaterialTheme.typography.labelLarge,
                    color = MaterialTheme.colorScheme.primary,
                )
            }
            LinearProgressIndicator(
                progress = { ratio },
                modifier = Modifier
                    .fillMaxWidth()
                    .height(8.dp)
                    .clip(RoundedCornerShape(8.dp)),
                color = MaterialTheme.colorScheme.primary,
                trackColor = MaterialTheme.colorScheme.surfaceContainerHigh,
            )
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
            ) {
                Text(
                    text = "Atual: ${PtFormat.eur(current)}",
                    style = MaterialTheme.typography.bodySmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                )
                Text(
                    text = "Meta: ${PtFormat.eur(target)}",
                    style = MaterialTheme.typography.bodySmall,
                    color = MaterialTheme.colorScheme.onBackground,
                )
            }
        }
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
private fun FinanceTargetsSheet(
    initial: FinanceTargets?,
    onDismiss: () -> Unit,
    onSave: (Double, Double, Double, Double, Double, Double, Double, Double, Double) -> Unit,
) {
    fun fmt(v: Double?) = if (v != null && v > 0) v.toString() else ""
    var monthlySaving by remember(initial) { mutableStateOf(fmt(initial?.monthlySaving)) }
    var yearEnd by remember(initial) { mutableStateOf(fmt(initial?.yearEndTotal)) }
    var curSaved by remember(initial) { mutableStateOf(fmt(initial?.currentSaved)) }
    var emTarget by remember(initial) { mutableStateOf(fmt(initial?.emergencyFund)) }
    var emCur by remember(initial) { mutableStateOf(fmt(initial?.currentEmergencyFund)) }
    var invTarget by remember(initial) { mutableStateOf(fmt(initial?.investment)) }
    var invCur by remember(initial) { mutableStateOf(fmt(initial?.currentInvestment)) }
    var debtTarget by remember(initial) { mutableStateOf(fmt(initial?.debtPayoff)) }
    var debtCur by remember(initial) { mutableStateOf(fmt(initial?.currentDebtPaid)) }

    ModalBottomSheet(onDismissRequest = onDismiss) {
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .verticalScroll(rememberScrollState())
                .padding(horizontal = 24.dp)
                .padding(bottom = 32.dp),
            verticalArrangement = Arrangement.spacedBy(10.dp),
        ) {
            Text("Metas financeiras 2027 (€)", style = MaterialTheme.typography.headlineSmall)
            EuroField("Poupança mensal (€)", monthlySaving, onChange = { monthlySaving = it })
            PairEuroRow("Total fim do ano", yearEnd, { yearEnd = it }, "Já poupado", curSaved, { curSaved = it })
            PairEuroRow("Fundo emergência", emTarget, { emTarget = it }, "Atual", emCur, { emCur = it })
            PairEuroRow("Meta investimento", invTarget, { invTarget = it }, "Investido", invCur, { invCur = it })
            PairEuroRow("Amortização dívida", debtTarget, { debtTarget = it }, "Já amortizado", debtCur, { debtCur = it })
            Spacer(modifier = Modifier.height(6.dp))
            Button(
                onClick = {
                    onSave(
                        parseEuroInput(monthlySaving),
                        parseEuroInput(yearEnd),
                        parseEuroInput(emTarget),
                        parseEuroInput(invTarget),
                        parseEuroInput(debtTarget),
                        parseEuroInput(curSaved),
                        parseEuroInput(emCur),
                        parseEuroInput(invCur),
                        parseEuroInput(debtCur),
                    )
                },
                shape = RoundedCornerShape(28.dp),
                modifier = Modifier.fillMaxWidth().height(54.dp).testTag("finance_targets_save"),
            ) { Text("Guardar metas") }
        }
    }
}

@Composable
private fun EuroField(label: String, value: String, onChange: (String) -> Unit, modifier: Modifier = Modifier) {
    OutlinedTextField(
        value = value,
        onValueChange = onChange,
        label = { Text(label) },
        singleLine = true,
        keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Decimal),
        shape = RoundedCornerShape(16.dp),
        modifier = modifier.fillMaxWidth(),
    )
}

@Composable
private fun PairEuroRow(
    l1: String, v1: String, c1: (String) -> Unit,
    l2: String, v2: String, c2: (String) -> Unit,
) {
    Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(10.dp)) {
        EuroField(l1, v1, c1, Modifier.weight(1f))
        EuroField(l2, v2, c2, Modifier.weight(1f))
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun BigExpenseSheet(
    initial: BigExpense?,
    onDismiss: () -> Unit,
    onDelete: (() -> Unit)? = null,
    onSave: (title: String, month: Int, amount: Double, category: String, paid: Boolean) -> Unit,
) {
    var title by remember(initial) { mutableStateOf(initial?.title.orEmpty()) }
    var month by remember(initial) { mutableIntStateOf(initial?.month?.toInt() ?: 1) }
    var amountText by remember(initial) { mutableStateOf(if (initial != null && initial.amount > 0) initial.amount.toString() else "") }
    var category by remember(initial) { mutableStateOf(initial?.category.orEmpty()) }
    var paid by remember(initial) { mutableStateOf(initial?.paid ?: false) }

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
                Text(if (initial == null) "Nova grande despesa" else "Editar despesa", style = MaterialTheme.typography.headlineSmall)
                if (onDelete != null) {
                    IconButton(onClick = onDelete) {
                        Icon(Icons.Outlined.Delete, contentDescription = "Apagar despesa", tint = MaterialTheme.colorScheme.error)
                    }
                }
            }
            OutlinedTextField(
                value = title, onValueChange = { title = it },
                label = { Text("Descrição") }, singleLine = true, shape = RoundedCornerShape(16.dp),
                modifier = Modifier.fillMaxWidth().testTag("expense_title_input"),
            )
            EuroField("Valor (€)", amountText, { amountText = it })
            Text("Mês", style = MaterialTheme.typography.labelMedium)
            Row(
                modifier = Modifier.fillMaxWidth().horizontalScroll(rememberScrollState()),
                horizontalArrangement = Arrangement.spacedBy(8.dp),
            ) {
                (1..12).forEach { m ->
                    FilterChip(selected = month == m, onClick = { month = m }, label = { Text(PtFormat.shortMonthName(m)) })
                }
            }
            OutlinedTextField(
                value = category, onValueChange = { category = it },
                label = { Text("Categoria (opcional)") }, singleLine = true, shape = RoundedCornerShape(16.dp),
                modifier = Modifier.fillMaxWidth(),
            )
            FilterChip(selected = paid, onClick = { paid = !paid }, label = { Text(if (paid) "Já pago" else "Ainda por pagar") })
            Button(
                onClick = { onSave(title, month, parseEuroInput(amountText), category, paid) },
                enabled = title.isNotBlank(),
                shape = RoundedCornerShape(28.dp),
                modifier = Modifier.fillMaxWidth().height(54.dp),
            ) { Text("Guardar despesa") }
        }
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
private fun ContractSheet(
    initial: ContractItem?,
    onDismiss: () -> Unit,
    onDelete: (() -> Unit)?,
    onSave: (String, ContractKind, Double, BillingCycle, String, String) -> Unit,
) {
    var title by remember(initial) { mutableStateOf(initial?.title.orEmpty()) }
    var kind by remember(initial) { mutableStateOf(initial?.contractKind ?: ContractKind.SEGURO) }
    var costText by remember(initial) { mutableStateOf(if (initial != null && initial.cost > 0) initial.cost.toString() else "") }
    var cycle by remember(initial) { mutableStateOf(initial?.cycle ?: BillingCycle.ANUAL) }
    var renewal by remember(initial) { mutableStateOf(initial?.renewalDate.orEmpty()) }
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
                Text(if (initial == null) "Novo seguro ou contrato" else "Editar registo", style = MaterialTheme.typography.headlineSmall)
                if (onDelete != null) {
                    IconButton(onClick = onDelete) {
                        Icon(Icons.Outlined.Delete, contentDescription = "Apagar", tint = MaterialTheme.colorScheme.error)
                    }
                }
            }
            OutlinedTextField(
                value = title, onValueChange = { title = it },
                label = { Text("Nome") }, singleLine = true, shape = RoundedCornerShape(16.dp),
                modifier = Modifier.fillMaxWidth(),
            )
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                ContractKind.entries.forEach { k ->
                    FilterChip(selected = kind == k, onClick = { kind = k }, label = { Text(k.label) })
                }
            }
            EuroField("Valor (€)", costText, { costText = it })
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                BillingCycle.entries.forEach { c ->
                    FilterChip(selected = cycle == c, onClick = { cycle = c }, label = { Text(c.label) })
                }
            }
            IsoDateField("Data de renovação", renewal, { renewal = it })
            OutlinedTextField(
                value = notes, onValueChange = { notes = it },
                label = { Text("Notas (opcional)") }, shape = RoundedCornerShape(16.dp),
                modifier = Modifier.fillMaxWidth(),
            )
            Button(
                onClick = { onSave(title, kind, parseEuroInput(costText), cycle, renewal, notes) },
                enabled = title.isNotBlank(),
                shape = RoundedCornerShape(28.dp),
                modifier = Modifier.fillMaxWidth().height(54.dp),
            ) { Text("Guardar registo") }
        }
    }
}
