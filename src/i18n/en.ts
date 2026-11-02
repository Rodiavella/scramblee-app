import type { Dictionary } from "./pt";

const en: Dictionary = {
  common: {
    loading: "Loading...",
    comingSoon: "Coming soon.",
    logout: "Log out",
    cancel: "Cancel",
    save: "Save",
    saving: "Saving...",
    add: "Add",
    edit: "Edit",
    today: "Today",
    yesterday: "Yesterday",
  },
  tabs: {
    today: "Today",
    diary: "Diary",
    exercises: "Exercises",
    settings: "Settings",
  },
  day: {
    previousAria: "Previous day",
    nextAria: "Next day",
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
    metrics: {
      waterLabel: "Water",
      stepsLabel: "Steps",
    },
    weeklyWorkouts: {
      title: "Workouts this week",
      ofPlanned: "of {{count}} planned",
      empty: "No workouts here yet. How about building the first one?",
      create: "Create workout",
      dismiss: "I don't train",
    },
    goal: {
      types: {
        LOSE: "Lose weight",
        MAINTAIN: "Maintain weight",
        RECOMP: "Body recomposition",
        GAIN: "Gain muscle",
      },
    },
    goalTrend: {
      title: "Your goal",
      makeCheckInAction: "Check in",
      checkInTomorrow: "check-in tomorrow",
      checkInInDays: "check-in in {{count}} days",
      trendLabel: "Trend pace",
      plannedLabel: "planned",
      weeklyUnit: "kg/wk",
      averageTitle: "Last 7 days' average",
      deficitPerDay: "kcal deficit per day",
      surplusPerDay: "kcal surplus per day",
      neutralPerDay: "balanced",
      plannedDeficitLegend: "planned deficit ({{value}})",
      inProgressLegend: "in progress",
      outOfAverage: "outside the average",
      expenditureLabel: "Total Daily Energy Expenditure",
      expenditureAbbr: "(TDEE)",
      basalLabel: "Basal Metabolic Rate",
      basalAbbr: "(BMR)",
      updatedAt: "updated at the check-in on {{weekday}}",
      expenditureInfo:
        "How much you burn per day on average, adding your basal rate and activity.",
      basalInfo: "How much your body burns at rest, just to keep working.",
      today: "Today",
    },
  },
  addWaterDialog: {
    title: "Add water",
    description: "How much water did you just drink?",
    unit: "mL",
    genericError: "Couldn't add the water.",
    cancel: "Cancel",
    adding: "Adding...",
    add: "Add",
  },
  foodDiary: {
    consumed: "Consumed",
    overGoal: "{{amount}} kcal over target",
    logNow: "Log now",
    now: "NOW",
  },
  setStepsDialog: {
    title: "Log steps",
    descriptionOtherDay:
      "How many steps did you take that day? Only count steps that weren't logged as another activity.",
    description:
      "How many steps have you taken today? Only count steps that weren't logged as another activity.",
    unit: "steps",
    genericError: "Couldn't log the steps.",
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
  exercises: {
    title: "Exercises",
    comingSoon: "Workouts aren't available here yet.",
  },
  settings: {
    title: "Settings",
    comingSoon: "Settings aren't available here yet.",
  },
};

export default en;
