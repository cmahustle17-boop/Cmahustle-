import { useEffect, useState } from 'react';
import {
  DEFAULT_ICMAI_NOTICES,
  isSafeIcmaiUrl,
  mergeIcmaiNotices,
  type IcmaiNoticeItem,
} from '../utils/icmaiNotices';

export function useIcmaiNotices() {
  const [notices, setNotices] = useState<IcmaiNoticeItem[]>(DEFAULT_ICMAI_NOTICES);

  useEffect(() => {
    let active = true;

    const loadNotices = async () => {
      try {
        const res = await fetch('/api/icmai-notices', { cache: 'no-store' });
        const ct = res.headers.get('content-type') || '';
        if (!res.ok || !ct.toLowerCase().includes('application/json')) {
          return;
        }
        const data = (await res.json()) as { notices?: unknown };
        if (!active || !Array.isArray(data.notices)) {
          return;
        }
        const valid = data.notices.filter(
          (item): item is IcmaiNoticeItem =>
            Boolean(item) &&
            typeof item === 'object' &&
            typeof (item as IcmaiNoticeItem).id === 'string' &&
            typeof (item as IcmaiNoticeItem).title === 'string' &&
            typeof (item as IcmaiNoticeItem).url === 'string' &&
            isSafeIcmaiUrl((item as IcmaiNoticeItem).url),
        );
        if (valid.length > 0) {
          setNotices(mergeIcmaiNotices(valid, DEFAULT_ICMAI_NOTICES));
        }
      } catch {
        // Static builds (e.g. Cloudflare Pages) cleanly keep DEFAULT_ICMAI_NOTICES
      }
    };

    void loadNotices();
    return () => {
      active = false;
    };
  }, []);

  return notices;
}
