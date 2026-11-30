import { readConfig } from './config.js';
import { openDatabase } from './db/index.js';

const database = openDatabase(readConfig().databasePath);
const categories = [
  { slug: 'programming', name: 'Програмування' },
  { slug: 'databases', name: 'Бази даних' },
  { slug: 'tools', name: 'Інструменти' },
];
const sheets = [
  {
    category: 'programming', slug: 'typescript-basics', title: 'TypeScript: основи типів',
    summary: 'Типи, інтерфейси та звуження типів у щоденному коді.', published: true,
    content: `## Базові типи

Позначайте тип там, де він описує контракт функції.

\`\`\`ts
const title: string = 'Seminar';
const count: number = 3;
const published: boolean = true;

interface Note {
  id: number;
  title: string;
}

function label(note: Note): string {
  return note.title;
}
\`\`\`

## Об’єднання та звуження

\`\`\`ts
function format(value: string | number): string {
  return typeof value === 'number' ? value.toFixed(2) : value.trim();
}
\`\`\`

- Використовуйте \`unknown\` для неперевірених зовнішніх даних.
- Перевіряйте відповідь API перед використанням.
- Вмикайте \`strict\` у конфігурації TypeScript.
`,
  },
  {
    category: 'programming', slug: 'javascript-arrays', title: 'JavaScript: робота з масивами',
    summary: 'map, filter і reduce з короткими прикладами.', published: true,
    content: `## Перетворення даних

\`\`\`js
const numbers = [1, 2, 3, 4];
const doubled = numbers.map((number) => number * 2);
const even = numbers.filter((number) => number % 2 === 0);
const total = numbers.reduce((sum, number) => sum + number, 0);
\`\`\`

## Пошук

\`\`\`js
const firstEven = numbers.find((number) => number % 2 === 0);
const hasLarge = numbers.some((number) => number > 10);
const allPositive = numbers.every((number) => number > 0);
\`\`\`

**Пам’ятайте:** \`sort()\` змінює початковий масив. Для копії використовуйте \`toSorted()\`.
`,
  },
  {
    category: 'databases', slug: 'sql-select', title: 'SQL: вибірка та об’єднання',
    summary: 'SELECT, WHERE, JOIN та групування результатів.', published: true,
    content: `## Вибірка опублікованих матеріалів

\`\`\`sql
SELECT title, updated_at
FROM cheatsheets
WHERE published = 1
ORDER BY updated_at DESC;
\`\`\`

## Об’єднання таблиць

\`\`\`sql
SELECT s.title, c.name AS category
FROM cheatsheets AS s
JOIN categories AS c ON c.id = s.category_id;
\`\`\`

## Кількість матеріалів у категорії

\`\`\`sql
SELECT category_id, COUNT(*) AS total
FROM cheatsheets
WHERE published = 1
GROUP BY category_id;
\`\`\`

Передавайте введені користувачем значення через **параметри запиту**, а не конкатенацію SQL.
`,
  },
  {
    category: 'tools', slug: 'git-daily', title: 'Git: щоденні команди',
    summary: 'Робоча гілка, коміти та Pull Request.', published: true,
    content: `## Початок роботи

\`\`\`sh
git switch main
git pull --ff-only
git switch -c feature/my-change
\`\`\`

## Збереження змін

\`\`\`sh
git status
git add path/to/file
git commit -m "feat: describe the change"
git push -u origin feature/my-change
\`\`\`

## Перед злиттям

1. Відкрийте Pull Request.
2. Опишіть зміни та обмеження.
3. Дочекайтеся схвалення власника репозиторію.

Команда \`git diff\` показує незбережені в індексі зміни.
`,
  },
  {
    category: 'programming', slug: 'draft-react-notes', title: 'React: чернетка',
    summary: 'Приклад неопублікованого матеріалу.', published: false,
    content: '## Чернетка\n\nЦей матеріал не повертається публічним API.',
  },
];

try {
  database.sqlite.transaction(() => {
    const insertCategory = database.sqlite.prepare('INSERT INTO categories (name, slug) VALUES (?, ?) ON CONFLICT(slug) DO NOTHING');
    for (const category of categories) insertCategory.run(category.name, category.slug);
    const insertSheet = database.sqlite.prepare(`
      INSERT INTO cheatsheets (category_id, title, slug, summary, content, published, updated_at)
      VALUES ((SELECT id FROM categories WHERE slug = ?), ?, ?, ?, ?, ?, ?)
      ON CONFLICT(slug) DO NOTHING
    `);
    const now = Math.floor(Date.now() / 1000);
    for (const sheet of sheets) {
      insertSheet.run(sheet.category, sheet.title, sheet.slug, sheet.summary, sheet.content, Number(sheet.published), now);
    }
  })();
  console.log('Demo catalog seeded. Existing materials were preserved.');
} finally {
  database.sqlite.close();
}
