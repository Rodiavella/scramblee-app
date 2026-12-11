import { useState } from "react";
import { Pressable, View } from "react-native";
import type { LayoutChangeEvent } from "react-native";
import Svg, { Circle, Line, Path } from "react-native-svg";
import { AppText } from "@/components/ui/AppText";
import { Card } from "@/components/ui/Card";
import { useLocale } from "@/i18n";
import { daysBetweenDays } from "@/lib/date-utils";
import { formatFullDayDate, formatShortDayMonth } from "@/lib/locale";
import type { WeightEvolution, WeightPoint } from "@/lib/weight-evolution";
import { colors } from "@/theme/colors";
import { fontFamily } from "@/theme/typography";

const CHART_HEIGHT = 140;
const Y_LABEL_WIDTH = 36;
const VERTICAL_PADDING = 8;
const DOT_RADIUS = 3.5;
const Y_STEP_KG = 0.5;
const Y_STEP_BODY_FAT = 1;
const RIGHT_LABEL_WIDTH = 36;
const HIT_SIZE = 32;
const TOOLTIP_GAP = 8;

function formatKg(value: number): string {
  return value.toFixed(1).replace(".", ",");
}

function formatPercent(value: number): string {
  const text = Number.isInteger(value) ? String(value) : value.toFixed(1).replace(".", ",");
  return `${text}%`;
}

type WeightEvolutionCardProps = {
  evolution: WeightEvolution;
};

