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

data class GoalPrompt(
    val prompt: String,
    val goalTitle: String,
    val firstStep: String,
)

enum class GoalArea(
    val number: String,
    val label: String,
    val shortLabel: String,
    val suggestions: List<GoalPrompt>,
) {
    SAUDE(
        "01",
        "Saúde física e mental",
        "Saúde",
        listOf(
            GoalPrompt(
                "Quantas vezes por semana quero fazer exercício?",
                "Definir rotina semanal de exercício",
                "Escolher quantos dias por semana e bloquear o horário",
            ),
            GoalPrompt(
                "Que hábitos alimentares quero melhorar?",
                "Melhorar hábitos alimentares",
                "Escolher 1 a 2 hábitos simples para mudar já esta semana",
            ),
            GoalPrompt(
                "Tenho algum mau hábito de sono que queira eliminar, como levar o telemóvel para a cama?",
                "Melhorar a higiene do sono",
                "Definir hora para pousar o telemóvel fora da cama",
            ),
            GoalPrompt(
                "Que consultas e exames tenho pendentes?",
                "Marcar consultas e exames pendentes",
                "Confirmar contacto do centro de saúde ou clínica",
            ),
            GoalPrompt(
                "Preciso de acompanhamento psicológico?",
                "Avaliar acompanhamento psicológico",
                "Pesquisar profissionais ou marcar primeira sessão",
            ),
            GoalPrompt(
                "Que limite quero definir para o tempo de ecrã em redes sociais, aplicações de IA e afins?",
                "Reduzir tempo de ecrã diário",
                "Definir um limite diário nas definições do telemóvel",
            ),
            GoalPrompt(
                "Que outros hábitos quero deixar para trás?",
                "Deixar um hábito que já não me serve",
                "Escolher um hábito para substituir por uma alternativa leve",
            ),
        ),
    ),
    AUTOCUIDADO(
        "02",
        "Autocuidado",
        "Autocuidado",
        listOf(
            GoalPrompt(
                "Que cremes quero usar de manhã e à noite?",
                "Criar rotina simples de pele",
                "Separar os produtos essenciais de manhã e de noite",
            ),
            GoalPrompt(
                "Quero desmaquilhar-me todas as noites?",
                "Desmaquilhar-me todas as noites",
                "Deixar o produto num local prático junto ao lavatório",
            ),
            GoalPrompt(
                "Com que frequência quero fazer máscaras de rosto e de cabelo?",
                "Rotina regular de máscaras",
                "Escolher um dia fixo por semana ou quinzena",
            ),
            GoalPrompt(
                "Estou a pensar fazer algum tratamento estético mais invasivo?",
                "Avaliar tratamento estético",
                "Pesquisar opções seguras, preços e agenda disponível",
            ),
            GoalPrompt(
                "Que peças do guarda-roupa quero renovar?",
                "Renovar peças-chave do guarda-roupa",
                "Fazer uma lista curta do que realmente faz falta",
            ),
        ),
    ),
    DESENVOLVIMENTO(
        "03",
        "Desenvolvimento pessoal",
        "Crescimento",
        listOf(
            GoalPrompt(
                "Que livros quero ler? Quantos?",
                "Ler mais livros em 2027",
                "Escolher o primeiro título e definir uma meta realista",
            ),
            GoalPrompt(
                "Que filmes e séries quero ver?",
                "Criar lista de filmes e séries",
                "Apontar 5 títulos que quero mesmo ver este ano",
            ),
            GoalPrompt(
                "Quero melhorar o meu inglês?",
                "Melhorar o nível de inglês",
                "Definir 15 minutos por dia ou escolher um recurso",
            ),
            GoalPrompt(
                "Vale a pena fazer um curso de IA?",
                "Fazer um curso de ferramentas digitais ou IA",
                "Comparar 2 cursos curtos e adequados ao meu ritmo",
            ),
            GoalPrompt(
                "Que outras competências quero adquirir?",
                "Desenvolver uma nova competência",
                "Escolher uma competência prioritária para o primeiro trimestre",
            ),
        ),
    ),
    FAMILIA(
        "04",
        "Família",
        "Família",
        listOf(
            GoalPrompt(
                "Que locais quero visitar em família?",
                "Visitar novos locais em família",
                "Listar 3 passeios cómodos para fazer com a bebé",
            ),
            GoalPrompt(
                "Que planos temos para os fins de semana?",
                "Planear fins de semana em família",
                "Escolher uma ideia simples para o próximo sábado",
            ),
            GoalPrompt(
                "Que rotinas familiares quero criar?",
                "Criar uma nova rotina familiar",
                "Combinar um pequeno ritual semanal entre os dois",
            ),
            GoalPrompt(
                "Grelhados ao domingo? Noites de jogos?",
                "Tradições de domingo ou noites de jogos",
                "Marcar a primeira data no calendário do mês",
            ),
            GoalPrompt(
                "Quando posso estar a sós com cada filho?",
                "Tempo exclusivo com a nossa filha",
                "Reservar um momento calmo e sem ecrãs esta semana",
            ),
        ),
    ),
    VIDA_A_DOIS(
        "05",
        "Vida a dois",
        "A dois",
        listOf(
            GoalPrompt(
                "Jantar fora uma vez por mês?",
                "Jantar a dois uma vez por mês",
                "Combinar apoio para a bebé numa sexta-feira",
            ),
            GoalPrompt(
                "Ir ao cinema de dois em dois meses?",
                "Ir ao cinema de dois em dois meses",
                "Escolher o próximo mês e ver sessões ao fim da tarde",
            ),
            GoalPrompt(
                "Quando podemos fazer uma escapadinha a dois?",
                "Planear uma escapadinha a dois",
                "Ver datas possíveis e combinar com quem possa apoiar",
            ),
            GoalPrompt(
                "Que atividades queremos experimentar juntos?",
                "Experimentar novas atividades juntos",
                "Escrever 3 ideias que ambos tenham curiosidade em provar",
            ),
            GoalPrompt(
                "Que projetos temos em comum para 2027?",
                "Definir projetos em comum para 2027",
                "Conversar 20 minutos num café ou chá sem ecrãs",
            ),
        ),
    ),
    AMIZADES(
        "06",
        "Amizades e vida social",
        "Amizades",
        listOf(
            GoalPrompt(
                "Quero ver os meus pais mais vezes?",
                "Visitar os meus pais com mais frequência",
                "Combinar a próxima visita ou almoço de família",
            ),
            GoalPrompt(
                "E o resto da família?",
                "Estar mais presente com a família alargada",
                "Enviar mensagem para combinar um encontro simples",
            ),
            GoalPrompt(
                "Combinar um jantar mensal com amigos?",
                "Jantar mensal com amigos",
                "Propor uma primeira data ao grupo de amigos",
            ),
            GoalPrompt(
                "Receber mais vezes os amigos em casa?",
                "Receber amigos em casa mais vezes",
                "Escolher um café ou lanche descomplicado para este mês",
            ),
            GoalPrompt(
                "Com quem gostava de retomar o contacto?",
                "Retomar contacto com um amigo",
                "Enviar uma mensagem genuína ou ligar esta semana",
            ),
        ),
    ),
    LAZER(
        "07",
        "Lazer e experiências",
        "Lazer",
        listOf(
            GoalPrompt(
                "Que viagens e escapadinhas quero fazer?",
                "Planear viagens e escapadinhas",
                "Listar 2 destinos possíveis e estimar orçamento",
            ),
            GoalPrompt(
                "Que restaurantes quero experimentar?",
                "Experimentar novos restaurantes",
                "Guardar uma lista com 3 restaurantes que quero visitar",
            ),
            GoalPrompt(
                "Que concertos ou espetáculos quero ver?",
                "Ir a concertos ou espetáculos",
                "Ver a agenda cultural da nossa zona para os próximos meses",
            ),
            GoalPrompt(
                "Que passatempo gostava de retomar?",
                "Retomar um passatempo",
                "Preparar os materiais e reservar 1 hora esta semana",
            ),
            GoalPrompt(
                "O que quero fazer pela primeira vez?",
                "Fazer algo pela primeira vez",
                "Anotar uma experiência nova que me entusiasme",
            ),
        ),
    ),
    PROFISSIONAL(
        "08",
        "Vida profissional",
        "Profissional",
        listOf(
            GoalPrompt(
                "Quero mudar de emprego?",
                "Avaliar mudança de emprego",
                "Atualizar currículo e definir o que procuro num novo papel",
            ),
            GoalPrompt(
                "Está na altura de negociar um aumento?",
                "Preparar negociação salarial",
                "Listar resultados e conquistas dos últimos 12 meses",
            ),
            GoalPrompt(
                "Que condições de trabalho quero renegociar?",
                "Renegociar condições de trabalho",
                "Priorizar 1 a 2 condições essenciais para o equilíbrio familiar",
            ),
            GoalPrompt(
                "Quero reduzir o horário ou pedir teletrabalho?",
                "Propor ajuste de horário ou teletrabalho",
                "Preparar proposta realista para conversar com a chefia",
            ),
            GoalPrompt(
                "Que formação profissional quero fazer?",
                "Concluir uma formação profissional",
                "Escolher um curso alinhado com o meu próximo passo",
            ),
        ),
    ),
    PROJETOS(
        "09",
        "Projetos pessoais",
        "Projetos",
        listOf(
            GoalPrompt(
                "Que projeto tenho vindo a adiar?",
                "Retomar projeto adiado",
                "Dividir o projeto em 3 passos pequenos e claros",
            ),
            GoalPrompt(
                "Quero criar um negócio próprio?",
                "Explorar ideia de negócio próprio",
                "Escrever o conceito numa página e validar o essencial",
            ),
            GoalPrompt(
                "Como posso gerar um rendimento extra?",
                "Criar fonte de rendimento extra",
                "Listar competências ou serviços que posso oferecer",
            ),
            GoalPrompt(
                "Quantas horas por semana posso dedicar a este projeto?",
                "Bloquear tempo semanal para projetos",
                "Escolher um horário fixo realista na semana",
            ),
            GoalPrompt(
                "Que resultados quero alcançar até dezembro?",
                "Definir resultados até dezembro",
                "Escrever como será o projeto concluído no fim do ano",
            ),
        ),
    ),
    FINANCAS(
        "10",
        "Finanças",
        "Finanças",
        listOf(
            GoalPrompt(
                "Poupar _____ € por mês.",
                "Automatizar poupança mensal",
                "Definir transferência fixa no dia do salário",
            ),
            GoalPrompt(
                "Terminar o ano com _____ € de poupança.",
                "Atingir meta de poupança anual",
                "Registar o valor-alvo no separador Finanças",
            ),
            GoalPrompt(
                "Reforçar o fundo de emergência até atingir _____ €.",
                "Reforçar fundo de emergência",
                "Calcular quantos meses de despesas queremos cobrir",
            ),
            GoalPrompt(
                "Investir _____ € por mês.",
                "Investir mensalmente",
                "Definir o valor mensal confortável e data de reforço",
            ),
            GoalPrompt(
                "Atingir um portefólio de _____ €.",
                "Atingir meta de portefólio",
                "Rever estratégia e acompanhar o progresso trimestral",
            ),
            GoalPrompt(
                "Amortizar _____ € de dívida.",
                "Amortizar dívida em 2027",
                "Identificar o crédito prioritário e o valor extra",
            ),
            GoalPrompt(
                "Rever os créditos e negociar as condições.",
                "Rever créditos e negociar condições",
                "Pedir propostas ou simular alternativas de spread/seguro",
            ),
            GoalPrompt(
                "Rever seguros, contratos e subscrições.",
                "Rever seguros, contratos e subscrições",
                "Listar todos os débitos diretos no separador Finanças",
            ),
            GoalPrompt(
                "Planear as grandes despesas do ano.",
                "Planear grandes despesas do ano",
                "Distribuir os maiores gastos pelos meses em Finanças",
            ),
        ),
    ),
    CASA(
        "11",
        "Casa e organização",
        "Casa",
        listOf(
            GoalPrompt(
                "Que divisões quero destralhar?",
                "Destralhar uma divisão por mês",
                "Começar por uma gaveta, armário ou canto específico",
            ),
            GoalPrompt(
                "Que móveis, armários ou gavetas preciso de reorganizar?",
                "Reorganizar armários e gavetas",
                "Retirar tudo, doar o que sobra e agrupar por uso",
            ),
            GoalPrompt(
                "Que melhorias quero fazer em casa? Pintar uma divisão? Melhorar a iluminação?",
                "Fazer melhorias em casa",
                "Escolher a divisão prioritária e estimar o custo",
            ),
            GoalPrompt(
                "Que móveis ou eletrodomésticos preciso de substituir?",
                "Substituir móvel ou eletrodoméstico",
                "Listar prioridades e comparar preços antes de comprar",
            ),
            GoalPrompt(
                "Que rotina de limpeza quero criar?",
                "Criar rotina leve de limpeza",
                "Distribuir tarefas simples pelos dias da semana",
            ),
            GoalPrompt(
                "Em que dia vou planear as refeições da semana?",
                "Planear refeições num dia fixo",
                "Escolher o dia da semana para preencher o plano em Mais",
            ),
            GoalPrompt(
                "Como posso organizar melhor as compras de supermercado?",
                "Otimizar compras de supermercado",
                "Usar a lista partilhada antes de ir às compras",
            ),
            GoalPrompt(
                "Que refeições posso preparar e congelar?",
                "Preparar e congelar refeições",
                "Escolher 2 receitas práticas para fazer em dose dupla",
            ),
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

enum class TaskFrequency(val label: String) {
    SEMANAL("Semanal"),
    QUINZENAL("Quinzenal"),
    MENSAL("Mensal"),
    PONTUAL("Pontual");

    companion object {
        fun fromRaw(raw: String?): TaskFrequency =
            entries.firstOrNull { it.name == raw } ?: SEMANAL
    }
}

@Keep
@IgnoreExtraProperties
data class HomeTask(
    @DocumentId val id: String = "",
    val title: String = "",
    val frequency: String = TaskFrequency.SEMANAL.name,
    val owner: String = OwnerRole.AMBOS.name,
    val room: String = "",
    val done: Boolean = false,
    val createdByUid: String = "",
    @ServerTimestamp val createdAt: Timestamp? = null,
    @ServerTimestamp val updatedAt: Timestamp? = null,
) {
    val taskFrequency: TaskFrequency get() = TaskFrequency.fromRaw(frequency)
    val ownerRole: OwnerRole get() = OwnerRole.fromRaw(owner)
}

enum class CoupleDateKind(val label: String) {
    FOLGA("Folga"),
    FERIAS("Férias"),
    APOIO_BEBE("Apoio bebé"),
    A_DOIS("A dois");

    companion object {
        fun fromRaw(raw: String?): CoupleDateKind =
            entries.firstOrNull { it.name == raw } ?: A_DOIS
    }
}

@Keep
@IgnoreExtraProperties
data class CoupleDate(
    @DocumentId val id: String = "",
    val title: String = "",
    val kind: String = CoupleDateKind.A_DOIS.name,
    val date: String = "",
    val who: String = "",
    val notes: String = "",
    val createdByUid: String = "",
    @ServerTimestamp val createdAt: Timestamp? = null,
    @ServerTimestamp val updatedAt: Timestamp? = null,
) {
    val dateKind: CoupleDateKind get() = CoupleDateKind.fromRaw(kind)
}

@Keep
@IgnoreExtraProperties
data class BabyProfile(
    @DocumentId val id: String = "",
    val clothingSize: String = "",
    val diaperSize: String = "",
    val introducedFoods: String = "",
    val allergiesNotes: String = "",
    val createdByUid: String = "",
    @ServerTimestamp val createdAt: Timestamp? = null,
    @ServerTimestamp val updatedAt: Timestamp? = null,
)

enum class BabyBagCategory(val label: String) {
    PASSEIO("Passeio"),
    CRECHE("Creche"),
    FARMACIA("Farmácia");

    companion object {
        fun fromRaw(raw: String?): BabyBagCategory =
            entries.firstOrNull { it.name == raw } ?: PASSEIO
    }
}

@Keep
@IgnoreExtraProperties
data class BabyChecklistItem(
    @DocumentId val id: String = "",
    val title: String = "",
    val category: String = BabyBagCategory.PASSEIO.name,
    val packed: Boolean = false,
    val createdByUid: String = "",
    @ServerTimestamp val createdAt: Timestamp? = null,
    @ServerTimestamp val updatedAt: Timestamp? = null,
) {
    val bagCategory: BabyBagCategory get() = BabyBagCategory.fromRaw(category)
}

@Keep
@IgnoreExtraProperties
data class MonthlySaving(
    @DocumentId val id: String = "",
    val yearMonth: String = "",
    val saved: Double = 0.0,
    val invested: Double = 0.0,
    val debtPaid: Double = 0.0,
    val notes: String = "",
    val createdByUid: String = "",
    @ServerTimestamp val createdAt: Timestamp? = null,
    @ServerTimestamp val updatedAt: Timestamp? = null,
) {
    val totalMonthly: Double get() = saved + invested + debtPaid
}

@Keep
@IgnoreExtraProperties
data class FamilyRecipe(
    @DocumentId val id: String = "",
    val title: String = "",
    val freezable: Boolean = false,
    val ingredients: List<String> = emptyList(),
    val notes: String = "",
    val createdByUid: String = "",
    @ServerTimestamp val createdAt: Timestamp? = null,
    @ServerTimestamp val updatedAt: Timestamp? = null,
)

enum class ImportantRecordKind(val label: String) {
    CONTACTO("Contacto"),
    DOCUMENTO("Documento");

    companion object {
        fun fromRaw(raw: String?): ImportantRecordKind =
            entries.firstOrNull { it.name == raw } ?: CONTACTO
    }
}

@Keep
@IgnoreExtraProperties
data class ImportantRecord(
    @DocumentId val id: String = "",
    val title: String = "",
    val kind: String = ImportantRecordKind.CONTACTO.name,
    val phone: String = "",
    val reference: String = "",
    val expiryDate: String = "",
    val notes: String = "",
    val createdByUid: String = "",
    @ServerTimestamp val createdAt: Timestamp? = null,
    @ServerTimestamp val updatedAt: Timestamp? = null,
) {
    val recordKind: ImportantRecordKind get() = ImportantRecordKind.fromRaw(kind)
}

enum class MaintenanceKind(val label: String) {
    CARRO("Carro"),
    CASA("Casa"),
    ELETRODOMESTICO("Eletrodoméstico");

    companion object {
        fun fromRaw(raw: String?): MaintenanceKind =
            entries.firstOrNull { it.name == raw } ?: CASA
    }
}

@Keep
@IgnoreExtraProperties
data class MaintenanceItem(
    @DocumentId val id: String = "",
    val title: String = "",
    val kind: String = MaintenanceKind.CASA.name,
    val dueDate: String = "",
    val estimatedCost: Double = 0.0,
    val completed: Boolean = false,
    val notes: String = "",
    val createdByUid: String = "",
    @ServerTimestamp val createdAt: Timestamp? = null,
    @ServerTimestamp val updatedAt: Timestamp? = null,
) {
    val maintenanceKind: MaintenanceKind get() = MaintenanceKind.fromRaw(kind)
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
