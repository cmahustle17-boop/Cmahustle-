export type MaterialLevel = 'Foundation' | 'Intermediate';
export type MaterialType = 'html' | 'pdf';
export type FilterLevel = 'All' | MaterialLevel;

export interface MaterialItem {
  title: string;
  level: MaterialLevel;
  paper: string;
  type: MaterialType;
  file: string;
}

const VALID_LEVELS = new Set<MaterialLevel>(['Foundation', 'Intermediate']);
const VALID_TYPES = new Set<MaterialType>(['html', 'pdf']);

export function parseMaterialsPayload(payload: unknown): MaterialItem[] {
  if (!Array.isArray(payload)) {
    throw new Error('Invalid materials format');
  }

  return payload.map((entry, index) => {
    if (!entry || typeof entry !== 'object') {
      throw new Error(`Invalid material entry at index ${index}`);
    }

    const record = entry as Record<string, unknown>;
    const title = typeof record.title === 'string' ? record.title.trim() : '';
    const paper = typeof record.paper === 'string' ? record.paper.trim() : '';
    const file = typeof record.file === 'string' ? record.file.trim() : '';
    const level = record.level as MaterialLevel;
    const type = typeof record.type === 'string' ? (record.type.toLowerCase() as MaterialType) : ('' as MaterialType);

    if (!title || !paper || !file || !VALID_LEVELS.has(level) || !VALID_TYPES.has(type)) {
      throw new Error(`Incomplete or invalid material fields at index ${index}`);
    }

    return {
      title,
      level,
      paper,
      type,
      file,
    };
  });
}

export function filterMaterials(
  items: MaterialItem[],
  level: FilterLevel,
  query: string,
): MaterialItem[] {
  const normalizedQuery = query.trim().toLowerCase();

  return items.filter((item) => {
    if (level !== 'All' && item.level !== level) {
      return false;
    }

    if (!normalizedQuery) {
      return true;
    }

    const haystack = `${item.title} ${item.paper} ${item.level} ${item.type}`.toLowerCase();
    return haystack.includes(normalizedQuery);
  });
}

export function resolveMaterialPath(file: string): string {
  const trimmed = file.trim();
  const lower = trimmed.toLowerCase();

  if (!trimmed || lower.startsWith('javascript:') || lower.startsWith('data:') || lower.startsWith('vbscript:')) {
    return 'about:blank';
  }

  if (lower.startsWith('http://') || lower.startsWith('https://')) {
    return trimmed;
  }

  return trimmed.replace(/^\.?\//, '');
}
