const fs = require('node:fs');
const path = require('node:path');

const cistParserService = require(
  '../src/services/cistParserService'
);

const filePath = path.resolve(
  __dirname,
  '../test-data/TimeTable_17_11_2026.xls'
);

try {
  if (!fs.existsSync(filePath)) {
    throw new Error(
      `Файл розкладу не знайдено: ${filePath}`
    );
  }

  const buffer = fs.readFileSync(filePath);
  const result = cistParserService.parse(buffer);

  console.log('\n=== РЕЗУЛЬТАТ ІМПОРТУ CIST ===');
  console.log(`Знайдено занять: ${result.total}`);

  const byType = {};

  for (const lesson of result.lessons) {
    const type = lesson.originalType;

    byType[type] = (byType[type] || 0) + 1;
  }

  console.log('\n=== ЗАНЯТТЯ ЗА ТИПАМИ ===');

  console.table(
    Object.entries(byType).map(([type, count]) => ({
      Тип: type,
      Кількість: count,
    }))
  );

  const bySubject = {};

  for (const lesson of result.lessons) {
    const subject = lesson.subjectName;

    if (!bySubject[subject]) {
      bySubject[subject] = {
        laboratory: 0,
        practical: 0,
        other: 0,
        total: 0,
      };
    }

    const item = bySubject[subject];

    item[lesson.lessonType] += 1;
    item.total += 1;
  }

  console.log('\n=== ЗАНЯТТЯ ЗА ДИСЦИПЛІНАМИ ===');

  console.table(
    Object.entries(bySubject).map(([name, stats]) => ({
      Дисципліна: name,
      Лабораторні: stats.laboratory,
      Практичні: stats.practical,
      Інші: stats.other,
      Усього: stats.total,
    }))
  );

  const duplicates = new Set();
  const duplicateEntries = [];

  for (const lesson of result.lessons) {
    const key = [
      lesson.groupName,
      lesson.lessonDate,
      lesson.startTime,
      lesson.endTime,
      lesson.subjectName,
      lesson.originalType,
    ].join('|');

    if (duplicates.has(key)) {
      duplicateEntries.push(lesson);
    }

    duplicates.add(key);
  }

  console.log('\n=== ПЕРЕВІРКА ДУБЛІКАТІВ ===');
  console.log(
    `Знайдено дублікатів: ${duplicateEntries.length}`
  );

  const outputPath = path.resolve(
    __dirname,
    '../test-data/cist-preview.json'
  );

  fs.writeFileSync(
    outputPath,
    JSON.stringify(result, null, 2),
    'utf8'
  );

  console.log(
    `\nРезультат збережено: ${outputPath}`
  );
} catch (error) {
  console.error(
    '\nПомилка обробки CIST:',
    error.message
  );

  process.exitCode = 1;
}
