import { useEffect, useRef, useState } from 'react';

type Tab = 'Главная' | 'Музыка' | 'Репетиции' | 'Концерты' | 'Чат' | 'Инструменты' | 'Дневник' | 'Банк идей' | 'Задачи' | 'Цели' | 'Статистика' | 'Участники' | 'Кабинет' | 'ИИ МУЗЫКАНТ';
type Note = { id: string; title: string; body: string; createdAt: string; ownerId?: string };
type Member = { id: string; name: string; role: string; instrument: string; bio: string; joinedAt: string };
type MemberTask = { id: string; title: string; memberId: string; done: boolean; createdAt: string };
type IconName = 'home' | 'music' | 'calendar' | 'mic' | 'chat' | 'tools' | 'note' | 'idea' | 'task' | 'target' | 'chart' | 'users' | 'brain' | 'concert' | 'profile';
function MusicIcon({ name, size = 20 }: { name: IconName; size?: number }) {
  const common = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };
  const paths: Record<IconName, React.ReactNode> = {
    home: <><path d="m3 10 9-7 9 7"/><path d="M5 9v11h14V9M9 20v-6h6v6"/></>,
    music: <><path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/></>,
    calendar: <><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18M8 14h3M8 17h7"/></>,
    mic: <><rect x="9" y="2" width="6" height="13" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v4M8 22h8"/></>,
    chat: <><path d="M20 11.5a7.5 7.5 0 0 1-7.5 7.5H6l-3 2v-9.5A7.5 7.5 0 0 1 10.5 4h2A7.5 7.5 0 0 1 20 11.5Z"/><path d="M8 11h8M8 14h5"/></>,
    tools: <><path d="m14 7 3-3 3 3-3 3"/><path d="m17 7-7 7M5 5l4 4M4 10l6 6M3 21l7-7"/></>,
    note: <><path d="M7 3h10l4 4v14H7z"/><path d="M17 3v5h4M10 12h8M10 16h8"/></>,
    idea: <><path d="M9 18h6M10 22h4M8 14a7 7 0 1 1 8 0c-1 .7-1 2-1 2h-6s0-1.3-1-2Z"/><path d="M12 4v2"/></>,
    task: <><rect x="4" y="4" width="16" height="17" rx="2"/><path d="m8 12 2.5 2.5L16 9M8 7h3"/></>,
    target: <><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/></>,
    chart: <><path d="M4 19V5M4 19h17"/><path d="m7 15 4-4 3 2 6-7"/></>,
    users: <><circle cx="9" cy="8" r="3"/><path d="M3 20v-1a6 6 0 0 1 12 0v1z"/><path d="M16 5a3 3 0 0 1 0 6M18 14a5 5 0 0 1 3 5v1"/></>,
    brain: <><path d="M12 4a4 4 0 0 0-7 3 4 4 0 0 0 0 7 4 4 0 0 0 5 6h2z"/><path d="M12 4a4 4 0 0 1 7 3 4 4 0 0 1 0 7 4 4 0 0 1-5 6h-2M8 8h2M14 8h2M8 14h3M14 14h2"/></>,
    concert: <><path d="M4 20V8l8-5 8 5v12M8 20v-6h8v6"/><path d="M8 9h.01M16 9h.01M12 9h.01"/></>,
    profile: <><circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/></>
  };
  return <svg className="mt-icon" width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" {...common}>{paths[name]}</svg>;
}
const tabIcons: Record<Tab, IconName> = {
  'Главная':'home','Музыка':'music','Репетиции':'calendar','Концерты':'concert','Чат':'chat',
  'Инструменты':'tools','Дневник':'note','Банк идей':'idea','Задачи':'task','Цели':'target',
  'Статистика':'chart','Участники':'users','Кабинет':'profile','ИИ МУЗЫКАНТ':'brain'
};

type Goal = { id: string; title: string; done: boolean };
type Rehearsal = { id: string; title: string; date: string; place: string };

