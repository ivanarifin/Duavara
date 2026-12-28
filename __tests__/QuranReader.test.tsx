import React from 'react';
import ReactTestRenderer from 'react-test-renderer';
import { DEFAULT_QURAN_READER_PREFERENCES } from '@/domain/quran';
import type {
  QuranAyah,
  QuranEdition,
  SurahDetail,
  SurahSummary,
} from '@/services/quran';

type MockedQuran = {
  getSurahs: jest.Mock;
  getTranslationEditions: jest.Mock;
  getVerseByVerseReciters: jest.Mock;
  getSurah: jest.Mock;
  searchRelated: jest.Mock;
};

type MockedStorage = {
  getBookmarks: jest.Mock;
  getProgress: jest.Mock;
  getReaderPreferences: jest.Mock;
  saveReaderPreferences: jest.Mock;
  toggleBookmark: jest.Mock;
};

type MockedAudio = {
  stream: jest.Mock;
  stop: jest.Mock;
  release: jest.Mock;
  pause: jest.Mock;
  play: jest.Mock;
  downloadAudio: jest.Mock;
  isAudioDownloaded: jest.Mock;
};

jest.mock('react-native-fs', () => {
  const files = new Map<string, string>();
  return {
    CachesDirectoryPath: '/cache',
    mkdir: jest.fn(),
    exists: async () => files.size > 0,
    readDir: async () =>
      Array.from(files.keys(), (path, index) => ({
        path,
        name: path.split('/').pop(),
        mtime: new Date(index),
      })),
    writeFile: async (path: string, data: string) => files.set(path, data),
    readFile: async (path: string) => files.get(path),
    unlink: async (path: string) => {
      if (path === '/cache/duavara-quran-v1') files.clear();
      else files.delete(path);
    },
    touch: async (path: string) => {
      const data = files.get(path);
      if (data) {
        files.delete(path);
        files.set(path, data);
      }
    },
    files,
  };
});

jest.mock('@/services/quran', () => {
  const mocks: MockedQuran = {
    getSurahs: jest.fn(),
    getTranslationEditions: jest.fn(),
    getVerseByVerseReciters: jest.fn(),
    getSurah: jest.fn(),
    searchRelated: jest.fn(),
  };

  return {
    ...jest.requireActual('@/services/quran'),
    DEFAULT_RECITER_EDITION: 'ar.alafasy',
    DEFAULT_TRANSLATION_EDITION: 'en.sahih',
    QURAN_SOURCE:
      'Arabic Quran text: AlQuran.cloud / Islamic Network (Uthmani edition).',
    quranClient: mocks,
    __mocks: mocks,
  };
});

jest.mock('@/services/quranAudio', () => {
  const mocks: MockedAudio = {
    stream: jest.fn(),
    stop: jest.fn(),
    release: jest.fn(),
    pause: jest.fn(),
    play: jest.fn(),
    downloadAudio: jest.fn(),
    isAudioDownloaded: jest.fn(),
  };

  class MockQuranAudioPlayer {
    stream(...args: unknown[]) {
      return mocks.stream(...args);
    }

    stop(...args: unknown[]) {
      return mocks.stop(...args);
    }

    release(...args: unknown[]) {
      return mocks.release(...args);
    }

    pause(...args: unknown[]) {
      return mocks.pause(...args);
    }

    play(...args: unknown[]) {
      return mocks.play(...args);
    }

    downloadAudio(...args: unknown[]) {
      return mocks.downloadAudio(...args);
    }
  }

  return {
    QuranAudioPlayer: MockQuranAudioPlayer,
    isAudioDownloaded: mocks.isAudioDownloaded,
    __mocks: mocks,
  };
});

