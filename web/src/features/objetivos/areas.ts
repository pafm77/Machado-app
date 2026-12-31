import type { AreaId } from '../../data/schema';

export interface Area { id: AreaId; number: string; label: string; guide: [question: string, goalTitle: string][] }

export const AREAS: Area[] = [
  { id: 'SAUDE', number: '01', label: 'Saúde física e mental', guide: [
    ['Quantas vezes por semana quero fazer exercício?', 'Definir rotina semanal de exercício'],
    ['Que hábitos alimentares quero melhorar?', 'Melhorar hábitos alimentares'],
    ['Tenho algum mau hábito de sono que queira eliminar, como levar o telemóvel para a cama?', 'Melhorar a higiene do sono'],
    ['Que consultas e exames tenho pendentes?', 'Marcar consultas e exames pendentes'],
    ['Preciso de acompanhamento psicológico?', 'Avaliar acompanhamento psicológico'],
    ['Que limite quero definir para o tempo de ecrã em redes sociais, aplicações de IA e afins?', 'Limitar o tempo de ecrã'],
    ['Que outros hábitos quero deixar para trás?', 'Deixar um hábito para trás'],
  ] },
  { id: 'AUTOCUIDADO', number: '02', label: 'Autocuidado', guide: [
    ['Que cremes quero usar de manhã e à noite?', 'Criar rotina de pele'],
    ['Quero desmaquilhar-me todas as noites?', 'Desmaquilhar todas as noites'],
    ['Com que frequência quero fazer máscaras de rosto e de cabelo?', 'Fazer máscaras de rosto e cabelo'],
    ['Estou a pensar fazer algum tratamento estético mais invasivo?', 'Ponderar tratamento estético'],
    ['Que peças do guarda-roupa quero renovar?', 'Renovar peças do guarda-roupa'],
  ] },
  { id: 'DESENVOLVIMENTO', number: '03', label: 'Desenvolvimento pessoal', guide: [
    ['Que livros quero ler? Quantos?', 'Ler mais livros em 2027'],
    ['Que filmes e séries quero ver?', 'Criar lista de filmes e séries'],
    ['Quero melhorar o meu inglês?', 'Melhorar o inglês'],
    ['Vale a pena fazer um curso de IA?', 'Fazer um curso de IA'],
    ['Que outras competências quero adquirir?', 'Desenvolver uma nova competência'],
  ] },
  { id: 'FAMILIA', number: '04', label: 'Família', guide: [
    ['Que locais quero visitar em família?', 'Visitar novos locais em família'],
    ['Que planos temos para os fins de semana?', 'Planear os fins de semana'],
    ['Que rotinas familiares quero criar?', 'Criar uma rotina familiar'],
    ['Grelhados ao domingo? Noites de jogos?', 'Criar uma tradição em família'],
    ['Quando posso estar a sós com cada filho?', 'Reservar tempo a sós'],
  ] },
  { id: 'VIDA_A_DOIS', number: '05', label: 'Vida a dois', guide: [
    ['Jantar fora uma vez por mês?', 'Jantar a dois uma vez por mês'],
    ['Ir ao cinema de dois em dois meses?', 'Ir ao cinema a dois'],
    ['Quando podemos fazer uma escapadinha a dois?', 'Planear uma escapadinha a dois'],
    ['Que atividades queremos experimentar juntos?', 'Experimentar uma atividade a dois'],
    ['Que projetos temos em comum para 2027?', 'Definir projetos em comum'],
  ] },
  { id: 'AMIZADES', number: '06', label: 'Amizades e vida social', guide: [
    ['Quero ver os meus pais mais vezes?', 'Visitar os pais com mais frequência'],
    ['E o resto da família?', 'Estar mais com a restante família'],
    ['Combinar um jantar mensal com amigos?', 'Jantar mensal com amigos'],
    ['Receber mais vezes os amigos em casa?', 'Receber amigos em casa'],
    ['Com quem gostava de retomar o contacto?', 'Retomar um contacto'],
  ] },
  { id: 'LAZER', number: '07', label: 'Lazer e experiências', guide: [
    ['Que viagens e escapadinhas quero fazer?', 'Planear viagens e escapadinhas'],
    ['Que restaurantes quero experimentar?', 'Experimentar restaurantes'],
    ['Que concertos ou espetáculos quero ver?', 'Ver um concerto ou espetáculo'],
    ['Que passatempo gostava de retomar?', 'Retomar um passatempo'],
    ['O que quero fazer pela primeira vez?', 'Fazer algo pela primeira vez'],
  ] },
  { id: 'PROFISSIONAL', number: '08', label: 'Vida profissional', guide: [
    ['Quero mudar de emprego?', 'Preparar mudança de emprego'],
    ['Está na altura de negociar um aumento?', 'Negociar um aumento'],
    ['Que condições de trabalho quero renegociar?', 'Renegociar condições de trabalho'],
    ['Quero reduzir o horário ou pedir teletrabalho?', 'Pedir teletrabalho ou horário reduzido'],
    ['Que formação profissional quero fazer?', 'Concluir uma formação profissional'],
  ] },
  { id: 'PROJETOS', number: '09', label: 'Projetos pessoais', guide: [
    ['Que projeto tenho vindo a adiar?', 'Retomar um projeto adiado'],
    ['Quero criar um negócio próprio?', 'Explorar um negócio próprio'],
    ['Como posso gerar um rendimento extra?', 'Criar um rendimento extra'],
    ['Quantas horas por semana posso dedicar a este projeto?', 'Reservar horas para o projeto'],
    ['Que resultados quero alcançar até dezembro?', 'Definir resultados até dezembro'],
  ] },
  { id: 'FINANCAS', number: '10', label: 'Finanças', guide: [
    ['Poupar quanto por mês?', 'Definir a poupança mensal'],
    ['Terminar o ano com quanto de poupança?', 'Atingir a poupança do ano'],
    ['Reforçar o fundo de emergência até atingir que valor?', 'Reforçar o fundo de emergência'],
    ['Quanto quero investir por mês?', 'Investir todos os meses'],
    ['Que valor de portefólio quero atingir?', 'Atingir o portefólio desejado'],
    ['Quanto quero amortizar de dívida?', 'Amortizar dívida'],
    ['Que créditos posso rever e renegociar?', 'Rever e renegociar créditos'],
    ['Que seguros, contratos e subscrições devo rever?', 'Rever seguros e subscrições'],
    ['Quais são as grandes despesas do ano?', 'Planear as grandes despesas'],
  ] },
  { id: 'CASA', number: '11', label: 'Casa e organização', guide: [
    ['Que divisões quero destralhar?', 'Destralhar a casa'],
    ['Que móveis, armários ou gavetas preciso de reorganizar?', 'Reorganizar arrumação'],
    ['Que melhorias quero fazer em casa? Pintar uma divisão? Melhorar a iluminação?', 'Fazer melhorias em casa'],
    ['Que móveis ou eletrodomésticos preciso de substituir?', 'Substituir móveis ou eletrodomésticos'],
    ['Que rotina de limpeza quero criar?', 'Criar rotina de limpeza'],
    ['Em que dia vou planear as refeições da semana?', 'Planear as refeições da semana'],
    ['Como posso organizar melhor as compras de supermercado?', 'Organizar as compras'],
    ['Que refeições posso preparar e congelar?', 'Preparar e congelar refeições'],
  ] },
];

export const areaOf = (id: string): Area | undefined => AREAS.find((a) => a.id === id);
