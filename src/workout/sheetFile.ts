import * as DocumentPicker from 'expo-document-picker';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { Platform } from 'react-native';
import { rowsToWorkouts, TEMPLATE_HELP, TEMPLATE_ROWS, type Row, type SheetImport } from './sheet';

const XLSX_MIME = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
const TYPES = [
  XLSX_MIME,
  'application/vnd.ms-excel',
  'text/csv',
  'text/comma-separated-values',
  'application/csv',
];
const TEMPLATE = 'fitloot-workouts.xlsx';
/** Bigger files are almost certainly not a workout plan. */
const MAX_BYTES = 5 * 1024 * 1024;

/** SheetJS is large, so it loads only when someone imports or asks for the template. */
const sheetjs = () => import('xlsx');

/** Lets the user pick an Excel or CSV file and reads every sheet that has a Block column. */
export async function pickWorkoutSheet(): Promise<SheetImport | null> {
  const picked = await DocumentPicker.getDocumentAsync({
    type: TYPES,
    copyToCacheDirectory: true,
    multiple: false,
  });
  if (picked.canceled) return null;
  const asset = picked.assets[0];
  if (asset.size && asset.size > MAX_BYTES) throw new Error('That file is too large to import.');
  const bytes = asset.file
    ? new Uint8Array(await asset.file.arrayBuffer())
    : await new File(asset.uri).bytes();

  const XLSX = await sheetjs();
  const book = XLSX.read(bytes, { type: 'array' });
  const result: SheetImport = { workouts: [], problems: [] };
  const fileName = asset.name.replace(/\.[^.]+$/, '') || 'Imported workout';
  for (const sheetName of book.SheetNames) {
    const rows = XLSX.utils.sheet_to_json<Row>(book.Sheets[sheetName], {
      defval: '',
      raw: false,
    });
    const headers = Object.keys(rows[0] ?? {}).map((h) => h.toLowerCase().replace(/[^a-z]/g, ''));
    // Help sheets and other tabs without a Block/Type column are skipped quietly.
    if (!headers.some((h) => ['block', 'type', 'blocktype'].includes(h))) continue;
    const name = book.SheetNames.length === 1 ? fileName : sheetName;
    const part = rowsToWorkouts(rows, name);
    result.workouts.push(...part.workouts);
    result.problems.push(...part.problems);
  }
  return result;
}

/** Saves (web) or shares (phones) an example workbook showing the import format. */
export async function shareTemplate() {
  const XLSX = await sheetjs();
  const book = XLSX.utils.book_new();
  const workouts = XLSX.utils.aoa_to_sheet(TEMPLATE_ROWS);
  workouts['!cols'] = TEMPLATE_ROWS[0].map((_, i) => ({ wch: i < 3 ? 14 : 9 }));
  XLSX.utils.book_append_sheet(book, workouts, 'Workouts');
  const help = XLSX.utils.aoa_to_sheet(TEMPLATE_HELP);
  help['!cols'] = [{ wch: 20 }, { wch: 80 }];
  XLSX.utils.book_append_sheet(book, help, 'Help');
  if (Platform.OS === 'web') {
    XLSX.writeFile(book, TEMPLATE);
    return;
  }
  const data = XLSX.write(book, { type: 'array', bookType: 'xlsx' }) as ArrayBuffer;
  const file = new File(Paths.cache, TEMPLATE);
  if (file.exists) file.delete();
  file.create();
  file.write(new Uint8Array(data));
  await Sharing.shareAsync(file.uri, {
    mimeType: XLSX_MIME,
    UTI: 'org.openxmlformats.spreadsheetml.sheet',
    dialogTitle: 'FitLoot workout template',
  });
}
