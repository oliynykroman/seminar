import { StrictMode, useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import Markdown from 'react-markdown';
import {
  categoriesResponseSchema,
  cheatsheetsResponseSchema,
  cheatsheetResponseSchema,
} from '@seminar/shared';
import { fetchCatalogResource } from './catalog-api';
import './style.css';

type Resource<T> = { key: string; data: T | null; error: string | null };

function useResource<T>(url: string | null, schema: { parse(value: unknown): T }, revision: number) {
  const key = `${url ?? ''}:${revision}`;
  const [result, setResult] = useState<Resource<T>>({ key: '', data: null, error: null });

  useEffect(() => {
    if (!url) return;
    const controller = new AbortController();
    let active = true;
    void fetchCatalogResource(url, controller.signal)
      .then(async (response) => {
        if (!response.ok) {
          throw new Error(response.status === 404
            ? 'Матеріал не знайдено або він ще не опублікований.'
            : 'Не вдалося завантажити матеріали. Спробуйте ще раз.');
        }
        return schema.parse(await response.json());
      })
      .then((data) => {
        if (active) setResult({ key, data, error: null });
      })
      .catch((error: unknown) => {
        if (!active) return;
        const message = error instanceof TypeError
          ? 'Немає зв’язку із сервером. Перевірте підключення й повторіть спробу.'
          : error instanceof Error ? error.message : 'Не вдалося завантажити матеріали.';
        setResult({ key, data: null, error: message });
      });
    return () => { active = false; controller.abort(); };
  }, [url, schema, key]);

  return result.key === key ? result : { key, data: null, error: null };
}

function readSlug() {
  const prefix = '#/cheatsheets/';
  if (!window.location.hash.startsWith(prefix)) return null;
  try { return decodeURIComponent(window.location.hash.slice(prefix.length)); }
  catch { return null; }
}

function App() {
  const [slug, setSlug] = useState(readSlug);
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('');
  const [revision, setRevision] = useState(0);

  useEffect(() => {
    const onHashChange = () => { setSlug(readSlug()); window.scrollTo(0, 0); };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => setQuery(search.trim()), 250);
    return () => window.clearTimeout(timer);
  }, [search]);

  const params = new URLSearchParams();
  if (query) params.set('q', query);
  if (category) params.set('category', category);
  const categories = useResource('/api/categories', categoriesResponseSchema, revision);
  const catalog = useResource(slug === null ? `/api/cheatsheets?${params.toString()}` : null, cheatsheetsResponseSchema, revision);
  const detail = useResource(slug !== null ? `/api/cheatsheets/${encodeURIComponent(slug)}` : null, cheatsheetResponseSchema, revision);
  const retry = () => setRevision((value) => value + 1);
  const sheet = detail.data?.cheatsheet;
  const error = slug !== null ? detail.error : categories.error ?? catalog.error;
  const loading = slug !== null ? !detail.data && !detail.error : !catalog.data && !catalog.error;

  return (
    <main>
      <header className="site-header">
        <a className="brand" href="#" aria-label="Seminar — каталог шпаргалок">Seminar<span>Навчальні шпаргалки</span></a>
        <span className="header-note">Менше пошуків. Більше знань.</span>
      </header>

      {slug === null ? (
        <>
          <div className="intro">
            <p className="eyebrow">Ваша бібліотека знань</p>
            <h1>Потрібне — під рукою.</h1>
            <p>Короткі пояснення, основні формули та приклади для навчання.</p>
          </div>
          <section className="catalog-controls" aria-label="Пошук і фільтри">
            <label className="search-label" htmlFor="catalog-search">Знайти шпаргалку</label>
            <div className="search-field">
              <input id="catalog-search" type="search" placeholder="Назва, тема або ключове слово…" value={search} maxLength={200} onChange={(event) => setSearch(event.target.value)} />
              {search && <button className="clear-search" type="button" onClick={() => setSearch('')}>Очистити</button>}
            </div>
            <div className="categories" aria-label="Категорії">
              <button type="button" aria-pressed={category === ''} onClick={() => setCategory('')}>Усі теми</button>
              {categories.data?.categories.map((item) => (
                <button key={item.id} type="button" aria-pressed={category === item.slug} onClick={() => setCategory(item.slug)}>{item.name}</button>
              ))}
            </div>
          </section>
          <div className="results-heading">
            <h2>{query ? `Результати пошуку «${query}»` : 'Каталог матеріалів'}</h2>
            {catalog.data && <span>{catalog.data.cheatsheets.length} матеріалів</span>}
          </div>
        </>
      ) : <a className="back-link" href="#">← До каталогу</a>}

      <div aria-live="polite" aria-busy={loading}>
        {loading && <p className="status">Завантажуємо {slug !== null ? 'шпаргалку' : 'матеріали'}…</p>}
        {error && <div className="status error" role="alert"><p>{error}</p><button type="button" onClick={retry}>Спробувати знову</button></div>}

        {slug === null && catalog.data && (
          catalog.data.cheatsheets.length > 0 ? (
            <div className="card-grid">
              {catalog.data.cheatsheets.map((item) => (
                <a className="sheet-card" key={item.id} href={`#/cheatsheets/${encodeURIComponent(item.slug)}`}>
                  <span className="category-tag">{item.categoryName}</span>
                  <h3>{item.title}</h3>
                  <p>{item.summary}</p>
                  <span className="read-link">Читати шпаргалку <span aria-hidden="true">↗</span></span>
                </a>
              ))}
            </div>
          ) : <div className="status"><h3>Матеріалів поки немає</h3><p>{query || category ? 'Спробуйте інше слово або оберіть іншу категорію.' : 'Опубліковані шпаргалки з’являться тут.'}</p>{(query || category) && <button type="button" onClick={() => { setSearch(''); setCategory(''); }}>Скинути фільтри</button>}</div>
        )}

        {slug !== null && sheet && (
          <article className="reader">
            <span className="category-tag">{sheet.categoryName}</span>
            <h1>{sheet.title}</h1>
            <p className="reader-summary">{sheet.summary}</p>
            <p className="updated">Оновлено <time dateTime={sheet.updatedAt}>{new Intl.DateTimeFormat('uk-UA', { dateStyle: 'medium' }).format(new Date(sheet.updatedAt))}</time></p>
            <div className="markdown"><Markdown>{sheet.content}</Markdown></div>
          </article>
        )}
      </div>
      <footer>Seminar · Знання, до яких легко повернутися</footer>
    </main>
  );
}

createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>);
