import Slider from "@react-native-community/slider";
import { colors } from "@/theme/colors";

type IntensitySliderProps = {
  value: number;
  onChange: (value: number) => void;
  min: number;
  max: number;
};

/**
 * Trimmed stand-in for the web's OnboardingSlider (compact variant) used
 * by RegisterActivityModal — a plain native slider via
 * @react-native-community/slider (Expo-Go compatible) instead of
 * reimplementing the web's custom track/thumb/legends. The number + tone
 * label above it already communicate the value, so no legends needed.
 */
export function IntensitySlider({ value, onChange, min, max }: IntensitySliderProps) {
  return (
    <Slider
      value={value}
      onValueChange={onChange}
      minimumValue={min}
      maximumValue={max}
      step={1}
      minimumTrackTintColor={colors.primary}
      maximumTrackTintColor={colors.muted}
      thumbTintColor={colors.primary}
    />
  );
}
