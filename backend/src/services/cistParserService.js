
const { XMLParser, XMLValidator } = require('fast-xml-parser');

const LESSON_TYPES = {
  'Лб': 'laboratory',
  'Пз': 'practical',
  'КР': 'other',
  'Зал': 'other',
  'Ісп': 'other',
  'Екз': 'other',
};

const MAX_FILE_SIZE = 5 * 1024 * 1024;

const asArray = (value) => {
  if (value == null) return [];
  return Array.isArray(value) ? value : [value];
};

const getText = (value) => {
  if (value == null) return '';

  if (typeof value === 'object') {
    return String(value['#text'] ?? '').trim();
  }

  return String(value).trim();
};

const convertDate = (value) => {
  const match = String(value).match(
    /^(\d{2})\.(\d{2})\.(\d{4})$/
  );

  if (!match) return null;

  const [, day, month, year] = match;
  const result = `${year}-${month}-${day}`;

  const date = new Date(`${result}T00:00:00Z`);

  if (
    Number.isNaN(date.getTime()) ||
    date.toISOString().slice(0, 10) !== result
  ) {
    return null;
  }

  return result;
};

// Convert Excel row cells into correctly positioned columns.
// Handles ss:Index and ss:MergeAcross.
const getCells = (row) => {
  const cells = [];
  let column = 0;

  for (const cell of asArray(row.Cell)) {
    const index = Number(cell['@_Index']);

    if (Number.isInteger(index) && index > 0) {
      column = index - 1;
    }

    cells[column] = getText(cell.Data);

    const mergeAcross = Number(
      cell['@_MergeAcross'] ?? 0
    );

    column += 1 + (
      Number.isInteger(mergeAcross) && mergeAcross > 0
        ? mergeAcross
        : 0
    );
  }

  return cells;
};

class CistParserService {
  parse(buffer) {
    if (!Buffer.isBuffer(buffer)) {
      throw new Error('Необхідно передати файл');
    }

    if (buffer.length > MAX_FILE_SIZE) {
      throw new Error('Файл перевищує 5 МБ');
    }

    // CIST exports Excel XML in Windows-1251.
    const xml = new TextDecoder('windows-1251', {
      fatal: true,
    }).decode(buffer);

    if (!xml.trimStart().startsWith('<?xml')) {
      throw new Error('Файл не має очікуваного XML-формату');
    }

    if (/<!DOCTYPE|<!ENTITY/i.test(xml)) {
      throw new Error('XML-декларації DTD та ENTITY заборонені');
    }

    const validation = XMLValidator.validate(xml);

    if (validation !== true) {
      throw new Error('Некоректний XML-файл');
    }

    const parser = new XMLParser({
      ignoreAttributes: false,
      removeNSPrefix: true,
      trimValues: true,
      parseTagValue: false,
      parseAttributeValue: false,
      processEntities: false,
    });

    const workbook = parser.parse(xml).Workbook;

    if (!workbook) {
      throw new Error('Не знайдено Excel Workbook');
    }

    const worksheets = asArray(workbook.Worksheet);

    if (worksheets.length === 0) {
      throw new Error('У файлі немає аркушів');
    }

    const lessons = [];
    const seen = new Set();

    for (const worksheet of worksheets) {
      const groupName =
        worksheet['@_Name'] || 'Невідома група';

      const rows = asArray(worksheet.Table?.Row);
      let dates = [];

      for (const row of rows) {
        const cells = getCells(row);
        const first = cells[0] || '';
        const timeText = cells[1] || '';

        // Row containing weekday and dates.
        if (
          /^(понеділок|вівторок|середа|четвер|п'ятниця|п’ятниця|субота|неділя)$/i
            .test(first)
        ) {
          dates = cells.map(convertDate);
          continue;
        }

        // Lesson row: lesson number, time, subjects.
        if (!/^\d+$/.test(first)) {
          continue;
        }

        const times = timeText.match(/\d{2}:\d{2}/g);

        if (!times || times.length !== 2) {
          continue;
        }

        const [startTime, endTime] = times;

        for (let column = 2; column < cells.length; column++) {
          const lessonDate = dates[column];

          if (!lessonDate) continue;

          const content = cells[column] || '';

          if (!content.trim()) continue;

          const lines = content
            .split(/\n+/)
            .map((line) => line.trim())
            .filter(Boolean);

          for (const line of lines) {
            const match = line.match(
              /^\*?(.+?)\s+(Лб|Пз|КР|Зал|Ісп|Екз|Лк)(?=\s|$)/i
            );

            if (!match) continue;

            const subjectName = match[1].trim();
            const typeCode = match[2];

            // Skip lectures.
            if (typeCode === 'Лк') continue;

            const lessonType = LESSON_TYPES[typeCode];

            if (!lessonType) continue;

            const key = [
              groupName,
              lessonDate,
              startTime,
              endTime,
              subjectName,
              typeCode,
            ].join('|');

            if (seen.has(key)) continue;
            seen.add(key);

            lessons.push({
              groupName,
              subjectName,
              title: `${subjectName} ${typeCode}`,
              lessonDate,
              startTime,
              endTime,
              lessonType,
              originalType: typeCode,
              location: /\bDL\b/i.test(line)
                ? 'Онлайн'
                : null,
            });
          }
        }
      }
    }

    lessons.sort((a, b) =>
      a.lessonDate.localeCompare(b.lessonDate) ||
      a.startTime.localeCompare(b.startTime)
    );

    return {
      total: lessons.length,
      lessons,
    };
  }
}

module.exports = new CistParserService();