const tabs: Tab[] = ['Главная','Музыка','Репетиции','Концерты','Чат','Инструменты','Дневник','Банк идей','Задачи','Цели','Статистика','Участники','Кабинет','ИИ МУЗЫКАНТ'];
const read = <T,>(key: string, fallback: T): T => {
  try { const raw = localStorage.getItem(key); return raw ? JSON.parse(raw) as T : fallback; }
  catch { return fallback; }
};
const id = () => globalThis.crypto?.randomUUID?.() ?? String(Date.now() + Math.random());
const dateLabel = (value: string) => {
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? value : d.toLocaleString('ru-RU', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' });
};

function App() {
  const [tab, setTab] = useState<Tab>('Главная');
  const [group, setGroup] = useState('Моя группа');
  const [members, setMembers] = useState<Member[]>(() => { const saved = read<Member[]>('mt-members', []); return saved.length ? saved : [{ id: 'member-owner', name: 'Участник 1', role: 'Участник', instrument: '', bio: '', joinedAt: new Date().toISOString() }]; });
  const [activeMemberId, setActiveMemberId] = useState<string>(() => read('mt-active-member', 'member-owner'));
  const [notes, setNotes] = useState<Note[]>(() => read('mt-notes', []));
  const [memberTasks, setMemberTasks] = useState<MemberTask[]>(() => read('mt-member-tasks', []));
  const [newMemberName, setNewMemberName] = useState('');
  const [newMemberRole, setNewMemberRole] = useState('Участник');
  const [newMemberInstrument, setNewMemberInstrument] = useState('');
  const [taskTitle, setTaskTitle] = useState('');
  const [ideas, setIdeas] = useState<Note[]>(() => read('mt-ideas', []));
  const [goals, setGoals] = useState<Goal[]>(() => read('mt-goals', []));
  const [rehearsals, setRehearsals] = useState<Rehearsal[]>(() => read('mt-rehearsals', []));
  const [noteTitle, setNoteTitle] = useState('');
  const [noteBody, setNoteBody] = useState('');
  const [goalTitle, setGoalTitle] = useState('');
  const [eventTitle, setEventTitle] = useState('');
  const [eventDate, setEventDate] = useState('');
  const [eventPlace, setEventPlace] = useState('');
  const [bpm, setBpm] = useState(100);
  const [metronomeOn, setMetronomeOn] = useState(false);
  const [recording, setRecording] = useState(false);
  const [recordUrl, setRecordUrl] = useState('');
  const [recordError, setRecordError] = useState('');
  const [toast, setToast] = useState('');
  const activeMember = members.find(member => member.id === activeMemberId) ?? members[0];
  const personalNotes = notes.filter(note => !note.ownerId || note.ownerId === activeMember?.id);
  const personalTasks = memberTasks.filter(task => task.memberId === activeMember?.id);
  const mediaRecorder = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const audioRef = useRef<AudioContext | null>(null);
  const timerRef = useRef<number | null>(null);
  const beatRef = useRef(0);

  useEffect(() => { localStorage.setItem('mt-members', JSON.stringify(members)); }, [members]);
  useEffect(() => { localStorage.setItem('mt-active-member', JSON.stringify(activeMemberId)); }, [activeMemberId]);
  useEffect(() => { localStorage.setItem('mt-notes', JSON.stringify(notes)); }, [notes]);
  useEffect(() => { localStorage.setItem('mt-member-tasks', JSON.stringify(memberTasks)); }, [memberTasks]);
  useEffect(() => { localStorage.setItem('mt-ideas', JSON.stringify(ideas)); }, [ideas]);
  useEffect(() => { localStorage.setItem('mt-goals', JSON.stringify(goals)); }, [goals]);
  useEffect(() => { localStorage.setItem('mt-rehearsals', JSON.stringify(rehearsals)); }, [rehearsals]);
  useEffect(() => () => {
    if (timerRef.current !== null) window.clearInterval(timerRef.current);
    streamRef.current?.getTracks().forEach(track => track.stop());
    void audioRef.current?.close();
    if (recordUrl) URL.revokeObjectURL(recordUrl);
  }, [recordUrl]);

  const notify = (message: string) => { setToast(message); window.setTimeout(() => setToast(''), 2600); };
  const updateActiveMember = (field: keyof Omit<Member, 'id' | 'joinedAt'>, value: string) => {
    if (!activeMember) return;
    setMembers(prev => prev.map(member => member.id === activeMember.id ? { ...member, [field]: value } : member));
  };
  const addMember = () => {
    if (!newMemberName.trim()) { notify('Укажи имя участника'); return; }
    const member: Member = { id: id(), name: newMemberName.trim(), role: newMemberRole, instrument: newMemberInstrument.trim(), bio: '', joinedAt: new Date().toISOString() };
    setMembers(prev => [...prev, member]); setActiveMemberId(member.id); setNewMemberName(''); setNewMemberInstrument(''); setNewMemberRole('Участник'); notify('Личный кабинет создан');
  };
  const addMemberTask = () => {
    if (!taskTitle.trim() || !activeMember) { notify('Напиши название задачи'); return; }
    setMemberTasks(prev => [{ id: id(), title: taskTitle.trim(), memberId: activeMember.id, done: false, createdAt: new Date().toISOString() }, ...prev]); setTaskTitle('');
  };
  const saveNote = (kind: 'note' | 'idea') => {
    if (!noteTitle.trim()) { notify('Добавь название'); return; }
    const item: Note = { id: id(), title: noteTitle.trim(), body: noteBody.trim(), createdAt: new Date().toISOString(), ...(kind === 'note' && activeMember ? { ownerId: activeMember.id } : {}) };
    if (kind === 'note') setNotes(prev => [item, ...prev]); else setIdeas(prev => [item, ...prev]);
    setNoteTitle(''); setNoteBody('');
  };
  const addGoal = () => {
    if (!goalTitle.trim()) return;
    setGoals(prev => [...prev, { id: id(), title: goalTitle.trim(), done: false }]);
    setGoalTitle('');
  };
  const addRehearsal = () => {
    if (!eventTitle.trim() || !eventDate) { notify('Укажи название и дату репетиции'); return; }
    setRehearsals(prev => [...prev, { id: id(), title: eventTitle.trim(), date: eventDate, place: eventPlace.trim() }].sort((a,b) => a.date.localeCompare(b.date)));
    setEventTitle(''); setEventDate(''); setEventPlace('');
  };
  const stopMetronome = () => {
    if (timerRef.current !== null) window.clearInterval(timerRef.current);
    timerRef.current = null; setMetronomeOn(false);
    void audioRef.current?.close(); audioRef.current = null;
  };
  const startMetronome = async () => {
    stopMetronome();
    const AudioCtor = window.AudioContext;
    if (!AudioCtor) { notify('Аудио не поддерживается этим браузером'); return; }
    const ctx = new AudioCtor();
    audioRef.current = ctx;
    await ctx.resume();
    const tick = () => {
      const osc = ctx.createOscillator(); const gain = ctx.createGain();
      osc.frequency.value = beatRef.current % 4 === 0 ? 1200 : 850;
      gain.gain.setValueAtTime(0.0001, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.22, ctx.currentTime + 0.006);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.055);
      osc.connect(gain); gain.connect(ctx.destination); osc.start(); osc.stop(ctx.currentTime + 0.06);
      beatRef.current += 1;
    };
    beatRef.current = 0; tick();
    timerRef.current = window.setInterval(tick, 60000 / bpm);
    setMetronomeOn(true);
  };
  useEffect(() => {
    if (!metronomeOn) return;
    if (timerRef.current !== null) window.clearInterval(timerRef.current);
    timerRef.current = window.setInterval(() => {
      const ctx = audioRef.current; if (!ctx) return;
      const osc = ctx.createOscillator(); const gain = ctx.createGain();
      osc.frequency.value = beatRef.current % 4 === 0 ? 1200 : 850;
      gain.gain.setValueAtTime(0.0001, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.2, ctx.currentTime + 0.006);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.055);
      osc.connect(gain); gain.connect(ctx.destination); osc.start(); osc.stop(ctx.currentTime + 0.06); beatRef.current++;
    }, 60000 / bpm);
    return () => { if (timerRef.current !== null) window.clearInterval(timerRef.current); };
  }, [bpm, metronomeOn]);

  const startRecording = async () => {
    setRecordError('');
    try {
      if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) throw new Error('Запись аудио не поддерживается в этом WebView. Открой приложение в Chrome или разреши доступ к микрофону.');
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      const recorder = new MediaRecorder(stream);
      const chunks: BlobPart[] = [];
      recorder.ondataavailable = event => { if (event.data.size) chunks.push(event.data); };
      recorder.onstop = () => {
        const blob = new Blob(chunks, { type: recorder.mimeType || 'audio/webm' });
        if (recordUrl) URL.revokeObjectURL(recordUrl);
        setRecordUrl(URL.createObjectURL(blob));
        stream.getTracks().forEach(track => track.stop());
      };
      mediaRecorder.current = recorder; recorder.start(); setRecording(true);
    } catch (error) { setRecordError(error instanceof Error ? error.message : 'Не удалось начать запись'); }
  };
  const stopRecording = () => { mediaRecorder.current?.stop(); setRecording(false); };

  return <div className="mt-app">
    <header className="mt-header">
      <div className="mt-brand"><div className="mt-logo">M<span>•</span></div><div><b>MUSIC-TEAM</b><small>МУЗЫКА СОЗДАЁТСЯ ВМЕСТЕ</small></div></div>
      <button className="mt-group mt-profile-shortcut" onClick={() => setTab('Кабинет')}><span className="mt-avatar-small">{(activeMember?.name || 'М').slice(0,1).toUpperCase()}</span><span><b>{activeMember?.name || 'Профиль'}</b><small>{activeMember?.instrument || activeMember?.role || 'Личный кабинет'}</small></span><span className="mt-profile-chevron">⌄</span></button>
    </header>
    <main className="mt-main">
      <div className="mt-hero"><div><div className="mt-kicker">ТВОЯ ГРУППА · ТВОЙ ЗВУК</div><h1>Создавайте музыку.<br/><em>Растите вместе.</em></h1><p>Репетиции, идеи, записи и развитие коллектива — в одном месте.</p></div><div className="mt-hero-art"><span>♫</span><i/><b/></div></div>
      <button className="mt-ai-banner" onClick={()=>setTab('ИИ МУЗЫКАНТ')}><span className="mt-ai-symbol"><MusicIcon name="brain" size={24}/></span><span><b>ИИ МУЗЫКАНТ</b><small>Помощник группы · анализ партий · развитие звучания</small></span><strong>ОТКРЫТЬ →</strong></button><div className="mt-workspace"><label>ТЕКУЩИЙ КОЛЛЕКТИВ</label><input className="mt-group-input" value={group} onChange={e => setGroup(e.target.value)} aria-label="Название коллектива"/></div>
      <nav className="mt-tabs">{tabs.map(item => <button key={item} className={tab === item ? 'active' : ''} onClick={() => setTab(item)}><MusicIcon name={tabIcons[item]} size={16}/><span>{item}</span></button>)}</nav>

      {tab === 'Главная' && <section className="mt-view">
        <div className="mt-section-title"><div><label>РАБОЧАЯ ПАНЕЛЬ</label><h2>Привет, {activeMember?.name || 'музыкант'}</h2></div><span className="mt-local">● Данные на устройстве</span></div>
        <div className="mt-stats"><div><b>{personalNotes.length}</b><span>Личных записей</span></div><div><b>{ideas.length}</b><span>Музыкальных идей</span></div><div><b>{goals.filter(g=>g.done).length}/{goals.length}</b><span>Целей выполнено</span></div></div>
        <div className="mt-feature-grid">
          <button onClick={() => setTab('Дневник')}><span className="mt-tile-icon"><MusicIcon name="note" size={25}/></span><strong>ДНЕВНИК</strong><span>Сохраняй риффы, тексты и музыкальные мысли.</span><b>Открыть →</b></button>
          <button onClick={() => setTab('Банк идей')}><span className="mt-tile-icon"><MusicIcon name="idea" size={25}/></span><strong>БАНК ИДЕЙ</strong><span>Не теряй заготовки будущих песен.</span><b>Открыть →</b></button>
          <button onClick={() => setTab('Цели')}><span className="mt-tile-icon"><MusicIcon name="target" size={25}/></span><strong>ЦЕЛИ ГРУППЫ</strong><span>Планируй релизы, концерты и развитие.</span><b>Открыть →</b></button>
          <button onClick={() => setTab('Инструменты')}><span className="mt-tile-icon"><MusicIcon name="tools" size={25}/></span><strong>ИНСТРУМЕНТЫ</strong><span>Метроном и запись репетиции.</span><b>Открыть →</b></button>
        </div>
        <div className="mt-panel"><div className="mt-section-title"><div><label>БЛИЖАЙШЕЕ</label><h2>Репетиции</h2></div><button className="mt-link" onClick={() => setTab('Репетиции')}>Все события →</button></div>{rehearsals.length ? rehearsals.slice(0,2).map(r=><div className="mt-list-row" key={r.id}><b>{r.title}</b><span>{dateLabel(r.date)}{r.place ? ' · '+r.place : ''}</span></div>) : <p className="mt-empty">Пока нет запланированных репетиций. Добавь первую в календаре.</p>}</div>
      </section>}

      {(tab === 'Дневник' || tab === 'Банк идей') && <section className="mt-view">
        <div className="mt-section-title"><div><label>{tab === 'Дневник' ? 'ЛИЧНЫЕ ЗАМЕТКИ' : 'ОБЩИЙ ТВОРЧЕСКИЙ ЗАПАС'}</label><h2>{tab === 'Дневник' ? 'Музыкальный дневник' : 'Банк идей'}</h2></div></div>
        <div className="mt-panel mt-form"><input value={noteTitle} onChange={e=>setNoteTitle(e.target.value)} placeholder={tab === 'Дневник' ? 'Название заметки или риффа' : 'Название идеи или песни'}/><textarea value={noteBody} onChange={e=>setNoteBody(e.target.value)} placeholder="Опиши идею, тональность, настроение, аккорды, ссылку на демо..."/><button className="mt-red-button" onClick={()=>saveNote(tab === 'Дневник' ? 'note' : 'idea')}>＋ Сохранить {tab === 'Дневник' ? 'заметку' : 'идею'}</button></div>
        <div className="mt-items">{(tab === 'Дневник' ? personalNotes : ideas).map(item=><article className="mt-item" key={item.id}><div><label>{dateLabel(item.createdAt)}</label><h3>{item.title}</h3><p>{item.body || 'Без описания'}</p></div><button onClick={()=>tab==='Дневник'?setNotes(prev=>prev.filter(x=>x.id!==item.id)):setIdeas(prev=>prev.filter(x=>x.id!==item.id))}>Удалить</button></article>)}</div>
        {(tab === 'Дневник' ? personalNotes : ideas).length===0 && <p className="mt-empty">Здесь пока пусто. Добавь первую запись выше.</p>}
      </section>}

      {tab === 'Цели' && <section className="mt-view"><div className="mt-section-title"><div><label>ДВИЖЕНИЕ ВПЕРЁД</label><h2>Цели коллектива</h2></div><span className="mt-local">{goals.filter(g=>g.done).length} / {goals.length}</span></div><div className="mt-panel mt-inline-form"><input value={goalTitle} onChange={e=>setGoalTitle(e.target.value)} onKeyDown={e=>e.key==='Enter'&&addGoal()} placeholder="Например: подготовить 8 песен к концерту"/><button className="mt-red-button" onClick={addGoal}>Добавить</button></div><div className="mt-items">{goals.map(g=><div className="mt-goal" key={g.id}><input type="checkbox" checked={g.done} onChange={()=>setGoals(prev=>prev.map(x=>x.id===g.id?{...x,done:!x.done}:x))}/><span className={g.done?'done':''}>{g.title}</span><button onClick={()=>setGoals(prev=>prev.filter(x=>x.id!==g.id))}>×</button></div>)}</div>{goals.length===0&&<p className="mt-empty">Добавь первую цель группы.</p>}</section>}

      {tab === 'Музыка' && <section className="mt-view"><div className="mt-section-title"><div><label>МУЗЫКАЛЬНАЯ БИБЛИОТЕКА</label><h2>Музыка группы</h2></div></div><div className="mt-feature-grid"><button onClick={()=>setTab('Банк идей')}><strong>БАНК ИДЕЙ</strong><span>Риффы, мелодии, тексты и аранжировки.</span><b>Открыть →</b></button><button onClick={()=>setTab('Дневник')}><strong>ЛИЧНЫЙ ДНЕВНИК</strong><span>Голосовые заметки и музыкальные наброски.</span><b>Открыть →</b></button></div><p className="mt-empty">Общая облачная библиотека аудио появится после подключения серверного хранилища.</p></section>}
      {tab === 'ИИ МУЗЫКАНТ' && <section className="mt-view"><div className="mt-section-title"><div><label>ЦИФРОВОЙ УЧАСТНИК КОЛЛЕКТИВА</label><h2>ИИ МУЗЫКАНТ</h2></div><span className="mt-local">ПОДГОТОВКА К ПОДКЛЮЧЕНИЮ</span></div><div className="mt-ai-hero"><div className="mt-ai-orb"><MusicIcon name="brain" size={38}/></div><div><h3>Твой музыкальный наставник</h3><p>Поможет разбирать партии, находить ошибки, улучшать сыгранность и планировать развитие группы.</p></div></div><div className="mt-feature-grid mt-ai-grid"><article><strong>АНАЛИЗ ИСПОЛНЕНИЯ</strong><span>Ритм, темп, точность, динамика и сыгранность.</span></article><article><strong>РАЗБОР ПАРТИЙ</strong><span>Гитара, бас, барабаны, вокал и аранжировка.</span></article><article><strong>РАБОТА НАД ОШИБКАМИ</strong><span>Замечания и упражнения для каждого участника.</span></article><article><strong>ПЛАН РАЗВИТИЯ</strong><span>Прогресс группы, цели и подготовка к концертам.</span></article></div><div className="mt-panel mt-form"><label>ЗАДАТЬ ВОПРОС ИИ МУЗЫКАНТУ</label><textarea placeholder="Например: как улучшить переход между куплетом и припевом?" disabled/><button className="mt-red-button" disabled>Чат подключим на следующем этапе</button><p className="mt-hint">Интерфейс ИИ уже добавлен. Для реальных ответов и анализа аудио нужно подключить модель и серверный API — сейчас они ещё не настроены.</p></div><div className="mt-panel mt-form"><label>ЗАГРУЗИТЬ ЗАПИСЬ ДЛЯ АНАЛИЗА</label><input type="file" accept="audio/*" disabled/><p className="mt-hint">Анализ аудиофайлов и дорожек будет активирован вместе с серверной частью ИИ.</p></div></section>}
      {tab === 'Концерты' && <section className="mt-view"><div className="mt-section-title"><div><label>СЦЕНА И ВЫСТУПЛЕНИЯ</label><h2>Концерты</h2></div></div><div className="mt-panel"><p className="mt-empty">Здесь будут планы выступлений, сет-листы, площадки, расписание и архив концертных аудиозаписей.</p></div></section>}
      {tab === 'Чат' && <section className="mt-view"><div className="mt-section-title"><div><label>ОБЩЕНИЕ КОЛЛЕКТИВА</label><h2>Чат группы</h2></div></div><div className="mt-panel"><p className="mt-empty">Групповой чат и обсуждения песен подключаются после настройки участников и серверной синхронизации.</p></div></section>}
      {tab === 'Задачи' && <section className="mt-view"><div className="mt-section-title"><div><label>ЛИЧНЫЙ ПЛАН</label><h2>Задачи · {activeMember?.name}</h2></div><span className="mt-local">{personalTasks.filter(task=>task.done).length}/{personalTasks.length} выполнено</span></div><div className="mt-panel mt-inline-form"><input value={taskTitle} onChange={e=>setTaskTitle(e.target.value)} onKeyDown={e=>e.key==='Enter'&&addMemberTask()} placeholder="Например: выучить партию второго куплета"/><button className="mt-red-button" onClick={addMemberTask}>Добавить задачу</button></div><div className="mt-items">{personalTasks.map(task=><div className="mt-goal" key={task.id}><input type="checkbox" checked={task.done} onChange={()=>setMemberTasks(prev=>prev.map(item=>item.id===task.id?{...item,done:!item.done}:item))}/><span className={task.done?'done':''}>{task.title}</span><button onClick={()=>setMemberTasks(prev=>prev.filter(item=>item.id!==task.id))}>×</button></div>)}</div>{personalTasks.length===0&&<p className="mt-empty">Пока нет задач. Добавь личную музыкальную цель.</p>}</section>}
      {tab === 'Статистика' && <section className="mt-view"><div className="mt-section-title"><div><label>ДИНАМИКА КОЛЛЕКТИВА</label><h2>Статистика</h2></div></div><div className="mt-stats"><div><b>{rehearsals.length}</b><span>Репетиций запланировано</span></div><div><b>{ideas.length}</b><span>Идей сохранено</span></div><div><b>{goals.filter(g=>g.done).length}/{goals.length}</b><span>Целей выполнено</span></div></div></section>}
      {tab === 'Участники' && <section className="mt-view"><div className="mt-section-title"><div><label>СОСТАВ КОЛЛЕКТИВА</label><h2>Участники группы</h2></div><span className="mt-local">{members.length} проф.</span></div><div className="mt-member-list">{members.map(member=><button key={member.id} className={'mt-member-card'+(member.id===activeMember?.id?' active':'')} onClick={()=>{setActiveMemberId(member.id);setTab('Кабинет')}}><span className="mt-member-avatar">{member.name.slice(0,1).toUpperCase()}</span><span className="mt-member-meta"><b>{member.name}</b><small>{member.instrument || member.role}</small></span><span className="mt-member-open">Открыть →</span></button>)}</div><div className="mt-panel mt-form"><label>ДОБАВИТЬ УЧАСТНИКА</label><input value={newMemberName} onChange={e=>setNewMemberName(e.target.value)} placeholder="Имя участника"/><select value={newMemberRole} onChange={e=>setNewMemberRole(e.target.value)}><option>Участник</option><option>Вокалист</option><option>Гитарист</option><option>Бас-гитарист</option><option>Барабанщик</option><option>Клавишник</option><option>Менеджер</option></select><input value={newMemberInstrument} onChange={e=>setNewMemberInstrument(e.target.value)} placeholder="Инструмент / роль в группе"/><button className="mt-red-button" onClick={addMember}>＋ Создать личный кабинет</button></div></section>}
      {tab === 'Кабинет' && <section className="mt-view"><div className="mt-section-title"><div><label>ПЕРСОНАЛЬНОЕ ПРОСТРАНСТВО</label><h2>Личный кабинет</h2></div><span className="mt-local">ЛОКАЛЬНЫЙ ПРОФИЛЬ</span></div>{activeMember&&<><div className="mt-cabinet-hero"><div className="mt-member-avatar large">{activeMember.name.slice(0,1).toUpperCase()}</div><div><h3>{activeMember.name}</h3><p>{activeMember.instrument || activeMember.role || 'Музыкант коллектива'}</p><small>В коллективе с {new Date(activeMember.joinedAt).toLocaleDateString('ru-RU')}</small></div></div><div className="mt-panel mt-form"><label>МОЙ ПРОФИЛЬ</label><input value={activeMember.name} onChange={e=>updateActiveMember('name',e.target.value)} placeholder="Имя"/><select value={activeMember.role} onChange={e=>updateActiveMember('role',e.target.value)}><option>Участник</option><option>Вокалист</option><option>Гитарист</option><option>Бас-гитарист</option><option>Барабанщик</option><option>Клавишник</option><option>Менеджер</option></select><input value={activeMember.instrument} onChange={e=>updateActiveMember('instrument',e.target.value)} placeholder="Инструмент"/><textarea value={activeMember.bio} onChange={e=>updateActiveMember('bio',e.target.value)} placeholder="О себе, музыкальные интересы, опыт и цели"/><button className="mt-red-button" onClick={()=>notify('Профиль сохранён автоматически')}>Сохранить профиль</button></div><div className="mt-stats"><div><b>{personalNotes.length}</b><span>Мои записи</span></div><div><b>{personalTasks.length}</b><span>Мои задачи</span></div><div><b>{personalTasks.filter(task=>task.done).length}</b><span>Выполнено</span></div></div><div className="mt-panel mt-form"><label>БЫСТРЫЕ ПЕРЕХОДЫ</label><div className="mt-cabinet-actions"><button onClick={()=>setTab('Дневник')}><MusicIcon name="note"/>Мой дневник</button><button onClick={()=>setTab('Задачи')}><MusicIcon name="task"/>Мои задачи</button><button onClick={()=>setTab('Инструменты')}><MusicIcon name="tools"/>Практика</button></div></div><button className="mt-link mt-switch-member" onClick={()=>setTab('Участники')}>Сменить участника / открыть другой кабинет →</button></>}</section>}
      {tab === 'Репетиции' && <section className="mt-view"><div className="mt-section-title"><div><label>ПЛАНИРОВАНИЕ</label><h2>Календарь репетиций</h2></div></div><div className="mt-panel mt-form"><input value={eventTitle} onChange={e=>setEventTitle(e.target.value)} placeholder="Название события"/><input type="datetime-local" value={eventDate} onChange={e=>setEventDate(e.target.value)}/><input value={eventPlace} onChange={e=>setEventPlace(e.target.value)} placeholder="Место (необязательно)"/><button className="mt-red-button" onClick={addRehearsal}>＋ Добавить событие</button></div><div className="mt-items">{rehearsals.map(r=><article className="mt-item" key={r.id}><div><label>{dateLabel(r.date)}</label><h3>{r.title}</h3><p>{r.place || 'Место не указано'}</p></div><button onClick={()=>setRehearsals(prev=>prev.filter(x=>x.id!==r.id))}>Удалить</button></article>)}</div>{rehearsals.length===0&&<p className="mt-empty">Событий пока нет. Создай первую репетицию.</p>}</section>}

      {tab === 'Инструменты' && <section className="mt-view"><div className="mt-section-title"><div><label>ПРАКТИКА И ЗАПИСЬ</label><h2>Инструменты музыканта</h2></div></div>
        <div className="mt-panel mt-metronome"><label>МЕТРОНОМ</label><div className="mt-bpm"><button onClick={()=>setBpm(v=>Math.max(30,v-1))}>−</button><strong>{bpm}<small>BPM</small></strong><button onClick={()=>setBpm(v=>Math.min(240,v+1))}>＋</button></div><input type="range" min="30" max="240" value={bpm} onChange={e=>setBpm(Number(e.target.value))}/><button className="mt-red-button" onClick={()=>metronomeOn?stopMetronome():void startMetronome()}>{metronomeOn?'Остановить':'Запустить метроном'}</button></div>
        <div className="mt-panel mt-form"><label>ЗАПИСЬ С МИКРОФОНА</label><p className="mt-hint">Запиши фрагмент репетиции прямо в браузере. Запись останется доступна на этом устройстве, пока страница открыта.</p><button className={recording?'mt-stop-button':'mt-red-button'} onClick={()=>recording?stopRecording():void startRecording()}>{recording?'■ Остановить запись':'● Начать запись'}</button>{recordError&&<p className="mt-error">{recordError}</p>}{recordUrl&&<div className="mt-playback"><audio controls src={recordUrl}/><a href={recordUrl} download="music-team-demo.webm">Скачать аудио</a></div>}</div>
      </section>}

      <footer className="mt-footer">MUSIC-TEAM <span>·</span> Локальная версия · Данные сохраняются в этом браузере</footer>
    </main>
    {toast&&<div className="mt-toast">{toast}</div>}
    <nav className="mt-bottom-nav">{(['Главная','Музыка','Репетиции','Инструменты','Кабинет','ИИ МУЗЫКАНТ'] as Tab[]).map(item=><button key={item} className={tab===item?'active':''} onClick={()=>setTab(item)}><MusicIcon name={tabIcons[item]} size={21}/><small>{item}</small></button>)}</nav>
  </div>;
}
export default App;
