import * as RNFS from 'react-native-fs';
import { captureLocalDataEpoch, withStorageLock } from '@/services/storageLock';
import type { ApiEnvelope } from '@/domain/types';
import {
  isEditionList,
  isSurahDetail,
  isSurahSummaryList,
  quranClient,
  SurahDetail,
} from '@/services/quran';

const directory = `${RNFS.CachesDirectoryPath}/duavara-quran-v1`;
const maxTexts = 50;
let generation = 0;

export async function clearQuranCache(resetEpoch?: number): Promise<void> {
  generation++;
  await withStorageLock(
    async () => {
      if (await RNFS.exists(directory)) await RNFS.unlink(directory);
    },
    resetEpoch,
    resetEpoch !== undefined,
  );
}

async function save(key: string, data: unknown) {
  await RNFS.mkdir(directory);
  if (key.startsWith('text-')) {
    // Keep the catalogues available even when the text cache fills up.
    const older = (await RNFS.readDir(directory))
      .filter(file => file.name.startsWith('text-') && file.name !== key)
      .sort((a, b) => (b.mtime?.getTime() ?? 0) - (a.mtime?.getTime() ?? 0));
    for (const file of older.slice(maxTexts - 1)) await RNFS.unlink(file.path);
  }
  await RNFS.writeFile(`${directory}/${key}`, JSON.stringify(data), 'utf8');
}

async function load<T>(
  key: string,
  request: () => Promise<ApiEnvelope<T>>,
  valid: (value: unknown) => value is T,
): Promise<T> {
  const epoch = captureLocalDataEpoch();
  const started = generation;
  let data: T;
  try {
    data = (await request()).data;
  } catch (error) {
    const cached = await withStorageLock(async () => {
      if (started !== generation) return;
      const path = `${directory}/${key}`;
      const value: unknown = JSON.parse(await RNFS.readFile(path, 'utf8'));
      if (!valid(value)) return;
      await RNFS.touch(path, new Date()).catch(() => undefined);
      return value;
    }, epoch).catch(() => undefined);
    if (cached === undefined) throw error;
    return cached;
  }
  // A failed cache write must not prevent reading a successful response.
  await withStorageLock(async () => {
    if (started === generation && valid(data)) await save(key, data);
  }, epoch).catch(() => undefined);
  return data;
}

export const readerCatalog = {
  surahs: () =>
    load('surahs', () => quranClient.getSurahs(), isSurahSummaryList),
  translations: () =>
    load(
      'translations',
      () => quranClient.getTranslationEditions(),
      isEditionList,
    ),
  reciters: () =>
    load(
      'reciters',
      () => quranClient.getVerseByVerseReciters(),
      isEditionList,
    ),
};

export function getSurahText(number: number, edition = 'quran-uthmani') {
  return load(
    `text-${number}-${encodeURIComponent(edition)}`,
    () => quranClient.getSurah(number, edition),
    (value): value is SurahDetail =>
      isSurahDetail(value) &&
      value.number === number &&
      value.ayahs.length === value.numberOfAyahs &&
      (!value.edition || value.edition.identifier === edition),
  );
}
