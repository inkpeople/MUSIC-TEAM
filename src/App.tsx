import { useMemo, useState } from 'react';

type Tab = 'Главная' | 'Музыка' | 'Календарь' | 'Чат' | 'ИИ Музыкант';
const tabs: { label: Tab; icon: string }[] = [
  { label: 'Главная', icon: '⌂' },
  { label: 'Музыка', icon: '♫' },
  { label: 'Календарь', icon: '▦' },
  { label: 'Чат', icon: '◌' },
  { label: 'ИИ Музыкант', icon: '✳' },
];

function App() {
  const [tab, setTab] = useState<Tab>('Главная');
  const [group, setGroup] = useState('Северный Ветер');
  const [showAll, setShowAll] = useState(false);
  const [notice, setNotice] = useState('');

  const greeting = useMemo(() => {
    const hour = new Date().getHours();
    return hour < 12 ? 'Доброе утро' : hour < 18 ? 'Добрый день' : 'Добрый вечер';
  }, []);

  const action = (message: string) => {
    setNotice(message);
    window.setTimeout(() => setNotice(''), 3200);
  };

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="brand-lockup">
          <div className="brand-mark">M<span>·</span></div>
          <div><div className="brand-name">MUSIC TEAM</div><div className="brand-caption">ТВОЯ МУЗЫКА. ТВОЯ КОМАНДА.</div></div>
        </div>
        <button className="icon-button notification" aria-label="Уведомления" onClick={() => action('Уведомления появятся после подключения аккаунта.')}>♧<i /></button>
      </header>

      <main className="main-content">
        <section className="welcome-row">
          <div><p className="eyebrow">{greeting}</p><h1>Творчество начинается <span>здесь.</span></h1><p className="muted">Всё, что нужно вашей группе — в одном пространстве.</p></div>
          <div className="sound-orb" aria-hidden="true"><span>♫</span><i /><b /></div>
        </section>

        <section className="section-block">
          <div className="section-heading"><div><p className="eyebrow">ВАШЕ ПРОСТРАНСТВО</p><h2>Мои коллективы</h2></div><button className="text-button" onClick={() => action('Создание коллектива подключим на следующем этапе.')}>＋ Создать</button></div>
          <div className="group-switcher">
            <button className={group === 'Северный Ветер' ? 'group-card active' : 'group-card'} onClick={() => setGroup('Северный Ветер')}>
              <div className="group-art art-purple"><span>СВ</span><i>♫</i></div><div className="group-info"><strong>Северный Ветер</strong><small>5 участников · Рок</small><em className="online-dot">● Активный коллектив</em></div><span className="chevron">›</span>
            </button>
            <button className={group === 'Акустика' ? 'group-card active' : 'group-card'} onClick={() => setGroup('Акустика')}>
              <div className="group-art art-green"><span>А</span><i>♪</i></div><div className="group-info"><strong>Акустика</strong><small>3 участника · Акустика</small><em className="online-dot">● Активный коллектив</em></div><span className="chevron">›</span>
            </button>
          </div>
        </section>

        <section className="section-block">
          <div className="section-heading"><div><p className="eyebrow">БЛИЖАЙШЕЕ СОБЫТИЕ</p><h2>Следующая репетиция</h2></div><span className="status-pill">Запланирована</span></div>
          <div className="rehearsal-card">
            <div className="date-tile"><strong>24</strong><span>НОЯ</span></div>
            <div className="rehearsal-details"><strong>Репетиция — {group}</strong><p>Вторник · 19:00–22:00</p><p className="muted">Репетиционная база · Большой зал</p><div className="attendees"><span className="avatar a1">В</span><span className="avatar a2">А</span><span className="avatar a3">М</span><span className="avatar a4">Д</span><small>4 из 5 ответили</small></div></div>
            <button className="arrow-button" onClick={() => setTab('Календарь')}>›</button>
          </div>
        </section>

        <section className="ai-card">
          <div className="ai-top"><div className="ai-icon">✳</div><span className="ai-label">ВАШ МУЗЫКАЛЬНЫЙ ЭКСПЕРТ</span><span className="ai-live"><i /> НА СТАРТЕ</span></div>
          <h2>ИИ МУЗЫКАНТ</h2>
          <p>Анализирует звучание, помогает исправлять ошибки и развивать ваш коллектив.</p>
          <div className="ai-features"><span>♫ Анализ аудио</span><span>◷ Ритм и темп</span><span>↗ Рост группы</span></div>
          <button className="primary-button" onClick={() => setTab('ИИ Музыкант')}>Открыть ИИ МУЗЫКАНТА <span>→</span></button>
        </section>

        <section className="section-block activity-section">
          <div className="section-heading"><div><p className="eyebrow">НЕ ТЕРЯЙТЕ РИТМ</p><h2>Активность группы</h2></div><button className="text-button" onClick={() => setShowAll(!showAll)}>{showAll ? 'Свернуть' : 'Вся активность'}</button></div>
          <div className="activity-list">
            <div className="activity-item"><span className="activity-icon purple">♫</span><div><strong>Новая версия композиции</strong><p>«На краю» · демо v2 загружено</p></div><time>10:42</time></div>
            <div className="activity-item"><span className="activity-icon green">✓</span><div><strong>Задание выполнено</strong><p>Вокальная партия · Анна</p></div><time>Вчера</time></div>
            {showAll && <div className="activity-item"><span className="activity-icon red">★</span><div><strong>Добавлена цель коллектива</strong><p>Подготовить 10 песен к выступлению</p></div><time>20 ноя</time></div>}
          </div>
        </section>

        {tab !== 'Главная' && <section className="module-panel">
          <p className="eyebrow">РАЗДЕЛ ПРИЛОЖЕНИЯ</p><h2>{tab}</h2>
          {tab === 'ИИ Музыкант' ? <><p className="muted">Запись с микрофона телефона, загрузка аудио и разбор исполнения будут доступны после подключения аудиомодуля и серверного анализа.</p><div className="module-actions"><button className="primary-button" onClick={() => action('Запись станет доступна после подключения аудиомодуля.')}>● Записать репетицию</button><button className="secondary-button" onClick={() => action('Загрузка аудио появится после подключения хранилища.')}>↑ Загрузить аудио</button></div></> : <p className="muted">Раздел подготовлен. Рабочие данные и синхронизация будут подключены на следующих этапах разработки.</p>}
        </section>}
      </main>

      {notice && <div className="toast" role="status">{notice}</div>}

      <nav className="bottom-nav" aria-label="Основная навигация">
        {tabs.map(item => <button key={item.label} className={tab === item.label ? 'nav-item selected' : 'nav-item'} onClick={() => setTab(item.label)}><span className="nav-icon">{item.icon}</span><small>{item.label}</small></button>)}
      </nav>
    </div>
  );
}

export default App;
