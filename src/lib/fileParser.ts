import ExcelJS from 'exceljs';
import { TextList, generateId, truncateFileName } from './mergerTypes';

export async function parseFile(file: File): Promise<TextList> {
  const extension = file.name.split('.').pop()?.toLowerCase();
  let lines: string[] = [];

  if (extension === 'xlsx' || extension === 'xls') {
    lines = await parseExcelFile(file);
  } else if (extension === 'csv') {
    lines = await parseCsvFile(file);
  } else {
    lines = await parseTextFile(file);
  }

  return {
    id: generateId(),
    name: file.name,
    displayName: truncateFileName(file.name),
    lines: lines.filter(line => line.trim() !== ''),
    timeInterval: 1,
  };
}

async function parseExcelFile(file: File): Promise<string[]> {
  const arrayBuffer = await file.arrayBuffer();
  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.load(arrayBuffer);
  
  const firstSheet = workbook.worksheets[0];
  if (!firstSheet) {
    return [];
  }
  
  const lines: string[] = [];
  firstSheet.eachRow((row) => {
    const cellValue = row.getCell(1).value;
    if (cellValue !== null && cellValue !== undefined) {
      lines.push(String(cellValue));
    }
  });
  
  return lines;
}

async function parseCsvFile(file: File): Promise<string[]> {
  const text = await file.text();
  return text.split('\n').map(line => line.split(',')[0]?.trim() ?? '');
}

async function parseTextFile(file: File): Promise<string[]> {
  const text = await file.text();
  return text.split('\n').map(line => line.trim());
}

export async function exportToExcel(lines: string[], filename: string = 'merged-list.xlsx'): Promise<void> {
  const workbook = new ExcelJS.Workbook();
  const worksheet = workbook.addWorksheet('Merged List');
  
  lines.forEach((line) => {
    worksheet.addRow([line]);
  });
  
  const buffer = await workbook.xlsx.writeBuffer();
  const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function exportToText(lines: string[], filename: string = 'merged-list.txt'): void {
  const content = lines.join('\n');
  const blob = new Blob([content], { type: 'text/plain' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
