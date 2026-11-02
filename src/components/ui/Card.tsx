import { View } from "react-native";
import type { ViewProps } from "react-native";

type CardProps = ViewProps & {
  children: React.ReactNode;
};

export function Card({ children, className, ...rest }: CardProps) {
  return (
    <View
      className={["w-full rounded-md bg-card px-3 py-2", className ?? ""]
        .filter(Boolean)
        .join(" ")}
      {...rest}
    >
      {children}
    </View>
  );
}
