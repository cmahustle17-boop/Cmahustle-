import { useCallback, useEffect, useState } from 'react';
import type { StudyLevel } from '../data/syllabus';
import { getLocalDateKey } from '../utils/studyPlanner';
import {
  createDefaultReminderPrefs,
  getBrowserNotificationStatus,
  isReminderDueNow,
  normalizeReminderPrefs,
  normalizeReminderTime,
  pickFormulaRecallCard,
  STUDY_REMINDERS_STORAGE_KEY,
  type BrowserNotificationSupportState,
  type StudyReminderPrefs,
} from '../utils/studyReminders';

function readStoredReminderPrefs(): StudyReminderPrefs {
  if (typeof window === 'undefined') {
    return createDefaultReminderPrefs();
  }
  try {
    const raw = window.localStorage.getItem(STUDY_REMINDERS_STORAGE_KEY);
    if (!raw) {
      return createDefaultReminderPrefs();
    }
    return normalizeReminderPrefs(JSON.parse(raw));
  } catch {
    return createDefaultReminderPrefs();
  }
}

async function dispatchOsNotification(title: string, body: string): Promise<boolean> {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return false;
  }
  if (Notification.permission !== 'granted') {
    return false;
  }

  try {
    if ('serviceWorker' in navigator) {
      const registration = await Promise.race([
        navigator.serviceWorker.ready,
        new Promise<null>((resolve) => window.setTimeout(() => resolve(null), 900)),
      ]);
      if (registration && typeof registration.showNotification === 'function') {
        await registration.showNotification(title, {
          body,
          icon: './pwa-192x192.png',
          badge: './pwa-192x192.png',
          tag: 'cma-hustle-study-alert',
        });
        return true;
      }
    }
    new Notification(title, {
      body,
      icon: './pwa-192x192.png',
      tag: 'cma-hustle-study-alert',
    });
    return true;
  } catch {
    return false;
  }
}

export function useStudyReminders(activeLevel: StudyLevel) {
  const [prefs, setPrefs] = useState<StudyReminderPrefs>(() => readStoredReminderPrefs());
  const [permission, setPermission] = useState<BrowserNotificationSupportState>(() =>
    getBrowserNotificationStatus(),
  );
  const [recallOffset, setRecallOffset] = useState(0);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [inAppAlertText, setInAppAlertText] = useState<string | null>(null);

  useEffect(() => {
    try {
      window.localStorage.setItem(STUDY_REMINDERS_STORAGE_KEY, JSON.stringify(prefs));
    } catch {
      // Ignore storage quota errors
    }
  }, [prefs]);

  const sendReminderNow = useCallback(
    async (isTest: boolean = false) => {
      const card = pickFormulaRecallCard(activeLevel, getLocalDateKey(), recallOffset);
      const title = isTest
        ? `CMA Hustle Alert · ${card.paperCode} Recall`
        : `Daily 5-Min ${activeLevel} Revision`;
      const body = `${card.title}: ${card.formulaOrRule}`;

      const deliveredViaOs = await dispatchOsNotification(title, body);
      setInAppAlertText(`${title} — ${body}`);

      if (!isTest) {
        setPrefs((prev) => ({
          ...prev,
          lastTriggeredDate: getLocalDateKey(),
        }));
      }

      if (deliveredViaOs) {
        setStatusMessage('Study alert sent as a browser/PWA notification and saved below.');
      } else if (permission === 'denied') {
        setStatusMessage(
          'Browser notifications are blocked in site settings — showing in-app alert banner instead.',
        );
      } else {
        setStatusMessage('In-app 5-minute formula recall alert triggered.');
      }
    },
    [activeLevel, permission, recallOffset],
  );

  // Check every 30s while app is open if daily reminder time has arrived
  useEffect(() => {
    if (!prefs.enabled) return;

    const checkSchedule = () => {
      if (isReminderDueNow(prefs, Date.now())) {
        void sendReminderNow(false);
      }
    };

    checkSchedule();
    const timer = window.setInterval(checkSchedule, 30000);
    return () => window.clearInterval(timer);
  }, [prefs, sendReminderNow]);

  const requestNotificationPermission = useCallback(async () => {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      setPermission('unsupported');
      setPrefs((prev) => ({ ...prev, enabled: true }));
      setStatusMessage(
        'Push permission API is unavailable in this browser — in-app & WhatsApp reminders are enabled.',
      );
      return;
    }

    try {
      const result = await Notification.requestPermission();
      setPermission(result);
      if (result === 'granted') {
        setPrefs((prev) => ({ ...prev, enabled: true }));
        setStatusMessage('PWA study notifications enabled! Daily alerts are scheduled.');
      } else if (result === 'denied') {
        setPrefs((prev) => ({ ...prev, enabled: true }));
        setStatusMessage(
          'Notification permission denied — you can still use in-app reminders and WhatsApp digests.',
        );
      } else {
        setStatusMessage('Notification prompt dismissed. Click Enable again whenever ready.');
      }
    } catch {
      setStatusMessage('Could not request browser permission — using in-app & WhatsApp reminders.');
    }
  }, []);

  const toggleEnabled = useCallback(() => {
    setPrefs((prev) => ({ ...prev, enabled: !prev.enabled }));
  }, []);

  const setStudyTime = useCallback((studyTime: string) => {
    setPrefs((prev) => ({
      ...prev,
      studyTime: normalizeReminderTime(studyTime),
    }));
  }, []);

  const toggleFormulaRecall = useCallback(() => {
    setPrefs((prev) => ({
      ...prev,
      dailyFormulaRecall: !prev.dailyFormulaRecall,
    }));
  }, []);

  const toggleIcmaiExamAlerts = useCallback(() => {
    setPrefs((prev) => ({
      ...prev,
      icmaiExamAlerts: !prev.icmaiExamAlerts,
    }));
  }, []);

  const cycleRecallCard = useCallback(() => {
    setRecallOffset((prev) => prev + 1);
  }, []);

  const dismissInAppAlert = useCallback(() => {
    setInAppAlertText(null);
  }, []);

  return {
    prefs,
    permission,
    recallOffset,
    statusMessage,
    inAppAlertText,
    requestNotificationPermission,
    toggleEnabled,
    setStudyTime,
    toggleFormulaRecall,
    toggleIcmaiExamAlerts,
    cycleRecallCard,
    sendReminderNow,
    dismissInAppAlert,
  };
}
