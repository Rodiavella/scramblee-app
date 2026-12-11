function formatDecimal(value: number): string {
  const rounded = Math.round(value * 10) / 10;
  return String(rounded).replace(".", ",");
}

export function formatSignedCm(value: number): string {
  const formatted = formatDecimal(Math.abs(value));
  if (value === 0) return `${formatted} cm`;
  return `${value > 0 ? "+" : "-"}${formatted} cm`;
}

export function formatSignedValue(value: number, unit: string): string {
  const formatted = formatDecimal(Math.abs(value));
  if (value === 0) return `${formatted} ${unit}`;
  return `${value > 0 ? "+" : "-"}${formatted} ${unit}`;
}

function joinList(items: string[], and: string): string {
  if (items.length <= 1) return items.join("");
  return `${items.slice(0, -1).join(", ")} ${and} ${items[items.length - 1]}`;
}

export function measurementFeedbackVars(
  params: Record<string, number | string | string[]>,
  translate: (key: string) => string,
): Record<string, string | number> {
  const vars: Record<string, string | number> = {};
  for (const [key, value] of Object.entries(params)) {
    if (key === "region" && typeof value === "string") {
      vars[key] = translate(`measurementFeedback.regions.${value}`);
    } else if (key === "regions" && Array.isArray(value)) {
      vars[key] = joinList(
        value.map((region) => translate(`measurementFeedback.regionsInline.${region}`)),
        translate("measurementFeedback.and"),
      );
    } else if (key === "direction" && typeof value === "string") {
      vars[key] = translate(`measurementFeedback.direction.${value}`);
    } else if (typeof value === "number") {
      vars[key] = formatDecimal(value);
    } else if (typeof value === "string") {
      vars[key] = value;
    }
  }
  return vars;
}

type FeedbackChipSource = {
  changes: { region: string; deltaCm: number }[];
  composition: {
    fatPercentDelta: number;
    fatMassDeltaKg: number;
    leanMassDeltaKg: number;
    significant: boolean;
  } | null;
};

export function measurementFeedbackChips(
  feedback: FeedbackChipSource,
  translate: (key: string) => string,
): { key: string; label: string }[] {
  const chips = feedback.changes.map((change) => ({
    key: change.region,
    label: `${translate(`measurementFeedback.regions.${change.region}`)} ${formatSignedCm(change.deltaCm)}`,
  }));
  const composition = feedback.composition;
  if (!composition) return chips;
  chips.push({
    key: "fatPercent",
    label: `${translate("measurementFeedback.composition.fatPercent")} ${formatSignedValue(composition.fatPercentDelta, translate("measurementFeedback.composition.points"))}`,
  });
  if (composition.significant) {
    chips.push(
      {
        key: "fatMass",
        label: `${translate("measurementFeedback.composition.fatMass")} ${formatSignedValue(composition.fatMassDeltaKg, "kg")}`,
      },
      {
        key: "leanMass",
        label: `${translate("measurementFeedback.composition.leanMass")} ${formatSignedValue(composition.leanMassDeltaKg, "kg")}`,
      },
    );
  }
  return chips;
}
