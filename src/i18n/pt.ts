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
  },
  tabs: {
    today: "Hoje",
    diary: "Diário",
    exercises: "Exercícios",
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
  diary: {
    title: "Diário",
    comingSoon: "O diário alimentar ainda não está disponível aqui.",
  },
  exercises: {
    title: "Exercícios",
    comingSoon: "Os treinos ainda não estão disponíveis aqui.",
  },
};

export type Dictionary = typeof pt;
export { pt };
