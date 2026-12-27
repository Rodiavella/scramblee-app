import { type ComponentRef, useRef, useState } from "react";
import { Check, ChevronDown, ChevronUp } from "lucide-react-native";
import { Dimensions, Keyboard, Modal, Pressable, ScrollView, View } from "react-native";
import { AppText } from "@/components/ui/AppText";
import { colors } from "@/theme/colors";

type Option<T extends string> = { value: T; label: string };

type DropdownSelectProps<T extends string> = {
  value: T;
  options: Option<T>[];
  onSelect: (value: T) => void;
  accessibilityLabel?: string;
  compact?: boolean;
};

type Anchor = { x: number; y: number; width: number; height: number };

const OPTION_HEIGHT = 44;
const MAX_MENU_HEIGHT = OPTION_HEIGHT * 5.5;
const ANCHOR_GAP = 4;
const SCREEN_MARGIN = 16;

export function DropdownSelect<T extends string>({
  value,
  options,
  onSelect,
  accessibilityLabel,
  compact = false,
}: DropdownSelectProps<T>) {
  const [anchor, setAnchor] = useState<Anchor | null>(null);
  const triggerRef = useRef<ComponentRef<typeof Pressable>>(null);
  const selectedLabel = options.find((option) => option.value === value)?.label ?? "";

  function handleOpen() {
    Keyboard.dismiss();
    triggerRef.current?.measureInWindow((x: number, y: number, width: number, height: number) => {
      setAnchor({ x, y, width, height });
    });
  }

  function handleClose() {
    setAnchor(null);
  }

  const window = Dimensions.get("window");
  const menuHeight = Math.min(options.length * OPTION_HEIGHT, MAX_MENU_HEIGHT);
  const fitsBelow = anchor
    ? anchor.y + anchor.height + ANCHOR_GAP + menuHeight <= window.height - SCREEN_MARGIN
    : true;
  const top = anchor
    ? fitsBelow
      ? anchor.y + anchor.height + ANCHOR_GAP
      : anchor.y - menuHeight - ANCHOR_GAP
    : 0;
  const open = anchor != null;

  return (
    <>
      <Pressable
        ref={triggerRef}
        onPress={handleOpen}
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel}
        accessibilityState={{ expanded: open }}
        className={[
          "flex-row items-center justify-between rounded-md border",
          compact ? "px-2.5 py-1" : "px-3 py-2.5",
          open ? "border-ring" : "border-input",
        ].join(" ")}
      >
        <AppText variant={compact ? "bodySm" : "bodyMd"}>{selectedLabel}</AppText>
        {open ? (
          <ChevronUp size={compact ? 16 : 18} color={colors.mutedForeground} />
        ) : (
          <ChevronDown size={compact ? 16 : 18} color={colors.mutedForeground} />
        )}
      </Pressable>

      <Modal visible={open} transparent animationType="fade" onRequestClose={handleClose}>
        <Pressable className="flex-1" onPress={handleClose}>
          {anchor && (
            <View
              style={{
                position: "absolute",
                top,
                left: anchor.x,
                width: anchor.width,
                maxHeight: MAX_MENU_HEIGHT,
                borderWidth: 1,
                borderColor: colors.border,
              }}
              className="overflow-hidden rounded-md bg-card"
            >
              <ScrollView bounces={false} keyboardShouldPersistTaps="handled">
                {options.map((option) => {
                  const selected = option.value === value;
                  return (
                    <Pressable
                      key={option.value}
                      onPress={() => {
                        onSelect(option.value);
                        handleClose();
                      }}
                      accessibilityRole="menuitem"
                      accessibilityState={{ selected }}
                      className="flex-row items-center justify-between px-3 active:bg-accent"
                      style={{ height: OPTION_HEIGHT }}
                    >
                      <AppText variant="bodyMd" style={{ color: selected ? colors.primary : colors.foreground }}>
                        {option.label}
                      </AppText>
                      {selected && <Check size={16} color={colors.primary} />}
                    </Pressable>
                  );
                })}
              </ScrollView>
            </View>
          )}
        </Pressable>
      </Modal>
    </>
  );
}