jest.mock('@/services/quranStorage', () => {
  const mocks: MockedStorage = {
    getBookmarks: jest.fn(),
    getProgress: jest.fn(),
    getReaderPreferences: jest.fn(),
    saveReaderPreferences: jest.fn(),
    toggleBookmark: jest.fn(),
  };

  return {
    getBookmarks: mocks.getBookmarks,
    getProgress: mocks.getProgress,
    getReaderPreferences: mocks.getReaderPreferences,
    saveProgress: jest.fn(),
    saveReaderPreferences: mocks.saveReaderPreferences,
    toggleBookmark: mocks.toggleBookmark,
    __mocks: mocks,
  };
});

const quranMocks = jest.requireMock('@/services/quran').__mocks as MockedQuran;
const mockGetSurahs = quranMocks.getSurahs;
const mockGetTranslationEditions = quranMocks.getTranslationEditions;
const mockGetVerseByVerseReciters = quranMocks.getVerseByVerseReciters;
const mockGetSurah = quranMocks.getSurah;
const mockSearchRelated = quranMocks.searchRelated;
const storageMocks = jest.requireMock('@/services/quranStorage')
  .__mocks as MockedStorage;
const mockToggleBookmark = storageMocks.toggleBookmark;
const mockGetBookmarks = storageMocks.getBookmarks;
const mockGetProgress = storageMocks.getProgress;
const mockGetReaderPreferences = storageMocks.getReaderPreferences;
const mockSaveReaderPreferences = storageMocks.saveReaderPreferences;
const audioMocks = jest.requireMock('@/services/quranAudio')
  .__mocks as MockedAudio;
const mockStream = audioMocks.stream;
const mockIsAudioDownloaded = audioMocks.isAudioDownloaded;
const renderers = new Set<ReactTestRenderer.ReactTestRenderer>();

import { clearQuranCache, getSurahText } from '@/services/quranCache';
import { QuranReader } from '@/components/QuranReader';

const summary: SurahSummary = {
  number: 1,
  name: 'الفاتحة',
  englishName: 'Al-Faatiha',
  englishNameTranslation: 'The Opening',
  revelationType: 'Meccan',
  numberOfAyahs: 1,
};

const arabicAyah: QuranAyah = {
  number: 1,
  text: 'بِسْمِ اللَّهِ الرَّحْمَنِ الرَّحِيمِ',
  numberInSurah: 1,
  juz: 1,
  manzil: 1,
  page: 1,
  ruku: 1,
  hizbQuarter: 1,
  sajda: false,
};

const translationAyah: QuranAyah = {
  ...arabicAyah,
  text: 'In the name of Allah, the Entirely Merciful, the Especially Merciful.',
};

const audioAyah: QuranAyah = {
  ...arabicAyah,
  text: '',
  audio: 'https://audio.example.test/alafasy/1.mp3',
};

const arabicDetail: SurahDetail = { ...summary, ayahs: [arabicAyah] };
const translationDetail: SurahDetail = {
  ...summary,
  ayahs: [translationAyah],
};
const audioDetail: SurahDetail = { ...summary, ayahs: [audioAyah] };

const translationEdition: QuranEdition = {
  identifier: 'en.sahih',
  language: 'en',
  name: 'Saheeh International',
  englishName: 'Saheeh International',
  format: 'text',
  type: 'translation',
  direction: 'ltr',
};

const reciterEdition: QuranEdition = {
  identifier: 'ar.alafasy',
  language: 'ar',
  name: 'Alafasy',
  englishName: 'Mishary Rashid Alafasy',
  format: 'audio',
  type: 'versebyverse',
  direction: 'rtl',
};

async function flushMicrotasks(): Promise<void> {
  for (let index = 0; index < 5; index += 1) await Promise.resolve();
}

function findByAccessibilityLabel(
  renderer: ReactTestRenderer.ReactTestRenderer,
  label: string,
): ReactTestRenderer.ReactTestInstance {
  const match = renderer.root.findAll(
    node => node.props.accessibilityLabel === label,
  )[0];
  if (!match)
    throw new Error(`No control found for accessibility label: ${label}`);
  return match;
}

