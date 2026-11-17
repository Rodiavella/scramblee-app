import Slider from "@react-native-community/slider";
import { colors } from "@/theme/colors";

type IntensitySliderProps = {
  value: number;
  onChange: (value: number) => void;
  min: number;
  max: number;
  step?: number;
};

/**
 * Trimmed stand-in for the web's OnboardingSlider (compact variant) used
 * by RegisterActivityModal and onboarding's pace/macros screens — a plain
 * native slider via @react-native-community/slider (Expo-Go compatible)
 * instead of reimplementing the web's custom track/thumb/legends. The
 * number + tone label above it already communicate the value, so no
 * legends/zero-anchored fill/hachured limit zones here.
 */
export function IntensitySlider({ value, onChange, min, max, step = 1 }: IntensitySliderProps) {
  return (
    <Slider
      style={{ width: "100%" }}
      value={value}
      onValueChange={onChange}
      minimumValue={min}
      maximumValue={max}
      step={step}
      minimumTrackTintColor={colors.primary}
      maximumTrackTintColor={colors.muted}
      thumbTintColor={colors.primary}
    />
  );
}
