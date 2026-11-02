const pt = {
  common: {
    loading: "Carregando...",
    comingSoon: "Em breve.",
    logout: "Sair",
    cancel: "Cancelar",
    save: "Salvar",
    saving: "Salvando...",
    add: "Adicionar",
    edit: "Editar",
    today: "Hoje",
    yesterday: "Ontem",
  },
  tabs: {
    today: "Hoje",
    diary: "Diário",
    exercises: "Exercícios",
    settings: "Configurações",
  },
  day: {
    previousAria: "Dia anterior",
    nextAria: "Próximo dia",
  },
  dashboard: {
    greeting: "Olá, {{name}}",
    subtitle: "Essas são as suas informações nutricionais",
    nutrition: {
      noGoal: "Nenhuma meta definida para este dia.",
    },
    remainingCalories: {
      title: "Calorias Restantes",
      goalLabel: "Meta de Calorias",
      consumedLabel: "Calorias Consumidas",
      aboveGoal: "{{value}} kcal acima da meta",
    },
    macrosCard: {
      title: "Macros Consumidos",
    },
    macros: {
      protein: "Proteína",
      carbs: "Carboidrato",
      fat: "Gordura",
    },
    metrics: {
      waterLabel: "Água",
      stepsLabel: "Passos",
    },
    weeklyWorkouts: {
      title: "Treinos esta semana",
      ofPlanned: "de {{count}} planejados",
      empty: "Nenhum treino por aqui ainda. Que tal montar o primeiro?",
      create: "Criar treino",
      dismiss: "Não treino",
    },
    goal: {
      types: {
        LOSE: "Perder peso",
        MAINTAIN: "Manter peso",
        RECOMP: "Recomposição corporal",
        GAIN: "Ganhar massa",
      },
    },
    goalTrend: {
      title: "Seu objetivo",
      makeCheckInAction: "Fazer check-in",
      checkInTomorrow: "check-in amanhã",
      checkInInDays: "check-in em {{count}} dias",
      trendLabel: "Seu ritmo atual",
      plannedLabel: "planejado",
      weeklyUnit: "kg/sem",
      averageTitle: "Média dos últimos 7 dias",
      deficitPerDay: "kcal de déficit por dia",
      surplusPerDay: "kcal de superávit por dia",
      neutralPerDay: "equilíbrio",
      plannedDeficitLegend: "déficit planejado ({{value}})",
      inProgressLegend: "em andamento",
      outOfAverage: "fora da média",
      expenditureLabel: "Gasto Energético Total",
      expenditureAbbr: "(GET)",
      basalLabel: "Taxa Metabólica Basal",
      basalAbbr: "(TMB)",
      updatedAt: "atualizado no check-in de {{weekday}}",
      expenditureInfo:
        "Quanto você gasta por dia em média, somando o basal e a sua atividade.",
      basalInfo:
        "Quanto o seu corpo gasta em repouso, só para se manter funcionando.",
      today: "Hoje",
    },
  },
  addWaterDialog: {
    title: "Adicionar água",
    description: "Quanto de água você acabou de beber?",
    unit: "mL",
    genericError: "Não foi possível adicionar a água.",
    cancel: "Cancelar",
    adding: "Adicionando...",
    add: "Adicionar",
  },
  foodDiary: {
    consumed: "Consumido",
    overGoal: "{{amount}} kcal acima da meta",
    logNow: "Registrar agora",
    now: "AGORA",
  },
  setStepsDialog: {
    title: "Registrar passos",
    descriptionOtherDay:
      "Quantos passos você deu nesse dia? Conte apenas passos que não foram registrados como outra atividade.",
    description:
      "Quantos passos você deu hoje no dia? Conte apenas passos que não foram registrados como outra atividade.",
    unit: "passos",
    genericError: "Não foi possível registrar os passos.",
  },
  login: {
    title: "Entrar",
    description: "Acesse sua conta Scramblee.",
    emailLabel: "E-mail",
    passwordLabel: "Senha",
    submit: "Entrar",
    submitting: "Entrando...",
    noAccount: "Ainda não tem conta?",
    createAccount: "Criar conta",
    genericError: "Não foi possível entrar. Tente novamente.",
    sessionExpired: "Sua sessão expirou. Faça login novamente.",
    schema: {
      invalidEmail: "E-mail inválido",
      requirePassword: "Informe sua senha",
    },
  },
  register: {
    title: "Criar conta",
    comingSoon: "O cadastro pelo app ainda não está disponível.",
  },
  exercises: {
    title: "Exercícios",
    comingSoon: "Os treinos ainda não estão disponíveis aqui.",
  },
  settings: {
    title: "Configurações",
    comingSoon: "As configurações ainda não estão disponíveis aqui.",
  },
};

export type Dictionary = typeof pt;
export { pt };
