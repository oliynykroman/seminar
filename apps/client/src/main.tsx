import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './style.css';

function App() {
  return (
    <main>
      <p className="eyebrow">Навчальні матеріали</p>
      <h1>Seminar</h1>
      <p>Ваші шпаргалки в одному місці.</p>
      <section aria-labelledby="status-heading">
        <h2 id="status-heading">Початок роботи</h2>
        <p>Основу застосунку підготовлено. Каталог матеріалів з’явиться в наступному оновленні.</p>
      </section>
    </main>
  );
}

createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>);
