import Slider from "@react-native-community/slider";
import { colors } from "@/theme/colors";

type IntensitySliderProps = {
  value: number;
  onChange: (value: number) => void;
  min: number;
  max: number;
  step?: number;
};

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