function expectText(
  renderer: ReactTestRenderer.ReactTestRenderer,
  text: string,
): void {
  expect(
    renderer.root.findAll(node => node.props.children === text),
  ).not.toHaveLength(0);
}

async function renderReader(): Promise<ReactTestRenderer.ReactTestRenderer> {
  let renderer!: ReactTestRenderer.ReactTestRenderer;
  await ReactTestRenderer.act(async () => {
    renderer = ReactTestRenderer.create(
      <QuranReader visible onClose={jest.fn()} />,
    );
    await flushMicrotasks();
  });
  renderers.add(renderer);
  return renderer;
}

async function press(
  renderer: ReactTestRenderer.ReactTestRenderer,
  label: string,
): Promise<void> {
  const control = findByAccessibilityLabel(renderer, label);
  await ReactTestRenderer.act(async () => {
    control.props.onPress();
    await flushMicrotasks();
  });
}

async function changeText(
  renderer: ReactTestRenderer.ReactTestRenderer,
  label: string,
  value: string,
): Promise<void> {
  const input = findByAccessibilityLabel(renderer, label);
  await ReactTestRenderer.act(async () => {
    input.props.onChangeText(value);
    await flushMicrotasks();
  });
}

async function openFirstSurah(): Promise<ReactTestRenderer.ReactTestRenderer> {
  const renderer = await renderReader();
  await press(renderer, 'Open Al-Faatiha, 1 ayahs');
  return renderer;
}

afterEach(async () => {
  await ReactTestRenderer.act(async () => {
    for (const renderer of renderers) renderer.unmount();
    renderers.clear();
    await flushMicrotasks();
  });
});

beforeEach(() => {
  jest.clearAllMocks();
  jest.requireMock('react-native-fs').files.clear();

  mockStream.mockResolvedValue(undefined);
  mockIsAudioDownloaded.mockResolvedValue(false);
  mockGetSurahs.mockResolvedValue({ data: [summary] });
  mockGetTranslationEditions.mockResolvedValue({ data: [translationEdition] });
  mockGetVerseByVerseReciters.mockResolvedValue({ data: [reciterEdition] });
  mockGetBookmarks.mockResolvedValue([]);
  mockGetProgress.mockResolvedValue(null);
  mockGetReaderPreferences.mockResolvedValue(DEFAULT_QURAN_READER_PREFERENCES);
  mockSaveReaderPreferences.mockImplementation(
    async preferences => preferences,
  );
  mockToggleBookmark.mockResolvedValue([]);
  mockGetSurah.mockImplementation(
    (_number: number, edition = 'quran-uthmani') =>
      Promise.resolve({
        data:
          edition === 'quran-uthmani'
            ? arabicDetail
            : edition === 'en.sahih'
            ? translationDetail
            : audioDetail,
      }),
  );
  mockSearchRelated.mockResolvedValue({ data: { matches: [] } });
});

