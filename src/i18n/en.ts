import type { Dictionary } from "./pt";

const en: Dictionary = {
  common: {
    loading: "Loading...",
    comingSoon: "Coming soon.",
    logout: "Log out",
  },
  tabs: {
    today: "Today",
    diary: "Diary",
    exercises: "Exercises",
  },
  dashboard: {
    greeting: "Hi, {{name}}",
    subtitle: "These are your nutritional information",
    nutrition: {
      noGoal: "No goal set for this day.",
    },
    remainingCalories: {
      title: "Calories Remaining",
      goalLabel: "Calorie goal",
      consumedLabel: "Calories consumed",
      aboveGoal: "{{value}} kcal above goal",
    },
    macrosCard: {
      title: "Macros Consumed",
    },
    macros: {
      protein: "Protein",
      carbs: "Carbs",
      fat: "Fat",
    },
  },
  login: {
    title: "Log in",
    description: "Access your Scramblee account.",
    emailLabel: "Email",
    passwordLabel: "Password",
    submit: "Log in",
    submitting: "Logging in...",
    noAccount: "Don't have an account yet?",
    createAccount: "Create account",
    genericError: "Couldn't log in. Please try again.",
    sessionExpired: "Your session expired. Please log in again.",
    schema: {
      invalidEmail: "Invalid email",
      requirePassword: "Enter your password",
    },
  },
  register: {
    title: "Create account",
    comingSoon: "Signing up from the app isn't available yet.",
  },
  diary: {
    title: "Diary",
    comingSoon: "The food diary isn't available here yet.",
  },
  exercises: {
    title: "Exercises",
    comingSoon: "Workouts aren't available here yet.",
  },
};

export default en;
