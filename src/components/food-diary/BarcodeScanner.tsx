import { useState } from "react";
import { CameraView, useCameraPermissions } from "expo-camera";
import { View } from "react-native";
import { AppText } from "@/components/ui/AppText";
import { Button } from "@/components/ui/Button";
import { useLocale } from "@/i18n";
import { colors } from "@/theme/colors";

type BarcodeScannerProps = {
  onDetected: (code: string) => void;
};

/**
 * Ported from fitmate-frontend's components/food-diary/barcode-scanner.tsx
 * — same 300px frame with corner brackets, same idea (one-shot detection,
 * then the parent takes over). Uses expo-camera's built-in barcode
 * scanning (CameraView + onBarcodeScanned) instead of @zxing/browser,
 * which is a web-only (getUserMedia/<video>) library — this is the
 * Expo-Go-compatible native equivalent, no custom dev client needed.
 */
export function BarcodeScanner({ onDetected }: BarcodeScannerProps) {
  const { t } = useLocale();
  const [permission, requestPermission] = useCameraPermissions();
  const [locked, setLocked] = useState(false);

  if (!permission || !permission.granted) {
    return (
      <View
        className="items-center justify-center gap-3 rounded-lg bg-muted px-6"
        style={{ height: 300 }}
      >
        <AppText variant="bodySm" style={{ textAlign: "center" }}>
          {t("barcodeScanner.permissionTitle")}
        </AppText>
        <Button
          label={t("barcodeScanner.permissionButton")}
          variant="secondary"
          onPress={() => void requestPermission()}
        />
      </View>
    );
  }

  return (
    <View
      className="relative items-center justify-center overflow-hidden rounded-lg"
      style={{ height: 300, backgroundColor: "black" }}
    >
      <CameraView
        style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0 }}
        barcodeScannerSettings={{
          barcodeTypes: ["ean13", "ean8", "upc_a", "upc_e", "code128"],
        }}
        onBarcodeScanned={(result) => {
          if (locked) return;
          setLocked(true);
          onDetected(result.data);
        }}
      />
      <View
        pointerEvents="none"
        className="relative items-center justify-center"
        style={{ width: 224, height: 96 }}
      >
        <View
          className="absolute rounded-tl-md border-l-2 border-t-2"
          style={{ top: 0, left: 0, width: 24, height: 24, borderColor: colors.primary }}
        />
        <View
          className="absolute rounded-tr-md border-r-2 border-t-2"
          style={{ top: 0, right: 0, width: 24, height: 24, borderColor: colors.primary }}
        />
        <View
          className="absolute rounded-bl-md border-b-2 border-l-2"
          style={{ bottom: 0, left: 0, width: 24, height: 24, borderColor: colors.primary }}
        />
        <View
          className="absolute rounded-br-md border-b-2 border-r-2"
          style={{ bottom: 0, right: 0, width: 24, height: 24, borderColor: colors.primary }}
        />
        <View style={{ height: 1, width: "100%", backgroundColor: colors.primary }} />
      </View>
      <AppText
        variant="bodySm"
        color="background"
        style={{ position: "absolute", bottom: 12, textAlign: "center", paddingHorizontal: 16 }}
      >
        {t("barcodeScanner.hint")}
      </AppText>
    </View>
  );
}