describe('QuranReader', () => {
  // On a cold Jest run, the first render also loads React Native's lazy modules.
  test('renders surahs and opens a surah with Arabic and translation text', async () => {
    const renderer = await renderReader();

    expectText(renderer, 'Al-Faatiha');
    expectText(renderer, 'The Opening');

    await press(renderer, 'Open Al-Faatiha, 1 ayahs');

    expectText(renderer, arabicAyah.text);
    expectText(renderer, translationAyah.text);
  }, 30_000);

  test('reopens saved Arabic and translation after an offline restart', async () => {
    const online = await openFirstSurah();
    await ReactTestRenderer.act(async () => online.unmount());
    renderers.delete(online);
    for (const request of [
      mockGetSurahs,
      mockGetTranslationEditions,
      mockGetVerseByVerseReciters,
      mockGetSurah,
    ]) {
      request.mockRejectedValue(new Error('Offline'));
    }

    const offline = await openFirstSurah();
    expectText(offline, arabicAyah.text);
    expectText(offline, translationAyah.text);
    await press(offline, 'Open Reading settings');
    await press(offline, 'Clear cached Quran text');
    expectText(offline, 'Cached Quran text cleared.');
    expect(jest.requireMock('react-native-fs').files.size).toBe(0);
    expect(mockToggleBookmark).not.toHaveBeenCalled();
  });

  test('requests the preferred Indonesian edition, falling back to English if absent', async () => {
    const indonesian = {
      ...translationEdition,
      language: 'id',
      identifier: 'id.indonesian',
    };
    mockGetReaderPreferences.mockResolvedValue({
      ...DEFAULT_QURAN_READER_PREFERENCES,
      translationEditionId: indonesian.identifier,
      translationLanguage: 'id',
    });
    mockGetTranslationEditions.mockResolvedValueOnce({
      data: [translationEdition, indonesian],
    });
    await openFirstSurah();
    expect(mockGetSurah).toHaveBeenCalledWith(1, 'id.indonesian');

    mockGetSurah.mockClear();
    await openFirstSurah();
    expect(mockGetSurah).toHaveBeenCalledWith(1, 'en.sahih');
  });

  test('searches related translation terms and labels their scope', async () => {
    const searchMatch = {
      number: 96,
      text: 'You will find them the greediest of people for life.',
      edition: { ...translationEdition },
      surah: summary,
      numberInSurah: 1,
    };
    mockSearchRelated.mockResolvedValue({ data: { matches: [searchMatch] } });
    const renderer = await renderReader();

    const searchField = findByAccessibilityLabel(
      renderer,
      'Quran translation search field',
    );
    expect(searchField.props.maxLength).toBe(120);
    await changeText(renderer, 'Quran translation search field', 'greed');
    await press(renderer, 'Search selected Quran translation');

    expect(mockSearchRelated).toHaveBeenCalledWith('greed', 'en.sahih');
    expectText(renderer, searchMatch.text);
    expect(
      findByAccessibilityLabel(
        renderer,
        'Related translation matches in Saheeh International. This is not a curated subject index.',
      ),
    ).toBeDefined();
  });

  test('cancels a pending search when the query is cleared', async () => {
    let resolveSearch!: (value: { data: { matches: [] } }) => void;
    mockSearchRelated.mockImplementation(
      () =>
        new Promise(resolve => {
          resolveSearch = resolve;
        }),
    );
    const renderer = await renderReader();

    await changeText(renderer, 'Quran translation search field', 'greed');
    await press(renderer, 'Search selected Quran translation');
    expectText(renderer, 'Searching Quran…');

    await changeText(renderer, 'Quran translation search field', '');
    expect(
      renderer.root.findAll(node => node.props.children === 'Searching Quran…'),
    ).toHaveLength(0);

    await ReactTestRenderer.act(async () => {
      resolveSearch({ data: { matches: [] } });
      await flushMicrotasks();
    });
    expect(
      renderer.root.findAll(node => node.props.children === 'Searching Quran…'),
    ).toHaveLength(0);
  });

  test('shows a synchronous search validation error without leaving a spinner', async () => {
    mockSearchRelated.mockImplementation(() => {
      throw new Error('Quran search must contain 1 to 120 characters');
    });
    const renderer = await renderReader();

    await changeText(renderer, 'Quran translation search field', 'greed');
    await press(renderer, 'Search selected Quran translation');

    expectText(renderer, 'Quran search must contain 1 to 120 characters');
    expect(
      renderer.root.findAll(node => node.props.children === 'Searching Quran…'),
    ).toHaveLength(0);
  });

  test('opens accessible Reading settings and persists an Arabic font adjustment', async () => {
    const renderer = await renderReader();
    const settingsButton = findByAccessibilityLabel(
      renderer,
      'Open Reading settings',
    );

    expect(settingsButton.props.accessibilityHint).toContain('text size');
    await press(renderer, 'Open Reading settings');
    await press(renderer, 'Increase Arabic font size');

    expect(
      findByAccessibilityLabel(renderer, 'Arabic font size 24'),
    ).toBeDefined();
    expect(mockSaveReaderPreferences).toHaveBeenCalledWith({
      ...DEFAULT_QURAN_READER_PREFERENCES,
      arabicFontSize: 24,
    });
  });

  test('bookmarks the selected ayah with surah and ayah metadata', async () => {
    const renderer = await openFirstSurah();

    await press(renderer, 'Bookmark ayah 1');

    expect(mockToggleBookmark).toHaveBeenCalledTimes(1);
    expect(mockToggleBookmark).toHaveBeenCalledWith({
      surahNumber: 1,
      ayahNumber: 1,
      surahName: 'Al-Faatiha',
      ayahText: arabicAyah.text,
      createdAt: expect.any(Number),
    });
  });

  test('rehydrates downloaded ayah state when opening a surah', async () => {
    mockIsAudioDownloaded.mockResolvedValue(true);

    const renderer = await openFirstSurah();

    expectText(renderer, '✓');
    expect(mockIsAudioDownloaded).toHaveBeenCalledWith({
      editionId: 'ar.alafasy',
      reciterName: 'Mishary Rashid Alafasy',
      audioUrl: audioAyah.audio,
      ayahNumber: 1,
    });
  });

  test('plays the selected ayah through the reciter audio URL', async () => {
    const renderer = await openFirstSurah();

    await press(renderer, 'Play ayah 1');

    expect(mockStream).toHaveBeenCalledTimes(1);
    expect(mockStream).toHaveBeenCalledWith(
      {
        editionId: 'ar.alafasy',
        reciterName: 'Mishary Rashid Alafasy',
        audioUrl: audioAyah.audio,
        ayahNumber: 1,
      },
      expect.any(Function),
    );
  });
});