export function WeightEvolutionCard({ evolution }: WeightEvolutionCardProps) {
  const { t, locale } = useLocale();
  const [chartWidth, setChartWidth] = useState(0);
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [tooltipSize, setTooltipSize] = useState<{ width: number; height: number } | null>(null);

  const { start, end, actual, bodyFat, planned, projection, expectedAtNextCheckIn } = evolution;
  const hasBodyFat = bodyFat.length > 0;
  const rightWidth = hasBodyFat ? RIGHT_LABEL_WIDTH : 0;
  const currentWeight = actual[actual.length - 1].weight;

  const allWeights = [...actual, ...planned, ...projection].map((point) => point.weight);
  const minY = Math.floor((Math.min(...allWeights) - Y_STEP_KG) / Y_STEP_KG) * Y_STEP_KG;
  const maxY = Math.ceil((Math.max(...allWeights) + Y_STEP_KG) / Y_STEP_KG) * Y_STEP_KG;
  const totalDays = Math.max(daysBetweenDays(start, end), 1);
  const plotWidth = Math.max(chartWidth - Y_LABEL_WIDTH - rightWidth, 0);
  const bodyFatValues = bodyFat.map((point) => point.value);
  const minF = hasBodyFat
    ? Math.floor((Math.min(...bodyFatValues) - Y_STEP_BODY_FAT) / Y_STEP_BODY_FAT) * Y_STEP_BODY_FAT
    : 0;
  const maxF = hasBodyFat
    ? Math.ceil((Math.max(...bodyFatValues) + Y_STEP_BODY_FAT) / Y_STEP_BODY_FAT) * Y_STEP_BODY_FAT
    : 1;
  const plotHeight = CHART_HEIGHT - VERTICAL_PADDING * 2;

  function yBodyFat(value: number): number {
    return VERTICAL_PADDING + ((maxF - value) / (maxF - minF)) * plotHeight;
  }

  function bodyFatPath(): string {
    return bodyFat
      .map((point, index) => `${index === 0 ? "M" : "L"}${x(point)},${yBodyFat(point.value)}`)
      .join(" ");
  }

  function x(point: { day: Date }): number {
    return Y_LABEL_WIDTH + (daysBetweenDays(start, point.day) / totalDays) * plotWidth;
  }

  function y(weight: number): number {
    return VERTICAL_PADDING + ((maxY - weight) / (maxY - minY)) * plotHeight;
  }

  function path(points: WeightPoint[]): string {
    return points
      .map((point, index) => `${index === 0 ? "M" : "L"}${x(point)},${y(point.weight)}`)
      .join(" ");
  }

  function handleLayout(event: LayoutChangeEvent) {
    setChartWidth(event.nativeEvent.layout.width);
  }

  const midY = (minY + maxY) / 2;

  const selectedPoint = selectedIndex != null ? (actual[selectedIndex] ?? null) : null;
  const tooltipLeft =
    selectedPoint != null
      && tooltipSize != null
      ? Math.max(
          Math.min(x(selectedPoint) - tooltipSize.width / 2, chartWidth - tooltipSize.width),
          0,
        )
      : 0;
  const pointTop = selectedPoint != null ? y(selectedPoint.weight) : 0;
  const tooltipHeight = tooltipSize?.height ?? 0;
  const tooltipTop =
    pointTop - TOOLTIP_GAP - tooltipHeight >= 0
      ? pointTop - TOOLTIP_GAP - tooltipHeight
      : pointTop + TOOLTIP_GAP;

  function handleTooltipLayout(event: LayoutChangeEvent) {
    const { width, height } = event.nativeEvent.layout;
    if (tooltipSize?.width === width && tooltipSize.height === height) return;
    setTooltipSize({ width, height });
  }

  return (
    <Card className="gap-4">
      <AppText variant="caption" color="mutedForeground">
        {t("dashboard.weightEvolution.title")}
      </AppText>

      <View className="flex-row items-start justify-between">
        <View className="flex-1 gap-1">
          <AppText variant="caption" color="mutedForeground">
            {t("dashboard.weightEvolution.currentLabel")}
          </AppText>
          <View className="flex-row items-baseline gap-1">
            <AppText variant="numberMd">{formatKg(currentWeight)}</AppText>
            <AppText variant="caption" color="mutedForeground" style={{ fontFamily: fontFamily.bold }}>
              kg
            </AppText>
          </View>
        </View>
        {expectedAtNextCheckIn != null && (
          <View className="flex-1 items-end gap-1">
            <AppText variant="caption" color="mutedForeground" style={{ textAlign: "right" }}>
              {t("dashboard.weightEvolution.nextCheckInLabel")}
            </AppText>
            <View className="flex-row items-baseline gap-1">
              <AppText variant="numberMd">{formatKg(expectedAtNextCheckIn)}</AppText>
              <AppText variant="caption" color="mutedForeground" style={{ fontFamily: fontFamily.bold }}>
                kg
              </AppText>
            </View>
          </View>
        )}
      </View>

      <View onLayout={handleLayout} style={{ height: CHART_HEIGHT }}>
        {chartWidth > 0 && (
          <>
            <Svg width={chartWidth} height={CHART_HEIGHT}>
              {[maxY, midY, minY].map((value) => (
                <Line
                  key={value}
                  x1={Y_LABEL_WIDTH}
                  x2={chartWidth - rightWidth}
                  y1={y(value)}
                  y2={y(value)}
                  stroke={colors.border}
                  strokeWidth={1}
                />
              ))}
              {planned.length > 1 && (
                <Path
                  d={path(planned)}
                  stroke={colors.primary}
                  strokeWidth={1.5}
                  strokeDasharray="4 4"
                  fill="none"
                />
              )}
              {projection.length > 1 && (
                <Path
                  d={path(projection)}
                  stroke={colors.mutedForeground}
                  strokeWidth={2}
                  strokeDasharray="2 4"
                  strokeLinecap="round"
                  fill="none"
                />
              )}
              {projection.length > 1 && (
                <Circle
                  cx={x(projection[1])}
                  cy={y(projection[1].weight)}
                  r={DOT_RADIUS}
                  fill={colors.card}
                  stroke={colors.mutedForeground}
                  strokeWidth={1.5}
                />
              )}
              {bodyFat.length > 1 && (
                <Path
                  d={bodyFatPath()}
                  stroke={colors.chart4}
                  strokeWidth={2}
                  strokeLinejoin="round"
                  strokeLinecap="round"
                  fill="none"
                />
              )}
              {bodyFat.map((point) => (
                <Circle
                  key={`bf-${point.day.toISOString()}`}
                  cx={x(point)}
                  cy={yBodyFat(point.value)}
                  r={DOT_RADIUS - 0.5}
                  fill={colors.chart4}
                />
              ))}
              {actual.length > 1 && (
                <Path
                  d={path(actual)}
                  stroke={colors.foreground}
                  strokeWidth={2}
                  strokeLinejoin="round"
                  strokeLinecap="round"
                  fill="none"
                />
              )}
              {actual.map((point, index) => (
                <Circle
                  key={point.day.toISOString()}
                  cx={x(point)}
                  cy={y(point.weight)}
                  r={index === selectedIndex ? DOT_RADIUS + 2 : DOT_RADIUS}
                  fill={colors.foreground}
                  stroke={index === selectedIndex ? colors.card : "none"}
                  strokeWidth={2}
                />
              ))}
            </Svg>
            {selectedIndex != null && (
              <Pressable
                onPress={() => setSelectedIndex(null)}
                style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0 }}
              />
            )}
            {actual.map((point, index) => (
              <Pressable
                key={`hit-${point.day.toISOString()}`}
                accessibilityRole="button"
                accessibilityLabel={[
                  `${formatKg(point.weight)} kg`,
                  point.bodyFatPercent != null
                    ? t("dashboard.weightEvolution.bodyFatTooltip", {
                        value: formatPercent(Math.round(point.bodyFatPercent * 10) / 10),
                      })
                    : null,
                  formatFullDayDate(point.day, locale),
                ]
                  .filter(Boolean)
                  .join(", ")}
                onPress={() => {
                  setTooltipSize(null);
                  setSelectedIndex(index === selectedIndex ? null : index);
                }}
                style={{
                  position: "absolute",
                  width: HIT_SIZE,
                  height: HIT_SIZE,
                  left: x(point) - HIT_SIZE / 2,
                  top: y(point.weight) - HIT_SIZE / 2,
                }}
              />
            ))}
            {[maxY, midY, minY].map((value) => (
              <AppText
                key={value}
                variant="caption"
                color="mutedForeground"
                style={{ position: "absolute", left: 0, top: y(value) - 8 }}
              >
                {formatKg(value)}
              </AppText>
            ))}
            {hasBodyFat &&
              [maxF, (minF + maxF) / 2, minF].map((value) => (
                <AppText
                  key={`bf-label-${value}`}
                  variant="caption"
                  style={{
                    position: "absolute",
                    right: 0,
                    top: yBodyFat(value) - 8,
                    color: colors.chart4,
                  }}
                >
                  {formatPercent(value)}
                </AppText>
              ))}
            {selectedPoint != null && (
              <View
                pointerEvents="none"
                onLayout={handleTooltipLayout}
                className="items-center gap-0.5 rounded-sm bg-foreground px-3 py-2"
                style={{
                  position: "absolute",
                  left: tooltipLeft,
                  top: tooltipTop,
                  opacity: tooltipSize != null ? 1 : 0,
                }}
              >
                <AppText variant="label" color="background" numberOfLines={1}>
                  {formatKg(selectedPoint.weight)} kg
                </AppText>
                {selectedPoint.bodyFatPercent != null && (
                  <AppText variant="caption" color="background" numberOfLines={1}>
                    {t("dashboard.weightEvolution.bodyFatTooltip", {
                      value: formatPercent(Math.round(selectedPoint.bodyFatPercent * 10) / 10),
                    })}
                  </AppText>
                )}
                <AppText variant="caption" color="background" numberOfLines={1}>
                  {formatFullDayDate(selectedPoint.day, locale)}
                </AppText>
              </View>
            )}
          </>
        )}
      </View>

      <View
        className="flex-row justify-between"
        style={{ paddingLeft: Y_LABEL_WIDTH, paddingRight: rightWidth }}
      >
        <AppText variant="caption" color="mutedForeground">
          {formatShortDayMonth(start, locale)}
        </AppText>
        <AppText variant="caption" color="mutedForeground">
          {formatShortDayMonth(end, locale)}
        </AppText>
      </View>

      <View className="gap-1.5">
        <View className="flex-row items-center gap-1.5">
          <View className="size-2 rounded-full" style={{ backgroundColor: colors.foreground }} />
          <AppText variant="caption" color="mutedForeground">
            {t("dashboard.weightEvolution.actualLegend")}
          </AppText>
        </View>
        {hasBodyFat && (
          <View className="flex-row items-center gap-1.5">
            <View className="size-2 rounded-full" style={{ backgroundColor: colors.chart4 }} />
            <AppText variant="caption" color="mutedForeground">
              {t("dashboard.weightEvolution.bodyFatLegend")}
            </AppText>
          </View>
        )}
        <View className="flex-row items-center gap-1.5">
          <View
            style={{
              width: 12,
              height: 0,
              borderTopWidth: 1,
              borderStyle: "dashed",
              borderColor: colors.primary,
            }}
          />
          <AppText variant="caption" color="mutedForeground">
            {t("dashboard.weightEvolution.plannedLegend")}
          </AppText>
        </View>
        {projection.length > 1 && (
          <View className="flex-row items-center gap-1.5">
            <View
              style={{
                width: 12,
                height: 0,
                borderTopWidth: 2,
                borderStyle: "dotted",
                borderColor: colors.mutedForeground,
              }}
            />
            <AppText variant="caption" color="mutedForeground">
              {t("dashboard.weightEvolution.projectionLegend")}
            </AppText>
          </View>
        )}
      </View>

      {actual.length < 2 && (
        <AppText variant="caption" color="mutedForeground">
          {t("dashboard.weightEvolution.firstCheckInHint")}
        </AppText>
      )}
    </Card>
  );
}
