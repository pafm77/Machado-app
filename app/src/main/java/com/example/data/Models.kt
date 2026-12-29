package com.example.data

import androidx.annotation.Keep
import com.google.firebase.Timestamp
import com.google.firebase.firestore.DocumentId
import com.google.firebase.firestore.IgnoreExtraProperties
import com.google.firebase.firestore.ServerTimestamp
import java.text.NumberFormat
import java.util.Locale

enum class OwnerRole(val label: String) {
    EU("Eu"),
    ELA("Ela"),
    AMBOS("Ambos");

    companion object {
        fun fromRaw(raw: String?): OwnerRole =
            entries.firstOrNull { it.name == raw } ?: AMBOS
    }
}

enum class GoalStatus(val label: String) {
    ACTIVE("Ativo"),
    COMPLETED("Concluído"),
    PAUSED("Em pausa");

    companion object {
        fun fromRaw(raw: String?): GoalStatus =
            entries.firstOrNull { it.name == raw } ?: ACTIVE
    }
}

enum class GoalArea(
    val label: String,
    val shortLabel: String,
    val suggestions: List<Pair<String, String>>,
) {
    SAUDE(
        "Saúde física e mental",
        "Saúde",
        listOf(
            "Marcar exames pendentes" to "Confirmar contacto do centro de saúde ou clínica",
            "Caminhada semanal em família" to "Escolher um percurso de 30 minutos com o carrinho",
        ),
    ),
    AUTOCUIDADO(
        "Autocuidado",
        "Autocuidado",
        listOf(
            "Reservar 30 min livres por semana" to "Combinar horário fixo de descanso entre os dois",
            "Rever rotina de sono" to "Definir hora de pousar o telemóvel",
        ),
    ),
    DESENVOLVIMENTO(
        "Desenvolvimento pessoal",
        "Crescimento",
        listOf(
            "Ler um livro por trimestre" to "Escolher o primeiro título na lista",
            "Fazer um curso ou workshop" to "Pesquisar opções online flexíveis",
        ),
    ),
    FAMILIA(
        "Família",
        "Família",
        listOf(
            "Criar álbum do primeiro ano da bebé" to "Selecionar as primeiras 10 fotografias",
            "Almoço mensal com família alargada" to "Propor a primeira data no grupo",
        ),
    ),
    VIDA_A_DOIS(
        "Vida a dois",
        "A dois",
        listOf(
            "Jantar a dois por mês" to "Combinar apoio para a bebé numa sexta-feira",
            "Conversa mensal sem ecrãs" to "Marcar um café ou chá ao domingo à noite",
        ),
    ),
    AMIZADES(
        "Amizades e vida social",
        "Amizades",
        listOf(
            "Convidar amigos para café em casa" to "Enviar mensagem a um casal amigo",
            "Manter contacto com amigos próximos" to "Ligar a alguém esta semana",
        ),
    ),
    LAZER(
        "Lazer e experiências",
        "Lazer",
        listOf(
            "Escapadinha de fim de semana" to "Listar 2 destinos cómodos com bebé",
            "Piquenique ou passeio mensal" to "Escolher um parque para o próximo sábado",
        ),
    ),
    PROFISSIONAL(
        "Vida profissional",
        "Profissional",
        listOf(
            "Atualizar currículo ou portfólio" to "Rever conquistas dos últimos 12 meses",
            "Planear regresso ou ritmo pós-licença" to "Conversar sobre horários e flexibilidade",
        ),
    ),
    PROJETOS(
        "Projetos pessoais",
        "Projetos",
        listOf(
            "Dedicar 1 hora semanal a um hobby" to "Preparar o espaço ou materiais",
            "Concluir um pequeno projeto criativo" to "Escrever o resultado final desejado",
        ),
    ),
    FINANCAS(
        "Finanças",
        "Finanças",
        listOf(
            "Rever subscrições e seguros anuais" to "Listar todos os débitos diretos ativos",
            "Automatizar poupança mensal" to "Definir transferência fixa no dia do salário",
        ),
    ),
    CASA(
        "Casa e organização",
        "Casa",
        listOf(
            "Destralhar uma divisão por mês" to "Começar por uma gaveta ou armário",
            "Organizar documentação da casa e bebé" to "Criar uma pasta única física e digital",
        ),
    );

    companion object {
        fun fromRaw(raw: String?): GoalArea =
            entries.firstOrNull { it.name == raw } ?: FAMILIA
    }
}

enum class ContractKind(val label: String) {
    SEGURO("Seguro"),
    CONTRATO("Contrato"),
    SUBSCRICAO("Subscrição");

    companion object {
        fun fromRaw(raw: String?): ContractKind =
            entries.firstOrNull { it.name == raw } ?: CONTRATO
    }
}

enum class BillingCycle(val label: String) {
    MENSAL("Mensal"),
    ANUAL("Anual");

    companion object {
        fun fromRaw(raw: String?): BillingCycle =
            entries.firstOrNull { it.name == raw } ?: MENSAL
    }
}

