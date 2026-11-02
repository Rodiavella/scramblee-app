const pt = {
  common: {
    loading: "Carregando...",
    comingSoon: "Em breve.",
    logout: "Sair",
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