describe('Quran text cache', () => {
  test('evicts the least recently read text, keeping the catalogue and recent hits', async () => {
    const files: Map<string, string> =
      jest.requireMock('react-native-fs').files;
    const dir = '/cache/duavara-quran-v1';
    files.set(`${dir}/surahs`, '[]');
    mockGetSurah.mockImplementation(async (number: number) => ({
      data: { ...arabicDetail, number },
    }));
    for (let number = 1; number <= 50; number++) await getSurahText(number);
    mockGetSurah.mockRejectedValueOnce(new Error('Offline'));
    await expect(getSurahText(1)).resolves.toEqual(arabicDetail);
    await getSurahText(51);
    expect(files.size).toBe(51);
    expect(files.has(`${dir}/surahs`)).toBe(true);
    expect(files.has(`${dir}/text-1-quran-uthmani`)).toBe(true);
    expect(files.has(`${dir}/text-2-quran-uthmani`)).toBe(false);
  });

  test('rejects corrupt, incomplete or mismatched text on a network failure', async () => {
    const files: Map<string, string> =
      jest.requireMock('react-native-fs').files;
    mockGetSurah.mockRejectedValue(new Error('Offline'));
    for (const raw of [
      'bad json',
      JSON.stringify({ ...arabicDetail, ayahs: [] }),
      JSON.stringify({ ...arabicDetail, number: 2 }),
      JSON.stringify({ ...translationDetail, edition: translationEdition }),
    ]) {
      files.set('/cache/duavara-quran-v1/text-1-quran-uthmani', raw);
      await expect(getSurahText(1)).rejects.toThrow('Offline');
    }
  });

  test('clearing while a request is pending prevents it refilling the cache', async () => {
    const request = getSurahText(1);
    await clearQuranCache();
    await expect(request).resolves.toEqual(arabicDetail);
    expect(jest.requireMock('react-native-fs').files.size).toBe(0);
  });
});