enum class AppointmentKind(val label: String) {
    CONSULTA("Consulta"),
    VACINA("Vacina");

    companion object {
        fun fromRaw(raw: String?): AppointmentKind =
            entries.firstOrNull { it.name == raw } ?: CONSULTA
    }
}

@Keep
@IgnoreExtraProperties
data class UserProfile(
    @DocumentId val id: String = "",
    val userId: String = "",
    val displayName: String = "",
    val email: String = "",
    val photoUrl: String = "",
    val familyId: String = "",
    @ServerTimestamp val createdAt: Timestamp? = null,
    @ServerTimestamp val updatedAt: Timestamp? = null,
)

@Keep
@IgnoreExtraProperties
data class Family(
    @DocumentId val id: String = "",
    val name: String = "",
    val ownerUid: String = "",
    val ownerName: String = "",
    val partnerUid: String = "",
    val partnerName: String = "",
    val memberUids: List<String> = emptyList(),
    val babyName: String = "",
    val lastInviteCode: String = "",
    @ServerTimestamp val createdAt: Timestamp? = null,
    @ServerTimestamp val updatedAt: Timestamp? = null,
)

@Keep
@IgnoreExtraProperties
data class InviteCode(
    @DocumentId val id: String = "",
    val code: String = "",
    val familyId: String = "",
    val familyName: String = "",
    val createdByUid: String = "",
    val memberUids: List<String> = emptyList(),
    val used: Boolean = false,
    val usedByUid: String = "",
    @ServerTimestamp val createdAt: Timestamp? = null,
    @ServerTimestamp val updatedAt: Timestamp? = null,
)

data class SubtaskItem(
    val id: String = "",
    val title: String = "",
    val done: Boolean = false,
)

@Keep
@IgnoreExtraProperties
data class Goal(
    @DocumentId val id: String = "",
    val title: String = "",
    val area: String = GoalArea.FAMILIA.name,
    val targetDate: String = "",
    val estimatedCost: Double = 0.0,
    val firstStep: String = "",
    val owner: String = OwnerRole.AMBOS.name,
    val progress: Long = 0L,
    val status: String = GoalStatus.ACTIVE.name,
    val subtasks: List<Map<String, Any>> = emptyList(),
    val createdByUid: String = "",
    @ServerTimestamp val createdAt: Timestamp? = null,
    @ServerTimestamp val updatedAt: Timestamp? = null,
) {
    fun parsedSubtasks(): List<SubtaskItem> = subtasks.mapNotNull { raw ->
        val tid = raw["id"] as? String ?: return@mapNotNull null
        val tTitle = raw["title"] as? String ?: return@mapNotNull null
        val tDone = raw["done"] as? Boolean ?: false
        SubtaskItem(tid, tTitle, tDone)
    }

    val goalArea: GoalArea get() = GoalArea.fromRaw(area)
    val ownerRole: OwnerRole get() = OwnerRole.fromRaw(owner)
    val goalStatus: GoalStatus get() = GoalStatus.fromRaw(status)
    val progressInt: Int get() = progress.toInt().coerceIn(0, 100)
}

@Keep
@IgnoreExtraProperties
data class Reminder(
    @DocumentId val id: String = "",
    val title: String = "",
    val dueDate: String = "",
    val owner: String = OwnerRole.AMBOS.name,
    val done: Boolean = false,
    val createdByUid: String = "",
    @ServerTimestamp val createdAt: Timestamp? = null,
    @ServerTimestamp val updatedAt: Timestamp? = null,
) {
    val ownerRole: OwnerRole get() = OwnerRole.fromRaw(owner)
}

@Keep
@IgnoreExtraProperties
data class FinanceTargets(
    @DocumentId val id: String = "",
    val year: Long = 2027L,
    val monthlySaving: Double = 0.0,
    val yearEndTotal: Double = 0.0,
    val emergencyFund: Double = 0.0,
    val investment: Double = 0.0,
    val debtPayoff: Double = 0.0,
    val currentSaved: Double = 0.0,
    val currentEmergencyFund: Double = 0.0,
    val currentInvestment: Double = 0.0,
    val currentDebtPaid: Double = 0.0,
    val createdByUid: String = "",
    @ServerTimestamp val createdAt: Timestamp? = null,
    @ServerTimestamp val updatedAt: Timestamp? = null,
)

@Keep
@IgnoreExtraProperties
data class BigExpense(
    @DocumentId val id: String = "",
    val title: String = "",
    val month: Long = 1L,
    val amount: Double = 0.0,
    val category: String = "",
    val paid: Boolean = false,
    val createdByUid: String = "",
    @ServerTimestamp val createdAt: Timestamp? = null,
    @ServerTimestamp val updatedAt: Timestamp? = null,
)

