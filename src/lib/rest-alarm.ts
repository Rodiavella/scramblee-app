import * as Notifications from "expo-notifications";
import { AndroidAudioUsage, AndroidImportance } from "expo-notifications";
import { Platform } from "react-native";

const REST_ALARM_ID = "rest-timer";
const REST_ALARM_CHANNEL_ID = "rest-timer";

const supported = Platform.OS !== "web";

export function configureRestAlarm(channelName: string) {
  if (!supported) return;
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldPlaySound: true,
      shouldSetBadge: false,
      shouldShowBanner: false,
      shouldShowList: true,
    }),
  });
  if (Platform.OS === "android") {
    void Notifications.setNotificationChannelAsync(REST_ALARM_CHANNEL_ID, {
      name: channelName,
      importance: AndroidImportance.HIGH,
      sound: "default",
      vibrationPattern: [0, 500, 250, 500],
      audioAttributes: { usage: AndroidAudioUsage.ALARM },
    });
  }
}

async function hasNotificationPermission(): Promise<boolean> {
  const current = await Notifications.getPermissionsAsync();
  if (current.granted) return true;
  if (!current.canAskAgain) return false;
  const requested = await Notifications.requestPermissionsAsync();
  return requested.granted;
}

export async function scheduleRestAlarm(seconds: number, content: { title: string; body: string }) {
  if (!supported) return;
  try {
    await Notifications.cancelScheduledNotificationAsync(REST_ALARM_ID);
    if (seconds < 1 || !(await hasNotificationPermission())) return;
    await Notifications.scheduleNotificationAsync({
      identifier: REST_ALARM_ID,
      content: { title: content.title, body: content.body, sound: "default" },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
        seconds,
        channelId: REST_ALARM_CHANNEL_ID,
      },
    });
  } catch {
    return;
  }
}

export async function cancelRestAlarm() {
  if (!supported) return;
  try {
    await Notifications.cancelScheduledNotificationAsync(REST_ALARM_ID);
  } catch {
    return;
  }
}
