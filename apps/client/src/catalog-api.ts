import { categoriesResponseSchema, cheatsheetSchema } from '@seminar/shared';

let snapshot: Promise<{ categories: ReturnType<typeof categoriesResponseSchema.parse>['categories']; cheatsheets: ReturnType<typeof cheatsheetSchema.parse>[] }> | undefined;

async function loadSnapshot(signal: AbortSignal) {
  // Do not share a caller's AbortSignal: another view may still need this request.
  snapshot ??= fetch(`${import.meta.env.BASE_URL}catalog.json`)
    .then(async (response) => {
      if (!response.ok) throw new Error('Не вдалося завантажити каталог.');
      const value: unknown = await response.json();
      const categories = categoriesResponseSchema.parse(value).categories;
      if (typeof value !== 'object' || value === null || !('cheatsheets' in value) || !Array.isArray(value.cheatsheets)) {
        throw new Error('Некоректний формат каталогу.');
      }
      return { categories, cheatsheets: value.cheatsheets.map((sheet: unknown) => cheatsheetSchema.parse(sheet)) };
    })
    .catch((error: unknown) => { snapshot = undefined; throw error; });
  const data = await snapshot;
  signal.throwIfAborted();
  return data;
}

export async function fetchCatalogResource(url: string, signal: AbortSignal): Promise<Response> {
  if (import.meta.env.MODE !== 'pages') return fetch(url, { signal });
  const data = await loadSnapshot(signal);
  const request = new URL(url, window.location.origin);
  if (request.pathname === '/api/categories') return Response.json({ categories: data.categories });
  if (request.pathname === '/api/cheatsheets') {
    const query = (request.searchParams.get('q') ?? '').trim().toLocaleLowerCase('uk-UA');
    const category = request.searchParams.get('category');
    const cheatsheets = data.cheatsheets
      .filter((sheet) => !category || sheet.categorySlug === category)
      .filter((sheet) => !query || `${sheet.title} ${sheet.summary} ${sheet.content}`.toLocaleLowerCase('uk-UA').includes(query))
      .map(({ content: _content, ...sheet }) => sheet);
    return Response.json({ cheatsheets });
  }
  const prefix = '/api/cheatsheets/';
  if (request.pathname.startsWith(prefix)) {
    const slug = decodeURIComponent(request.pathname.slice(prefix.length));
    const cheatsheet = data.cheatsheets.find((sheet) => sheet.slug === slug);
    if (cheatsheet) return Response.json({ cheatsheet });
  }
  return Response.json({ error: 'Матеріал не знайдено.' }, { status: 404 });
}