@Keep
@IgnoreExtraProperties
data class ContractItem(
    @DocumentId val id: String = "",
    val title: String = "",
    val kind: String = ContractKind.CONTRATO.name,
    val cost: Double = 0.0,
    val billingCycle: String = BillingCycle.MENSAL.name,
    val renewalDate: String = "",
    val notes: String = "",
    val createdByUid: String = "",
    @ServerTimestamp val createdAt: Timestamp? = null,
    @ServerTimestamp val updatedAt: Timestamp? = null,
) {
    val contractKind: ContractKind get() = ContractKind.fromRaw(kind)
    val cycle: BillingCycle get() = BillingCycle.fromRaw(billingCycle)
}

@Keep
@IgnoreExtraProperties
data class BabyAppointment(
    @DocumentId val id: String = "",
    val title: String = "",
    val kind: String = AppointmentKind.CONSULTA.name,
    val date: String = "",
    val notes: String = "",
    val completed: Boolean = false,
    val createdByUid: String = "",
    @ServerTimestamp val createdAt: Timestamp? = null,
    @ServerTimestamp val updatedAt: Timestamp? = null,
) {
    val appointmentKind: AppointmentKind get() = AppointmentKind.fromRaw(kind)
}

@Keep
@IgnoreExtraProperties
data class BabyMemory(
    @DocumentId val id: String = "",
    val month: Long = 1L,
    val year: Long = 2027L,
    val text: String = "",
    val createdByUid: String = "",
    @ServerTimestamp val createdAt: Timestamp? = null,
    @ServerTimestamp val updatedAt: Timestamp? = null,
)

@Keep
@IgnoreExtraProperties
data class BabyExpense(
    @DocumentId val id: String = "",
    val title: String = "",
    val month: Long = 1L,
    val amount: Double = 0.0,
    val purchased: Boolean = false,
    val createdByUid: String = "",
    @ServerTimestamp val createdAt: Timestamp? = null,
    @ServerTimestamp val updatedAt: Timestamp? = null,
)

@Keep
@IgnoreExtraProperties
data class MealDay(
    @DocumentId val id: String = "",
    val dayIndex: Long = 0L,
    val lunch: String = "",
    val dinner: String = "",
    val createdByUid: String = "",
    @ServerTimestamp val createdAt: Timestamp? = null,
    @ServerTimestamp val updatedAt: Timestamp? = null,
)

@Keep
@IgnoreExtraProperties
data class ShoppingItem(
    @DocumentId val id: String = "",
    val name: String = "",
    val quantity: String = "",
    val checked: Boolean = false,
    val createdByUid: String = "",
    @ServerTimestamp val createdAt: Timestamp? = null,
    @ServerTimestamp val updatedAt: Timestamp? = null,
)

@Keep
@IgnoreExtraProperties
data class MonthlyReview(
    @DocumentId val id: String = "",
    val yearMonth: String = "",
    val wentWell: String = "",
    val toAdjust: String = "",
    val createdByUid: String = "",
    @ServerTimestamp val createdAt: Timestamp? = null,
    @ServerTimestamp val updatedAt: Timestamp? = null,
)

@Keep
@IgnoreExtraProperties
data class SuggestionTemplate(
    @DocumentId val id: String = "",
    val area: String = GoalArea.FAMILIA.name,
    val title: String = "",
    val firstStep: String = "",
    val hidden: Boolean = false,
    val createdByUid: String = "",
    @ServerTimestamp val createdAt: Timestamp? = null,
    @ServerTimestamp val updatedAt: Timestamp? = null,
) {
    val goalArea: GoalArea get() = GoalArea.fromRaw(area)
}

object PtFormat {
    private val euroFormat: NumberFormat by lazy {
        NumberFormat.getCurrencyInstance(Locale("pt", "PT"))
    }

    val months: List<String> = listOf(
        "Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho",
        "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro",
    )

    val shortMonths: List<String> = listOf(
        "Jan", "Fev", "Mar", "Abr", "Mai", "Jun",
        "Jul", "Ago", "Set", "Out", "Nov", "Dez",
    )

    val weekDays: List<Pair<String, String>> = listOf(
        "SEG" to "Segunda-feira",
        "TER" to "Terça-feira",
        "QUA" to "Quarta-feira",
        "QUI" to "Quinta-feira",
        "SEX" to "Sexta-feira",
        "SAB" to "Sábado",
        "DOM" to "Domingo",
    )

    fun eur(amount: Double): String = euroFormat.format(amount)

    fun monthName(month: Int): String =
        months.getOrElse((month - 1).coerceIn(0, 11)) { "Janeiro" }

    fun shortMonthName(month: Int): String =
        shortMonths.getOrElse((month - 1).coerceIn(0, 11)) { "Jan" }

    fun formatIsoToPt(isoDate: String): String {
        val parts = isoDate.split("-")
        if (parts.size != 3) return isoDate
        val day = parts[2].toIntOrNull() ?: return isoDate
        val month = parts[1].toIntOrNull() ?: return isoDate
        val year = parts[0]
        return "$day ${shortMonthName(month)} $year"
    }

    fun formatYearMonthToPt(yearMonth: String): String {
        val parts = yearMonth.split("-")
        if (parts.size != 2) return yearMonth
        val m = parts[1].toIntOrNull() ?: return yearMonth
        return "${monthName(m)} ${parts[0]}"
    }
}
