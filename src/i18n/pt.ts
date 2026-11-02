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
  home: {
    placeholderNote:
      "O Dashboard de verdade ainda não foi implementado — esta tela só confirma que o login funcionou.",
    loggedInAs: "Logado como {{email}}",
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
