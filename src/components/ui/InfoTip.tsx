import { type ComponentRef, useRef, useState } from "react";
import { Info } from "lucide-react-native";
import { Dimensions, Modal, Pressable, View } from "react-native";
import { AppText } from "@/components/ui/AppText";
import { colors } from "@/theme/colors";

type InfoTipProps = {
  label: string;
  children: string;
};

type Anchor = { x: number; y: number; width: number; height: number };

const TOOLTIP_WIDTH = 260;
const SCREEN_MARGIN = 16;
const ANCHOR_GAP = 8;
const ESTIMATED_TOOLTIP_HEIGHT = 110;

/**
 * Tap-to-reveal equivalent of the web's hover Popover (`components/ui/
 * info-tip.tsx`) — there's no hover on a touchscreen. Still uses a
 * Modal + backdrop-Pressable (RN has no built-in anchored-popup
 * primitive), but the tooltip itself is positioned near the icon
 * (measured via measureInWindow on open) instead of centered on
 * screen, clamped so it never runs off either edge. Flips above the
 * icon if it wouldn't fit below.
 */
export function InfoTip({ label, children }: InfoTipProps) {
  const [anchor, setAnchor] = useState<Anchor | null>(null);
  const triggerRef = useRef<ComponentRef<typeof Pressable>>(null);

  function handleOpen() {
    triggerRef.current?.measureInWindow(
      (x: number, y: number, width: number, height: number) => {
        setAnchor({ x, y, width, height });
      },
    );
  }

  function handleClose() {
    setAnchor(null);
  }

  const window = Dimensions.get("window");
  const left = anchor
    ? Math.min(
        Math.max(anchor.x + anchor.width / 2 - TOOLTIP_WIDTH / 2, SCREEN_MARGIN),
        window.width - TOOLTIP_WIDTH - SCREEN_MARGIN,
      )
    : 0;
  const fitsBelow = anchor
    ? anchor.y + anchor.height + ANCHOR_GAP + ESTIMATED_TOOLTIP_HEIGHT <=
      window.height - SCREEN_MARGIN
    : true;
  const top = anchor
    ? fitsBelow
      ? anchor.y + anchor.height + ANCHOR_GAP
      : anchor.y - ESTIMATED_TOOLTIP_HEIGHT - ANCHOR_GAP
    : 0;

  return (
    <>
      <Pressable
        ref={triggerRef}
        accessibilityRole="button"
        accessibilityLabel={label}
        onPress={handleOpen}
        className="size-5 items-center justify-center rounded-full active:bg-accent"
      >
        <Info size={14} color={colors.mutedForeground} />
      </Pressable>

      <Modal visible={anchor != null} transparent animationType="fade" onRequestClose={handleClose}>
        <Pressable className="flex-1 bg-black/50" onPress={handleClose}>
          <View
            style={{ position: "absolute", top, left, width: TOOLTIP_WIDTH }}
            className="rounded-md bg-foreground px-3 py-2.5"
          >
            <AppText variant="bodySm" color="background">
              {children}
            </AppText>
          </View>
        </Pressable>
      </Modal>
    </>
  );
}
