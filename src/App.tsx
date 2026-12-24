import { useEffect, useRef, useState } from 'react';
import bridge from '@vkontakte/vk-bridge';
import { createClient, type Session } from '@supabase/supabase-js';
import LegalPage from './Legal';
import { getCloudClientId, saveBandField, savePersonalField, type BandDataKey, type PersonalDataKey } from './lib/cloudSync';

const supabase = createClient(import.meta.env.VITE_SUPABASE_URL, import.meta.env.VITE_SUPABASE_ANON_KEY);

function withTimeout<T>(promise: PromiseLike<T>, label: string, timeoutMs = 12000): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = window.setTimeout(() => reject(new Error(label + ': превышено время ожидания. Проверь подключение и повтори попытку.')), timeoutMs);
    Promise.resolve(promise).then(
      value => { window.clearTimeout(timer); resolve(value); },
      error => { window.clearTimeout(timer); reject(error); },
    );
  });
}
const CLOUD_KEYS = ['mt-group','mt-ideas','mt-goals','mt-rehearsals','mt-songs','mt-setlist','mt-audio-items','mt-concerts','mt-team-tasks'];
const PERSONAL_KEYS = ['mt-notes','mt-member-tasks','mt-ai-chat'];
function applyCloudData(data: Record<string, unknown>, keys: string[] = CLOUD_KEYS) { for (const key of keys) if (Object.prototype.hasOwnProperty.call(data, key)) localStorage.setItem(key, JSON.stringify(data[key])); }
function clearLocalData(keys: string[]) { for (const key of keys) localStorage.removeItem(key); }


type Tab = 'Главная' | 'Музыка' | 'Библиотека' | 'Сет-лист' | 'Репетиции' | 'Концерты' | 'Чат' | 'Инструменты' | 'Дневник' | 'Банк идей' | 'Аудиобанк' | 'Задачи' | 'Цели' | 'Статистика' | 'Участники' | 'Кабинет' | 'ИИ МУЗЫКАНТ';
type Note = { id: string; title: string; body: string; createdAt: string; ownerId?: string };
type Member = { id: string; name: string; role: string; instrument: string; bio: string; joinedAt: string; phone?: string; avatarUrl?: string };
type MemberTask = { id: string; title: string; memberId: string; done: boolean; createdAt: string };
type TeamTask = { id: string; title: string; memberId: string; done: boolean; createdAt: string; dueDate?: string };
type IconName = 'home' | 'music' | 'calendar' | 'mic' | 'chat' | 'tools' | 'note' | 'idea' | 'task' | 'target' | 'chart' | 'users' | 'brain' | 'concert' | 'profile' | 'library' | 'list';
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
    profile: <><circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/></>, library: <><path d="M4 4h5v16H4zM10 4h5v16h-5zM16 4h4v16h-4z"/></>, list: <><path d="M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01"/></>
  };
  return <svg className="mt-icon" width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" {...common}>{paths[name]}</svg>;
}
const tabIcons: Record<Tab, IconName> = {
  'Главная':'home','Музыка':'music','Репетиции':'calendar','Концерты':'concert','Чат':'chat',
  'Инструменты':'tools','Дневник':'note','Банк идей':'idea','Задачи':'task','Цели':'target',
  'Статистика':'chart','Участники':'users','Кабинет':'profile','ИИ МУЗЫКАНТ':'brain','Библиотека':'library','Сет-лист':'list','Аудиобанк':'mic'
};

type Goal = { id: string; title: string; done: boolean };
type AIChatMessage = { id: string; role: 'user' | 'assistant'; content: string; createdAt: string; source?: 'ai' | 'bot' };
type TeamMessage = { id: string; band_id: string; sender_id: string; body: string; created_at: string };
type TeamNotification = { id: string; band_id: string; recipient_id: string; actor_id: string | null; title: string; body: string; event_type: string; created_at: string; read_at: string | null };
type Rehearsal = { id: string; title: string; date: string; place: string }; type Concert = { id: string; title: string; date: string; place: string; details: string }; type Song = {id:string;title:string;artist:string;key:string;bpm:number;structure:string;lyrics:string;progress:number;notes:string}; type AudioItem={id:string;name:string;kind:string;createdAt:string;size:number;storagePath?:string};

function offlineMusicReply(question: string): string {
  const q = question.toLowerCase();
  if (/^(привет|здравствуй|добрый день|доброе утро|добрый вечер|хай|hello|hi)\b/.test(q)) {
    return "Привет! Я резервный музыкальный бот MUSIC-TEAM. Основной ИИ сейчас недоступен, поэтому отвечаю по встроенным музыкальным подсказкам. Могу помочь с ритмом, теорией, инструментами, аранжировкой и планом репетиции. С чего начнём?";
  }
  if (/ритм|метроном|тайминг|темп|bpm|чувств.*ритм/.test(q)) {
    return `Попробуй упражнение на 10 минут:
1. Выставь метроном на 60 BPM и играй четверти 2 минуты.
2. Играй восьмые, считая «раз-и, два-и» ещё 2 минуты.
3. Оставь метроном только на 2-й и 4-й долях и держи пульс 3 минуты.
4. Запиши минуту игры и проверь, не ускоряешься ли.
Начни медленно и повышай темп на 3–5 BPM только после нескольких чистых повторов.`;
  }
  if (/бас|бас-гитар|барабан|ударн|грув|ритм-секц/.test(q)) {
    return `Чтобы бас и барабаны звучали плотнее:
1. Сначала отработайте только бочку и бас на одном ритмическом рисунке.
2. Зафиксируйте акценты и длительности нот, особенно паузы.
3. Малый барабан держите стабильно, не перегружая рисунок.
4. Репетируйте под метроном, затем сыграйте тот же фрагмент без него и запишите.
Полезно отдельно проверить, совпадают ли атаки баса с бочкой и не затягиваются ли ноты баса.`;
  }
  if (/аккорд|гармони|тональност|лад|интервал|теори|ноты/.test(q)) {
    return "Начни с основы: тональность задаёт набор звуков и ощущение музыкального центра, а аккорды строятся из ступеней гаммы. Для практики сыграй последовательность I–V–vi–IV в любой удобной мажорной тональности, затем перенеси её в другую тональность. Если напишешь тональность или названия аккордов, помогу разобрать их точнее.";
  }
  if (/песн|композиц|куплет|припев|бридж|структур|аранжиров|риф/.test(q)) {
    return "Рабочий черновик структуры песни: вступление → куплет → припев → куплет → припев → бридж или инструментальная часть → финальный припев → концовка. Сначала придумай короткий главный мотив, затем сделай контраст между куплетом и припевом за счёт плотности, динамики или гармонии. Для точного плана нужны жанр и примерная длительность композиции.";
  }
  if (/гитар|строй|медиатор|перебор|баррэ|перкусс|клавиш|вокал/.test(q)) {
    return "Для работы с инструментом полезен короткий цикл: 2 минуты разминки, 5 минут медленного упражнения под метроном, 5 минут применения упражнения в музыкальном фрагменте и 2 минуты записи результата. Не увеличивай скорость, пока движения не становятся ровными и расслабленными. Уточни инструмент и уровень — подскажу конкретное упражнение.";
  }
  if (/репетиц|занят|трениров|план на неделю|план занятий/.test(q)) {
    return "Пример репетиции на 60 минут: 10 минут разминка и настройка; 15 минут сложные места по отдельности; 20 минут прогон песен без остановок; 10 минут работа над переходами и динамикой; 5 минут фиксация задач на следующую встречу. В конце запишите один общий прогон, чтобы сравнить результат на следующей репетиции.";
  }
  if (/сет-лист|концерт|выступлен|порядок песен/.test(q)) {
    return "При сборке сет-листа чередуй энергичные и более спокойные композиции, не ставь подряд несколько песен с одинаковой динамикой и учитывай перестройку инструментов. Открой выступление уверенной и узнаваемой песней, а финал оставь для самого сильного номера. Проверь общую длительность и подготовь запасной трек.";
  }
  if (/запис|микрофон|сведен|звук|оборудован|интерфейс|монитор/.test(q)) {
    return "Перед записью проверь уровни входа, отсутствие клиппинга, положение микрофона и шум в помещении. Сделай короткий тестовый дубль, прослушай его в наушниках и только потом записывай полный фрагмент. Не меняй сразу много параметров — корректируй по одному, чтобы понимать результат.";
  }
  return "Я резервный музыкальный бот MUSIC-TEAM. Сейчас ИИ-провайдеры недоступны, поэтому могу дать только встроенные практические подсказки, без генеративного анализа. Подскажи, что именно нужно: ритм и метроном, музыкальная теория, инструмент, бас и барабаны, сочинение песни, аранжировка, репетиция или подготовка к концерту?";
}

const read = <T,>(key: string, fallback: T): T => {
  try { const raw = localStorage.getItem(key); return raw ? JSON.parse(raw) as T : fallback; }
  catch { return fallback; }
};
const id = () => globalThis.crypto?.randomUUID?.() ?? String(Date.now() + Math.random());
const dateLabel = (value: string) => {
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? value : d.toLocaleString('ru-RU', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' });
};

function MainApp({ userId, bandId, bandName, initialMembers, isAdmin, availableTeams, onInvite, onProfileChange, onSwitchBand, onCreateBand, onSignOut }: { userId: string; bandId: string; bandName: string; initialMembers: Member[]; isAdmin: boolean; availableTeams: Array<{id:string;name:string;role:string}>; onInvite: (email: string, phone: string, role: string) => Promise<string>; onProfileChange: (name: string, instrument: string, bio: string) => Promise<void>; onSwitchBand: (bandId: string) => void; onCreateBand: (name: string) => Promise<void>; onSignOut: () => void }) {
  const [tab, setTab] = useState<Tab>('Главная');
  const [groupMenuOpen, setGroupMenuOpen] = useState(false);
  const [createGroupOpen, setCreateGroupOpen] = useState(false);
  const [createGroupName, setCreateGroupName] = useState('');
  const [createGroupBusy, setCreateGroupBusy] = useState(false);
  const [createGroupError, setCreateGroupError] = useState('');
  const [group, setGroup] = useState(bandName);
  const [cloudClientId] = useState(() => getCloudClientId());
  const [members, setMembers] = useState<Member[]>(initialMembers);
  const [onlineMemberIds, setOnlineMemberIds] = useState<Set<string>>(() => new Set([userId]));
  const activeMemberId = userId;
  const [notes, setNotes] = useState<Note[]>(() => read('mt-notes', []));
  const [memberTasks, setMemberTasks] = useState<MemberTask[]>(() => read('mt-member-tasks', []));
  const [teamTasks, setTeamTasks] = useState<TeamTask[]>(() => read('mt-team-tasks', []));
  const [teamTaskTitle, setTeamTaskTitle] = useState('');
  const [teamTaskMemberId, setTeamTaskMemberId] = useState(userId);
  const [teamTaskDueDate, setTeamTaskDueDate] = useState('');
  const [inviteEmail, setInviteEmail] = useState('');
  const [vkInviteLink, setVkInviteLink] = useState('');
  const [inviteRole, setInviteRole] = useState('Участник');
  const [inviteLink, setInviteLink] = useState('');
  const [inviteBusy, setInviteBusy] = useState(false);
  const [taskTitle, setTaskTitle] = useState('');
  const [ideas, setIdeas] = useState<Note[]>(() => read('mt-ideas', []));
  const [goals, setGoals] = useState<Goal[]>(() => read('mt-goals', []));
  const [rehearsals, setRehearsals] = useState<Rehearsal[]>(() => read('mt-rehearsals', [])); const [songs,setSongs]=useState<Song[]>(()=>read('mt-songs',[])); const [setlist,setSetlist]=useState<string[]>(()=>read('mt-setlist',[])); const [audioItems,setAudioItems]=useState<AudioItem[]>(()=>read('mt-audio-items',[])); const [songTitle,setSongTitle]=useState(''); const [songArtist,setSongArtist]=useState(''); const [songKey,setSongKey]=useState(''); const [songBpm,setSongBpm]=useState(''); const [songStructure,setSongStructure]=useState(''); const [songLyrics,setSongLyrics]=useState(''); const [songNotes,setSongNotes]=useState(''); const [rehearsalMode,setRehearsalMode]=useState(false); const [rehearsalChecks,setRehearsalChecks]=useState<string[]>([]);
  const [noteTitle, setNoteTitle] = useState('');
  const [noteBody, setNoteBody] = useState('');
  const [goalTitle, setGoalTitle] = useState('');
  const [eventTitle, setEventTitle] = useState('');
  const [eventDate, setEventDate] = useState('');
  const [eventPlace, setEventPlace] = useState('');
  const [concertTitle, setConcertTitle] = useState('');
  const [concertDate, setConcertDate] = useState('');
  const [concertPlace, setConcertPlace] = useState('');
  const [concertDetails, setConcertDetails] = useState('');
  const [editingConcertId, setEditingConcertId] = useState<string | null>(null);
  const [editingRehearsalId, setEditingRehearsalId] = useState<string | null>(null);
  const [concerts, setConcerts] = useState<Concert[]>(() => read('mt-concerts', []));
  const [calendarMonth,setCalendarMonth]=useState(()=>new Date(new Date().getFullYear(),new Date().getMonth(),1));
  const [concertCalendarMonth,setConcertCalendarMonth]=useState(()=>new Date(new Date().getFullYear(),new Date().getMonth(),1));
  const [selectedConcertCalendarDate,setSelectedConcertCalendarDate]=useState(()=>{const d=new Date();return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');});
  const [selectedCalendarDate,setSelectedCalendarDate]=useState(()=>{const d=new Date();return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;});
  const [bpm, setBpm] = useState(100);
  const [meter, setMeter] = useState('4/4');
  const [metronomeOn, setMetronomeOn] = useState(false);
  const [tunerOn, setTunerOn] = useState(false);
  const [tunerNote, setTunerNote] = useState('—');
  const [tunerFrequency, setTunerFrequency] = useState(0);
  const [tunerCents, setTunerCents] = useState(0);
  const [tunerError, setTunerError] = useState('');
  const [currentBeat, setCurrentBeat] = useState(0);
  const [recording, setRecording] = useState(false);
  const [recordUrl, setRecordUrl] = useState('');
  const [recordBlob, setRecordBlob] = useState<Blob | null>(null);
  const [savingRecording, setSavingRecording] = useState(false);
  const [recordError, setRecordError] = useState('');
  const [toast, setToast] = useState('');
  const [syncStatus, setSyncStatus] = useState('Подключение к облаку…');
  const [aiMessages, setAiMessages] = useState<AIChatMessage[]>(() => read('mt-ai-chat', []));
  const [aiDraft, setAiDraft] = useState('');
  const [aiSending, setAiSending] = useState(false);
  const [aiError, setAiError] = useState('');
  const [chatMessages, setChatMessages] = useState<TeamMessage[]>([]);
  const [chatDraft, setChatDraft] = useState('');
  const [chatSending, setChatSending] = useState(false);
  const [chatError, setChatError] = useState('');
  const [notifications, setNotifications] = useState<TeamNotification[]>([]);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [notificationsError, setNotificationsError] = useState('');
  const activeMember = members.find(member => member.id === activeMemberId) ?? members[0];
  const personalNotes = notes.filter(note => !note.ownerId || note.ownerId === activeMember?.id);
  const personalTasks = memberTasks.filter(task => task.memberId === activeMember?.id);
  const calendarOffset=(calendarMonth.getDay()+6)%7;
  const calendarDays=Array.from({length:42},(_,i)=>{const d=new Date(calendarMonth.getFullYear(),calendarMonth.getMonth(),i-calendarOffset+1);return {date:`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`,day:d.getDate(),current:d.getMonth()===calendarMonth.getMonth()};});
  const selectedDayRehearsals=rehearsals.filter(item=>item.date.slice(0,10)===selectedCalendarDate);
  const concertCalendarOffset=(concertCalendarMonth.getDay()+6)%7;
  const concertCalendarDays=Array.from({length:42},(_,i)=>{const d=new Date(concertCalendarMonth.getFullYear(),concertCalendarMonth.getMonth(),i-concertCalendarOffset+1);return {date:[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-'),day:d.getDate(),current:d.getMonth()===concertCalendarMonth.getMonth()};});
  const selectedDayConcerts=concerts.filter(item=>item.date.slice(0,10)===selectedConcertCalendarDate);
  const mediaRecorder = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const audioRef = useRef<AudioContext | null>(null);
  const timerRef = useRef<number | null>(null);
  const beatRef = useRef(0);
  const tunerStreamRef = useRef<MediaStream | null>(null);
  const tunerContextRef = useRef<AudioContext | null>(null);
  const tunerFrameRef = useRef<number | null>(null);


  useEffect(() => {
    const channel = supabase.channel('music-team-presence-' + bandId, {
      config: { presence: { key: userId } }
    });
    const refreshOnline = () => {
      const state = channel.presenceState();
      const ids = new Set<string>();
      for (const [key, entries] of Object.entries(state)) {
        if (entries.length) ids.add(key);
      }
      setOnlineMemberIds(ids);
    };
    channel
      .on('presence', { event: 'sync' }, refreshOnline)
      .on('presence', { event: 'join' }, refreshOnline)
      .on('presence', { event: 'leave' }, refreshOnline)
      .subscribe(async status => {
        if (status === 'SUBSCRIBED') {
          await channel.track({ user_id: userId, online_at: new Date().toISOString() });
          refreshOnline();
        }
      });
    return () => { void supabase.removeChannel(channel); };
  }, [bandId, userId]);

  useEffect(() => { localStorage.setItem('mt-group', JSON.stringify(group)); }, [group]);
  const lastGroupFieldEdit = useRef<Record<string, number>>({});
  const lastPersonalFieldEdit = useRef<Record<string, number>>({});
  const skipGroupCloudWrite = useRef(new Set<string>());
  const skipPersonalCloudWrite = useRef(new Set<string>());
  const groupValuesRef = useRef<Record<string, unknown>>({});
  groupValuesRef.current = {
    'mt-group': group, 'mt-ideas': ideas, 'mt-goals': goals,
    'mt-rehearsals': rehearsals, 'mt-songs': songs, 'mt-setlist': setlist,
    'mt-audio-items': audioItems, 'mt-concerts': concerts, 'mt-team-tasks': teamTasks,
  };
  const personalValuesRef = useRef<Record<string, unknown>>({});
  personalValuesRef.current = { 'mt-notes': notes, 'mt-member-tasks': memberTasks, 'mt-ai-chat': aiMessages };

  const persistBandField = (key: BandDataKey, value: unknown) => {
    if (skipGroupCloudWrite.current.delete(key)) return;
    lastGroupFieldEdit.current[key] = Date.now();
    const timer = window.setTimeout(async () => {
      setSyncStatus('Синхронизация…');
      try {
        await saveBandField(supabase, bandId, cloudClientId, key, value);
        setSyncStatus(current => current.startsWith('Ошибка') ? current : 'Облако синхронизировано');
      } catch (error) {
        console.error('MUSIC-TEAM field sync failed', key, error);
        setSyncStatus('Ошибка синхронизации: ' + key);
      }
    }, 850);
    return () => window.clearTimeout(timer);
  };

  const persistPersonalField = (key: PersonalDataKey, value: unknown) => {
    if (skipPersonalCloudWrite.current.delete(key)) return;
    lastPersonalFieldEdit.current[key] = Date.now();
    const timer = window.setTimeout(async () => {
      try {
        await savePersonalField(supabase, userId, cloudClientId, key, value);
      } catch (error) {
        console.error('MUSIC-TEAM personal field sync failed', key, error);
        setSyncStatus('Ошибка синхронизации личных данных');
      }
    }, 850);
    return () => window.clearTimeout(timer);
  };

  useEffect(() => persistBandField('mt-group', group), [userId, bandId, group]);
  useEffect(() => persistBandField('mt-ideas', ideas), [userId, bandId, ideas]);
  useEffect(() => persistBandField('mt-goals', goals), [userId, bandId, goals]);
  useEffect(() => persistBandField('mt-rehearsals', rehearsals), [userId, bandId, rehearsals]);
  useEffect(() => persistBandField('mt-songs', songs), [userId, bandId, songs]);
  useEffect(() => persistBandField('mt-setlist', setlist), [userId, bandId, setlist]);
  useEffect(() => persistBandField('mt-audio-items', audioItems), [userId, bandId, audioItems]);
  useEffect(() => persistBandField('mt-concerts', concerts), [userId, bandId, concerts]);
  useEffect(() => persistBandField('mt-team-tasks', teamTasks), [userId, bandId, teamTasks]);

  useEffect(() => persistPersonalField('mt-notes', notes), [userId, notes]);
  useEffect(() => persistPersonalField('mt-member-tasks', memberTasks), [userId, memberTasks]);
  useEffect(() => persistPersonalField('mt-ai-chat', aiMessages), [userId, aiMessages]);

  useEffect(() => {
    let alive = true;
    const loadNotifications = async () => {
      const { data, error } = await supabase.from('music_team_notifications')
        .select('id,band_id,recipient_id,actor_id,title,body,event_type,created_at,read_at')
        .eq('band_id', bandId).eq('recipient_id', userId)
        .order('created_at', { ascending: false }).limit(30);
      if (!alive) return;
      if (error) setNotificationsError('Не удалось загрузить уведомления: ' + error.message);
      else { setNotificationsError(''); setNotifications((data || []) as TeamNotification[]); }
    };
    void loadNotifications();
    const channel = supabase.channel('music-team-notifications-' + bandId + '-' + userId)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'music_team_notifications', filter: 'recipient_id=eq.' + userId }, payload => {
        const item = payload.new as TeamNotification;
        if (item.band_id === bandId) setNotifications(prev => [item, ...prev.filter(old => old.id !== item.id)].slice(0, 30));
      })
      .subscribe();
    return () => { alive = false; void supabase.removeChannel(channel); };
  }, [bandId, userId]);

  const markNotificationRead = async (item: TeamNotification) => {
    if (item.read_at) return;
    const readAt = new Date().toISOString();
    const { error } = await supabase.from('music_team_notifications').update({ read_at: readAt }).eq('id', item.id).eq('recipient_id', userId);
    if (error) { setNotificationsError('Не удалось отметить уведомление: ' + error.message); return; }
    setNotifications(prev => prev.map(row => row.id === item.id ? { ...row, read_at: readAt } : row));
  };
  const markAllNotificationsRead = async () => {
    const unread = notifications.filter(item => !item.read_at);
    if (!unread.length) return;
    const readAt = new Date().toISOString();
    const { error } = await supabase.from('music_team_notifications').update({ read_at: readAt }).eq('band_id', bandId).eq('recipient_id', userId).is('read_at', null);
    if (error) { setNotificationsError('Не удалось отметить уведомления: ' + error.message); return; }
    setNotifications(prev => prev.map(row => row.read_at ? row : { ...row, read_at: readAt }));
  };

  useEffect(() => {
    let alive = true;
    const loadMessages = async () => {
      const { data, error } = await supabase.from('music_team_messages').select('id,band_id,sender_id,body,created_at').eq('band_id', bandId).order('created_at', { ascending: true }).limit(100);
      if (!alive) return;
      if (error) setChatError('Не удалось загрузить чат: ' + error.message);
      else setChatMessages((data || []) as TeamMessage[]);
    };
    void loadMessages();
    const channel = supabase.channel('music-team-chat-' + bandId)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'music_team_messages', filter: 'band_id=eq.' + bandId }, payload => {
        const message = payload.new as TeamMessage;
        setChatMessages(prev => prev.some(item => item.id === message.id) ? prev : [...prev, message].slice(-100));
      }).subscribe();
    return () => { alive = false; void supabase.removeChannel(channel); };
  }, [bandId]);
  useEffect(() => {
    let alive = true;
    const applyGroupSnapshot = (snapshot: Record<string, unknown>) => {
      const currentValues = groupValuesRef.current;
      const setters: Array<[string, (value: any) => void]> = [
        ['mt-group', value => setGroup(String(value || bandName))],
        ['mt-ideas', setIdeas], ['mt-goals', setGoals],
        ['mt-rehearsals', setRehearsals], ['mt-songs', setSongs],
        ['mt-setlist', setSetlist], ['mt-audio-items', setAudioItems],
        ['mt-concerts', setConcerts], ['mt-team-tasks', setTeamTasks],
      ];
      for (const [key, setter] of setters) {
        if (!Object.prototype.hasOwnProperty.call(snapshot, key)) continue;
        const age = Date.now() - (lastGroupFieldEdit.current[key] || 0);
        if (age < 1800) {
          window.setTimeout(async () => {
            const { data } = await supabase.from('music_team_band_data').select('data').eq('band_id', bandId).maybeSingle();
            if (data?.data) applyGroupSnapshot(data.data as Record<string, unknown>);
          }, 1900 - age);
          continue;
        }
        if (JSON.stringify(currentValues[key]) === JSON.stringify(snapshot[key])) continue;
        skipGroupCloudWrite.current.add(key);
        setter(snapshot[key]);
      }
    };
    const applyPersonalSnapshot = (snapshot: Record<string, unknown>) => {
      const currentValues = personalValuesRef.current;
      const setters: Array<[string, (value: any) => void]> = [
        ['mt-notes', setNotes], ['mt-member-tasks', setMemberTasks], ['mt-ai-chat', setAiMessages],
      ];
      for (const [key, setter] of setters) {
        if (!Object.prototype.hasOwnProperty.call(snapshot, key)) continue;
        const age = Date.now() - (lastPersonalFieldEdit.current[key] || 0);
        if (age < 1800) {
          window.setTimeout(async () => {
            const { data } = await supabase.from('music_team_user_data').select('data').eq('user_id', userId).maybeSingle();
            if (data?.data) applyPersonalSnapshot(data.data as Record<string, unknown>);
          }, 1900 - age);
          continue;
        }
        if (JSON.stringify(currentValues[key]) === JSON.stringify(snapshot[key])) continue;
        skipPersonalCloudWrite.current.add(key);
        setter(snapshot[key]);
      }
    };

    // iOS WebViews can suspend WebSocket connections while the app is in the
    // background. Keep Realtime for instant updates, with a cloud refresh fallback.
    const refreshCloudSnapshot = async () => {
      if (!alive || document.visibilityState === 'hidden') return;
      const [{ data: bandRow, error: bandError }, { data: userRow, error: userError }] = await Promise.all([
        supabase.from('music_team_band_data').select('data,updated_by_client').eq('band_id', bandId).maybeSingle(),
        supabase.from('music_team_user_data').select('data,updated_by_client').eq('user_id', userId).maybeSingle(),
      ]);
      if (!alive) return;
      if (bandError) console.warn('MUSIC-TEAM cloud refresh (band) failed', bandError.message);
      else if (bandRow?.data && bandRow.updated_by_client !== cloudClientId) applyGroupSnapshot(bandRow.data as Record<string, unknown>);
      if (userError) console.warn('MUSIC-TEAM cloud refresh (personal) failed', userError.message);
      else if (userRow?.data && userRow.updated_by_client !== cloudClientId) applyPersonalSnapshot(userRow.data as Record<string, unknown>);
    };
    const channel = supabase.channel('music-team-sync-' + bandId + '-' + cloudClientId)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'music_team_band_data', filter: 'band_id=eq.' + bandId }, payload => {
        const remote = payload.new as Record<string, unknown>;
        if (!remote.data || remote.updated_by_client === cloudClientId) return;
        applyGroupSnapshot(remote.data as Record<string, unknown>);
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'music_team_user_data', filter: 'user_id=eq.' + userId }, payload => {
        const remote = payload.new as Record<string, unknown>;
        if (remote.user_id !== userId || !remote.data || remote.updated_by_client === cloudClientId) return;
        applyPersonalSnapshot(remote.data as Record<string, unknown>);
      })
      .subscribe(status => {
        if (status === 'SUBSCRIBED') {
          setSyncStatus('Облако синхронизировано');
          void refreshCloudSnapshot();
        } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT' || status === 'CLOSED') {
          setSyncStatus('Переподключение к облаку…');
        }
      });
    const refreshTimer = window.setInterval(() => { void refreshCloudSnapshot(); }, 8000);
    const onVisibilityChange = () => { if (document.visibilityState === 'visible') void refreshCloudSnapshot(); };
    window.addEventListener('focus', onVisibilityChange);
    window.addEventListener('online', onVisibilityChange);
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => {
      alive = false;
      window.clearInterval(refreshTimer);
      window.removeEventListener('focus', onVisibilityChange);
      window.removeEventListener('online', onVisibilityChange);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      void supabase.removeChannel(channel);
    };
  }, [userId, bandId, bandName, cloudClientId]);
  useEffect(() => { localStorage.setItem('mt-members', JSON.stringify(members)); }, [members]);
  useEffect(() => { localStorage.setItem('mt-active-member', JSON.stringify(activeMemberId)); }, [activeMemberId]);
  useEffect(() => { localStorage.setItem('mt-notes', JSON.stringify(notes)); }, [notes]);
  useEffect(() => { localStorage.setItem('mt-member-tasks', JSON.stringify(memberTasks)); }, [memberTasks]);
  useEffect(() => { localStorage.setItem('mt-ideas', JSON.stringify(ideas)); }, [ideas]);
  useEffect(() => { localStorage.setItem('mt-ai-chat', JSON.stringify(aiMessages)); }, [aiMessages]);
  useEffect(() => { localStorage.setItem('mt-goals', JSON.stringify(goals)); }, [goals]);
  useEffect(() => { localStorage.setItem('mt-team-tasks', JSON.stringify(teamTasks)); }, [teamTasks]);
  useEffect(() => { localStorage.setItem('mt-rehearsals', JSON.stringify(rehearsals)); }, [rehearsals]); useEffect(()=>{localStorage.setItem('mt-songs',JSON.stringify(songs));},[songs]); useEffect(()=>{localStorage.setItem('mt-setlist',JSON.stringify(setlist));},[setlist]); useEffect(()=>{localStorage.setItem('mt-audio-items',JSON.stringify(audioItems));},[audioItems]);
  useEffect(() => () => {
    if (timerRef.current !== null) window.clearInterval(timerRef.current);
    streamRef.current?.getTracks().forEach(track => track.stop());
    void audioRef.current?.close();
    if (recordUrl) URL.revokeObjectURL(recordUrl);
  }, [recordUrl]);

  const notify = (message: string) => { setToast(message); window.setTimeout(() => setToast(''), 2600); };
  const updateActiveMember = (field: keyof Omit<Member, 'id' | 'joinedAt'>, value: string) => {
    if (!activeMember || activeMember.id !== userId) return;
    const updated = { ...activeMember, [field]: value };
    setMembers(prev => prev.map(member => member.id === userId ? updated : member));
    void onProfileChange(updated.name, updated.instrument, updated.bio);
  };
  const uploadAvatar = async (file: File) => {
    const allowedTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/avif'];
    if (!allowedTypes.includes(file.type)) { notify('Выбери фото в формате JPG, PNG, WebP или AVIF'); return; }
    if (file.size > 5 * 1024 * 1024) { notify('Фото должно быть не больше 5 МБ'); return; }
    const extByType: Record<string, string> = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'image/avif': 'avif' };
    const path = userId + '/' + id() + '.' + extByType[file.type];
    const { data: previousProfile, error: previousError } = await supabase.from('profiles').select('avatar_url').eq('id', userId).maybeSingle();
    if (previousError) { notify('Не удалось проверить профиль: ' + previousError.message); return; }
    const { error: uploadError } = await supabase.storage.from('music-team-avatars').upload(path, file, { contentType: file.type, upsert: false, cacheControl: '3600' });
    if (uploadError) { notify('Не удалось загрузить фото: ' + uploadError.message); return; }
    const { error: profileError } = await supabase.from('profiles').update({ avatar_url: path }).eq('id', userId);
    if (profileError) {
      await supabase.storage.from('music-team-avatars').remove([path]);
      notify('Не удалось сохранить фото профиля: ' + profileError.message);
      return;
    }
    const { data: publicAvatar } = supabase.storage.from('music-team-avatars').getPublicUrl(path);
    if (!publicAvatar?.publicUrl) {
      notify('Фото загружено, но ссылка не создана');
      return;
    }
    const oldPath = previousProfile?.avatar_url;
    if (oldPath && !/^https?:\/\//i.test(oldPath) && oldPath !== path) {
      const { error: removeError } = await supabase.storage.from('music-team-avatars').remove([oldPath]);
      if (removeError) console.warn('MUSIC-TEAM previous avatar cleanup failed', removeError.message);
    }
    setMembers(prev => prev.map(member => member.id === userId ? { ...member, avatarUrl: publicAvatar.publicUrl } : member));
    notify('Фото профиля обновлено');
  };
  const sendInvitation = async () => {
    if (!inviteEmail.trim()) { notify('Укажи email участника'); return; }
    setInviteBusy(true);
    try { const link = await onInvite(inviteEmail.trim(), '', inviteRole); setInviteLink(link); notify('Приглашение на email создано'); }
    catch (e) { notify(e instanceof Error ? e.message : 'Не удалось создать приглашение'); }
    finally { setInviteBusy(false); }
  };
  const createVkInvitation = async () => {
    setInviteBusy(true);
    try { const link = await onInvite('', '', inviteRole); setVkInviteLink(link); notify('Общая ссылка создана — отправь её всем участникам.'); }
    catch (e) { notify(e instanceof Error ? e.message : 'Не удалось создать ссылку'); }
    finally { setInviteBusy(false); }
  };
  const shareVkInvitation = async () => {
    if (!vkInviteLink) return;
    try {
      await bridge.send('VKWebAppShare', { link: vkInviteLink });
    } catch {
      try {
        if (navigator.share) await navigator.share({ title: 'Приглашение в MUSIC-TEAM', text: 'Присоединяйся к нашей музыкальной группе в MUSIC-TEAM', url: vkInviteLink });
        else if (navigator.clipboard?.writeText) { await navigator.clipboard.writeText(vkInviteLink); notify('Ссылка скопирована — отправь её в VK'); }
        else notify('Скопируй ссылку и отправь её в VK: ' + vkInviteLink);
      } catch { notify('Не удалось открыть отправку. Скопируй ссылку и отправь её в VK.'); }
    }
  };
  const addTeamTask = () => {
    if (!teamTaskTitle.trim()) { notify('Напиши задачу для группы'); return; }
    setTeamTasks(prev => [{ id: id(), title: teamTaskTitle.trim(), memberId: teamTaskMemberId, done: false, createdAt: new Date().toISOString(), ...(teamTaskDueDate ? { dueDate: teamTaskDueDate } : {}) }, ...prev]);
    setTeamTaskTitle(''); setTeamTaskDueDate(''); notify('Общая задача добавлена');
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
  const addSong=()=>{if(!songTitle.trim()){notify('Укажи название песни');return;}setSongs(prev=>[{id:id(),title:songTitle.trim(),artist:songArtist.trim(),key:songKey.trim(),bpm:Number(songBpm)||0,structure:songStructure.trim(),lyrics:songLyrics.trim(),progress:0,notes:songNotes.trim()},...prev]);setSongTitle('');setSongArtist('');setSongKey('');setSongBpm('');setSongStructure('');setSongLyrics('');setSongNotes('');notify('Композиция добавлена');}; const addGoal = () => {
    if (!goalTitle.trim()) return;
    setGoals(prev => [...prev, { id: id(), title: goalTitle.trim(), done: false }]);
    setGoalTitle('');
  };
  const addRehearsal = () => {
    if (!eventTitle.trim() || !eventDate) { notify('Укажи название и дату репетиции'); return; }
    if (editingRehearsalId) setRehearsals(prev => prev.map(item => item.id === editingRehearsalId ? { ...item, title: eventTitle.trim(), date: eventDate, place: eventPlace.trim() } : item).sort((a,b) => a.date.localeCompare(b.date)));
    else setRehearsals(prev => [...prev, { id: id(), title: eventTitle.trim(), date: eventDate, place: eventPlace.trim() }].sort((a,b) => a.date.localeCompare(b.date)));
    setEditingRehearsalId(null); setEventTitle(''); setEventDate(''); setEventPlace(''); notify('Репетиция сохранена');
  };
  const editRehearsal = (item: Rehearsal) => { setEditingRehearsalId(item.id); setEventTitle(item.title); setEventDate(item.date); setEventPlace(item.place || ''); setSelectedCalendarDate(item.date.slice(0,10)); setCalendarMonth(new Date(item.date)); };
  const addConcert = () => {
    if (!concertTitle.trim() || !concertDate) { notify('Укажи название концерта и дату/время'); return; }
    if (editingConcertId) setConcerts(prev => prev.map(item => item.id === editingConcertId ? { ...item, title: concertTitle.trim(), date: concertDate, place: concertPlace.trim(), details: concertDetails.trim() } : item).sort((a,b) => a.date.localeCompare(b.date)));
    else setConcerts(prev => [...prev, { id: id(), title: concertTitle.trim(), date: concertDate, place: concertPlace.trim(), details: concertDetails.trim() }].sort((a,b) => a.date.localeCompare(b.date)));
    setEditingConcertId(null); setConcertTitle(''); setConcertDate(''); setConcertPlace(''); setConcertDetails(''); notify('Концерт сохранён в расписании группы');
  };
  const editConcert = (item: Concert) => { setEditingConcertId(item.id); setConcertTitle(item.title); setConcertDate(item.date); setConcertPlace(item.place || ''); setConcertDetails(item.details || ''); };
  const sendChatMessage = async () => {
    const body = chatDraft.trim();
    if (!body || chatSending) return;
    setChatSending(true);
    setChatError('');
    const { data, error } = await supabase.from('music_team_messages').insert({ band_id: bandId, sender_id: userId, body }).select('id,band_id,sender_id,body,created_at').single();
    if (error) setChatError('Не удалось отправить сообщение: ' + error.message);
    else if (data) {
      setChatMessages(prev => prev.some(item => item.id === data.id) ? prev : [...prev, data as TeamMessage].slice(-100));
      setChatDraft('');
    }
    setChatSending(false);
  };
  const sendAIMessage = async () => {
    const text = aiDraft.trim();
    if (!text || aiSending) return;
    const userMessage: AIChatMessage = { id: id(), role: 'user', content: text, createdAt: new Date().toISOString() };
    const next = [...aiMessages, userMessage];
    setAiMessages(next);
    setAiDraft('');
    setAiError('');
    setAiSending(true);
    try {
      const { data: authData, error: authError } = await supabase.auth.getSession();
      if (authError || !authData.session?.access_token) throw new Error('Сессия истекла. Войди в аккаунт снова.');
      const response = await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/music-team-chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', apikey: import.meta.env.VITE_SUPABASE_ANON_KEY, Authorization: `Bearer ${authData.session.access_token}` },
        body: JSON.stringify({ messages: next.slice(-16).map(({ role, content }) => ({ role, content })) }),
        signal: (() => { const controller = new AbortController(); window.setTimeout(() => controller.abort(), 60000); return controller.signal; })(),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || 'Не удалось получить ответ ИИ.');
      if (typeof data.reply !== 'string' || !data.reply.trim()) throw new Error('ИИ вернул пустой ответ.');
      const source = data.provider === 'local-bot' ? 'bot' : 'ai';
      setAiMessages(prev => [...prev, { id: id(), role: 'assistant', content: data.reply, createdAt: new Date().toISOString(), source }]);
    } catch (error) {
      const fallback = offlineMusicReply(text);
      setAiMessages(prev => [...prev, { id: id(), role: 'assistant', content: fallback, createdAt: new Date().toISOString(), source: 'bot' }]);
      setAiError('ИИ временно недоступен. Ответил резервный бот — без внешних ИИ и платных запросов.');
    } finally {
      setAiSending(false);
    }
  };
  const stopMetronome = () => {
    if (timerRef.current !== null) window.clearInterval(timerRef.current);
    timerRef.current = null; setMetronomeOn(false); setCurrentBeat(0); beatRef.current = 0;
    void audioRef.current?.close(); audioRef.current = null;
  };
  const startMetronome = async () => {
    stopMetronome();
    const AudioCtor = window.AudioContext || (window as typeof window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtor) { notify('Аудио не поддерживается этим браузером'); return; }
    const ctx = new AudioCtor();
    audioRef.current = ctx;
    try { await ctx.resume(); } catch { notify('Не удалось запустить звук'); return; }
    beatRef.current = 0;
    setCurrentBeat(1);
    // Первый удар сразу, последующие идут с выбранной длительностью доли.
    const osc = ctx.createOscillator(); const gain = ctx.createGain();
    osc.frequency.value = 1320;
    gain.gain.setValueAtTime(0.0001, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.24, ctx.currentTime + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.065);
    osc.connect(gain); gain.connect(ctx.destination); osc.start(); osc.stop(ctx.currentTime + 0.07);
    setMetronomeOn(true);
  };
  useEffect(() => {
    if (!metronomeOn || !audioRef.current) return;
    if (timerRef.current !== null) window.clearInterval(timerRef.current);
    const ctx = audioRef.current;
    const numerator = meter === 'free' ? 0 : Number(meter.split('/')[0]);
    timerRef.current = window.setInterval(() => {
      const beat = beatRef.current;
      const isAccent = meter !== 'free' && beat === 0;
      const osc = ctx.createOscillator(); const gain = ctx.createGain();
      osc.frequency.value = isAccent ? 1320 : 880;
      gain.gain.setValueAtTime(0.0001, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(isAccent ? 0.24 : 0.16, ctx.currentTime + 0.006);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.065);
      osc.connect(gain); gain.connect(ctx.destination); osc.start(); osc.stop(ctx.currentTime + 0.07);
      beatRef.current = meter === 'free' ? 0 : (beat + 1) % numerator;
      setCurrentBeat(meter === 'free' ? 0 : beatRef.current + 1);
    }, 60000 / bpm * (meter === 'free' ? 1 : 4 / Number(meter.split('/')[1])));
    return () => { if (timerRef.current !== null) window.clearInterval(timerRef.current); };
  }, [bpm, meter, metronomeOn]);

  const stopTuner = () => {
    if (tunerFrameRef.current !== null) cancelAnimationFrame(tunerFrameRef.current);
    tunerFrameRef.current = null;
    tunerStreamRef.current?.getTracks().forEach(track => track.stop());
    tunerStreamRef.current = null;
    void tunerContextRef.current?.close();
    tunerContextRef.current = null;
    setTunerOn(false);
  };
  const startTuner = async () => {
    setTunerError('');
    try {
      if (!navigator.mediaDevices?.getUserMedia) throw new Error('Микрофон недоступен. Открой приложение по HTTPS и разреши доступ к микрофону.');
      const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
      const context = new AudioContext();
      await context.resume();
      const source = context.createMediaStreamSource(stream);
      const analyser = context.createAnalyser();
      analyser.fftSize = 8192;
      analyser.smoothingTimeConstant = 0.15;
      source.connect(analyser);
      const buffer = new Float32Array(analyser.fftSize);
      tunerStreamRef.current = stream;
      tunerContextRef.current = context;
      setTunerOn(true);
      const noteNames = ['До','До♯','Ре','Ре♯','Ми','Фа','Фа♯','Соль','Соль♯','Ля','Ля♯','Си'];
      const update = () => {
        analyser.getFloatTimeDomainData(buffer);
        let rms = 0;
        for (let i=0;i<buffer.length;i++) rms += buffer[i]*buffer[i];
        rms = Math.sqrt(rms/buffer.length);
        if (rms > 0.008) {
          let bestLag = 0, bestCorrelation = 0;
          const minLag = Math.floor(context.sampleRate/1000);
          const maxLag = Math.min(Math.floor(context.sampleRate/30), buffer.length/2);
          for (let lag=minLag;lag<=maxLag;lag++) {
            let correlation = 0;
            for (let i=0;i<buffer.length-lag;i+=2) correlation += buffer[i]*buffer[i+lag];
            correlation /= (buffer.length-lag)/2;
            if (correlation > bestCorrelation) { bestCorrelation=correlation; bestLag=lag; }
          }
          if (bestLag && bestCorrelation > 0.01) {
            const frequency = context.sampleRate/bestLag;
            const midi = Math.round(69+12*Math.log2(frequency/440));
            const target = 440*Math.pow(2,(midi-69)/12);
            setTunerNote(noteNames[((midi%12)+12)%12] + (Math.floor(midi/12)-1));
            setTunerFrequency(frequency);
            setTunerCents(Math.round(1200*Math.log2(frequency/target)));
          }
        }
        tunerFrameRef.current = requestAnimationFrame(update);
      };
      update();
    } catch (error) {
      stopTuner();
      setTunerError(error instanceof Error ? error.message : 'Не удалось запустить тюнер');
    }
  };
  useEffect(() => () => {
    if (tunerFrameRef.current !== null) cancelAnimationFrame(tunerFrameRef.current);
    tunerStreamRef.current?.getTracks().forEach(track => track.stop());
    void tunerContextRef.current?.close();
  }, []);
  const startRecording = async () => {
    setRecordError('');
    try {
      if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) throw new Error('Запись аудио не поддерживается в этом WebView. Открой приложение в Chrome или разреши доступ к микрофону.');
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      const preferredMime = ['audio/webm;codecs=opus','audio/mp4','audio/webm'].find(type => MediaRecorder.isTypeSupported?.(type));
      const recorder = preferredMime ? new MediaRecorder(stream, { mimeType: preferredMime }) : new MediaRecorder(stream);
      const chunks: BlobPart[] = [];
      recorder.ondataavailable = event => { if (event.data.size) chunks.push(event.data); };
      recorder.onstop = () => {
        const blob = new Blob(chunks, { type: recorder.mimeType || 'audio/webm' });
        if (recordUrl) URL.revokeObjectURL(recordUrl);
        setRecordBlob(blob);
        setRecordUrl(URL.createObjectURL(blob));
        stream.getTracks().forEach(track => track.stop());
      };
      mediaRecorder.current = recorder; recorder.start(); setRecording(true);
    } catch (error) { setRecordError(error instanceof Error ? error.message : 'Не удалось начать запись'); }
  };
  const stopRecording = () => { mediaRecorder.current?.stop(); setRecording(false); };
  const saveRecordingToCloud = async () => {
    if (!recordBlob || savingRecording) return;
    setSavingRecording(true);
    try {
      const extension = recordBlob.type.includes('mp4') ? 'm4a' : recordBlob.type.includes('ogg') ? 'ogg' : 'webm';
      const createdAt = new Date().toISOString();
      const name = 'Репетиция ' + new Date(createdAt).toLocaleString('ru-RU').replace(/[.:]/g, '-') + '.' + extension;
      const path = bandId + '/' + id() + '-recording.' + extension;
      const { error } = await supabase.storage.from('music-team-audio').upload(path, recordBlob, { contentType: recordBlob.type || 'audio/webm', upsert: false });
      if (error) throw error;
      setAudioItems(prev => [{ id: id(), name, kind: recordBlob.type || 'audio/webm', createdAt, size: recordBlob.size, storagePath: path }, ...prev]);
      setTab('Аудиобанк');
      notify('Запись сохранена в общем аудиобанке группы');
    } catch (error) {
      notify('Не удалось сохранить запись: ' + (error instanceof Error ? error.message : 'ошибка загрузки'));
    } finally {
      setSavingRecording(false);
    }
  };

  return <div className={`mt-app ${/Android/i.test(navigator.userAgent) ? "mt-platform-android" : "mt-platform-web"}`}>
    <header className="mt-header">
      <div className="mt-brand"><div className="mt-logo">M<span>•</span></div><div><b>MUSIC-TEAM</b><small>МУЗЫКА СОЗДАЁТСЯ ВМЕСТЕ</small></div></div>
      <div className="mt-notifications-wrap">
        <button type="button" className="mt-notifications-trigger" aria-label="Уведомления" aria-expanded={notificationsOpen} onClick={() => setNotificationsOpen(value => !value)}>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9"/><path d="M10 21h4"/></svg>
          {notifications.some(item => !item.read_at) && <span className="mt-notifications-badge">{notifications.filter(item => !item.read_at).length > 9 ? '9+' : notifications.filter(item => !item.read_at).length}</span>}
        </button>
        {notificationsOpen && <div className="mt-notifications-popover" role="dialog" aria-label="Уведомления группы">
          <div className="mt-notifications-heading"><b>Уведомления</b><button type="button" onClick={() => void markAllNotificationsRead()}>Прочитать все</button></div>
          {notificationsError && <p className="mt-notifications-error">{notificationsError}</p>}
          {!notifications.length && <p className="mt-notifications-empty">Пока нет уведомлений</p>}
          {notifications.map(item => <button key={item.id} type="button" className={'mt-notification-item' + (item.read_at ? '' : ' unread')} onClick={() => void markNotificationRead(item)}>
            <span className="mt-notification-title"><b>{item.title}</b>{!item.read_at && <i />}</span>
            <span className="mt-notification-body">{item.body}</span>
            <span className="mt-notification-date">{new Date(item.created_at).toLocaleString('ru-RU')}</span>
          </button>)}
        </div>}
      </div>
      <div className="mt-profile-menu-wrap"><button type="button" className="mt-group mt-profile-shortcut" aria-expanded={groupMenuOpen} aria-haspopup="true" onClick={() => setGroupMenuOpen(value => !value)}><span className="mt-avatar-small">{activeMember?.avatarUrl?<img src={activeMember.avatarUrl} alt="" onError={()=>setMembers(prev=>prev.map(member=>member.id===activeMember.id?{...member,avatarUrl:undefined}:member))}/>:(activeMember?.name || 'М').slice(0,1).toUpperCase()}</span><span><b>{activeMember?.name || 'Профиль'}</b><small>{activeMember?.role || 'Участник'}</small></span><span className="mt-profile-chevron">{groupMenuOpen ? '⌃' : '⌄'}</span></button>{groupMenuOpen&&<div className="mt-group-dropdown" role="menu"><div className="mt-group-dropdown-title">МОИ ГРУППЫ</div>{availableTeams.map(item=><button type="button" role="menuitem" key={item.id} className={item.id===bandId?'active':''} disabled={item.id===bandId} onClick={()=>{setGroupMenuOpen(false);onSwitchBand(item.id);}}><span className="mt-group-option-name">{item.name}</span><small>{item.role}</small>{item.id===bandId&&<span className="mt-group-current">✓</span>}</button>)}{availableTeams.length===0&&<p>Группы не найдены</p>}{createGroupOpen?<div className="mt-create-group-inline"><input aria-label="Название новой группы" value={createGroupName} onChange={e=>setCreateGroupName(e.target.value)} placeholder="Название новой группы" onKeyDown={e=>{if(e.key==='Enter')void (async()=>{if(createGroupBusy)return;setCreateGroupBusy(true);setCreateGroupError('');try{await onCreateBand(createGroupName);setCreateGroupName('');setCreateGroupOpen(false);setGroupMenuOpen(false);}catch(err){setCreateGroupError(err instanceof Error?err.message:'Не удалось создать группу.');}finally{setCreateGroupBusy(false);}})();}}/><button type="button" disabled={createGroupBusy||createGroupName.trim().length<2} onClick={()=>void (async()=>{setCreateGroupBusy(true);setCreateGroupError('');try{await onCreateBand(createGroupName);setCreateGroupName('');setCreateGroupOpen(false);setGroupMenuOpen(false);}catch(err){setCreateGroupError(err instanceof Error?err.message:'Не удалось создать группу.');}finally{setCreateGroupBusy(false);}})()}>{createGroupBusy?'Создаём…':'Создать'}</button>{createGroupError&&<small role="alert">{createGroupError}</small>}<button type="button" className="mt-create-group-cancel" onClick={()=>{setCreateGroupOpen(false);setCreateGroupError('');}}>Отмена</button></div>:<button type="button" className="mt-group-dropdown-create" onClick={()=>setCreateGroupOpen(true)}>＋ Создать новую группу</button>}<button type="button" className="mt-group-dropdown-profile" onClick={()=>{setGroupMenuOpen(false);setTab('Кабинет');}}>Открыть кабинет</button></div>}</div><button className="mt-signout" onClick={onSignOut}>Выйти</button>
    </header>
    <main className="mt-main">
      <div className="mt-hero"><div><div className="mt-kicker">ТВОЯ ГРУППА · ТВОЙ ЗВУК</div><h1>Создавайте музыку.<br/><em>Растите вместе.</em></h1><p>Репетиции, идеи, записи и развитие коллектива — в одном месте.</p></div><div className="mt-hero-art"><span>♫</span><i/><b/></div></div>
      <button className="mt-ai-banner" onClick={()=>setTab('ИИ МУЗЫКАНТ')}><span className="mt-ai-symbol"><MusicIcon name="brain" size={24}/></span><span><b>ИИ МУЗЫКАНТ</b><small>Помощник группы · анализ партий · развитие звучания</small></span><strong>ОТКРЫТЬ →</strong></button><div className="mt-workspace"><label>ТЕКУЩИЙ КОЛЛЕКТИВ</label><input className="mt-group-input" value={group} onChange={e => setGroup(e.target.value)} aria-label="Название коллектива"/></div>
      <nav className="mt-tabs mt-nav-groups" aria-label="Основная навигация">
        <section className="mt-nav-group">
          <h3>ОБЗОР И МУЗЫКА</h3>
          <div className="mt-nav-group-buttons">
            {(['Главная','Музыка','Библиотека','Сет-лист'] as Tab[]).map(item => <button type="button" key={item} className={tab === item ? 'active' : ''} aria-current={tab === item ? 'page' : undefined} onClick={() => setTab(item)}><MusicIcon name={tabIcons[item]} size={18}/><span>{item}</span></button>)}
          </div>
        </section>
        <section className="mt-nav-group">
          <h3>РЕПЕТИЦИИ И СОБЫТИЯ</h3>
          <div className="mt-nav-group-buttons">
            {(['Репетиции','Концерты'] as Tab[]).map(item => <button type="button" key={item} className={tab === item ? 'active' : ''} aria-current={tab === item ? 'page' : undefined} onClick={() => setTab(item)}><MusicIcon name={tabIcons[item]} size={18}/><span>{item}</span></button>)}
          </div>
        </section>
        <section className="mt-nav-group">
          <h3>ТВОРЧЕСТВО И ИНСТРУМЕНТЫ</h3>
          <div className="mt-nav-group-buttons">
            {(['Инструменты','Дневник','Банк идей','Аудиобанк'] as Tab[]).map(item => <button type="button" key={item} className={tab === item ? 'active' : ''} aria-current={tab === item ? 'page' : undefined} onClick={() => setTab(item)}><MusicIcon name={tabIcons[item]} size={18}/><span>{item}</span></button>)}
          </div>
        </section>
        <section className="mt-nav-group">
          <h3>КОМАНДА И УПРАВЛЕНИЕ</h3>
          <div className="mt-nav-group-buttons">
            {(['Участники','Чат','Задачи','Цели','Статистика','Кабинет'] as Tab[]).map(item => <button type="button" key={item} className={tab === item ? 'active' : ''} aria-current={tab === item ? 'page' : undefined} onClick={() => setTab(item)}><MusicIcon name={tabIcons[item]} size={18}/><span>{item}</span></button>)}
          </div>
        </section>
        <section className="mt-nav-group mt-nav-ai-group">
          <h3>ИИ-ПОМОЩНИК</h3>
          <div className="mt-nav-group-buttons">
            <button type="button" className={tab === 'ИИ МУЗЫКАНТ' ? 'active' : ''} aria-current={tab === 'ИИ МУЗЫКАНТ' ? 'page' : undefined} onClick={() => setTab('ИИ МУЗЫКАНТ')}><MusicIcon name="brain" size={18}/><span>ИИ музыкант</span></button>
          </div>
        </section>
      </nav>

      {tab === 'Главная' && <section className="mt-view">
        <div className="mt-section-title"><div><label>РАБОЧАЯ ПАНЕЛЬ</label><h2>Привет, {activeMember?.name || 'музыкант'}</h2></div><span className="mt-local">● Облачная синхронизация включена</span></div>
        <div className="mt-stats"><div><b>{personalNotes.length}</b><span>Личных записей</span></div><div><b>{ideas.length}</b><span>Музыкальных идей</span></div><div><b>{goals.filter(g=>g.done).length}/{goals.length}</b><span>Целей выполнено</span></div></div>
        <div className="mt-panel"><div className="mt-section-title"><div><label>БЛИЖАЙШЕЕ</label><h2>Репетиции</h2></div><button className="mt-link" onClick={() => setTab('Репетиции')}>Все события →</button></div>{rehearsals.filter(r=>new Date(r.date).getTime()>=Date.now()).sort((a,b)=>new Date(a.date).getTime()-new Date(b.date).getTime()).slice(0,2).map(r=><div className="mt-list-row" key={r.id}><b>{r.title}</b><span>{dateLabel(r.date)}{r.place ? ' · '+r.place : ''}</span></div>)}{!rehearsals.some(r=>new Date(r.date).getTime()>=Date.now())&&<p className="mt-empty">Пока нет предстоящих репетиций. Добавь первую в календаре.</p>}</div>
        <div className="mt-panel"><div className="mt-section-title"><div><label>БЛИЖАЙШЕЕ</label><h2>Концерты</h2></div><button className="mt-link" onClick={() => setTab('Концерты')}>Все концерты →</button></div>{concerts.filter(c=>new Date(c.date).getTime()>=Date.now()).sort((a,b)=>new Date(a.date).getTime()-new Date(b.date).getTime()).slice(0,2).map(c=><div className="mt-list-row" key={c.id}><b>{c.title}</b><span>{dateLabel(c.date)}{c.place ? ' · '+c.place : ''}</span></div>)}{!concerts.some(c=>new Date(c.date).getTime()>=Date.now())&&<p className="mt-empty">Пока нет предстоящих концертов. Добавь первое выступление в разделе «Концерты».</p>}</div>
        <div className="mt-panel mt-group-activity"><div className="mt-section-title"><div><label>ОБЩАЯ ЛЕНТА</label><h2>События группы</h2></div><button className="mt-link" onClick={()=>setNotificationsOpen(true)}>Все уведомления →</button></div>{notifications.slice(0,6).map(item=><div className="mt-activity-row" key={item.id}><span className="mt-activity-dot"/><div><b>{item.title}</b><p>{item.body}</p><small>{new Date(item.created_at).toLocaleString('ru-RU')}</small></div></div>)}{!notifications.length&&<p className="mt-empty">Здесь будут появляться события группы: репетиции, концерты, песни, идеи и задачи.</p>}</div>
      </section>}

      {(tab === 'Дневник' || tab === 'Банк идей') && <section className="mt-view">
        <div className="mt-section-title"><div><label>{tab === 'Дневник' ? 'ЛИЧНЫЕ ЗАМЕТКИ' : 'ОБЩИЙ ТВОРЧЕСКИЙ ЗАПАС'}</label><h2>{tab === 'Дневник' ? 'Музыкальный дневник' : 'Банк идей'}</h2></div></div>
        <div className="mt-panel mt-form"><input value={noteTitle} onChange={e=>setNoteTitle(e.target.value)} placeholder={tab === 'Дневник' ? 'Название заметки или риффа' : 'Название идеи или песни'}/><textarea value={noteBody} onChange={e=>setNoteBody(e.target.value)} placeholder="Опиши идею, тональность, настроение, аккорды, ссылку на демо..."/><button className="mt-red-button" onClick={()=>saveNote(tab === 'Дневник' ? 'note' : 'idea')}>＋ Сохранить {tab === 'Дневник' ? 'заметку' : 'идею'}</button></div>
        <div className="mt-items">{(tab === 'Дневник' ? personalNotes : ideas).map(item=><article className="mt-item" key={item.id}><div><label>{dateLabel(item.createdAt)}</label><h3>{item.title}</h3><p>{item.body || 'Без описания'}</p></div><button onClick={()=>tab==='Дневник'?setNotes(prev=>prev.filter(x=>x.id!==item.id)):setIdeas(prev=>prev.filter(x=>x.id!==item.id))}>Удалить</button></article>)}</div>
        {(tab === 'Дневник' ? personalNotes : ideas).length===0 && <p className="mt-empty">Здесь пока пусто. Добавь первую запись выше.</p>}
      </section>}

      {tab === 'Цели' && <section className="mt-view"><div className="mt-section-title"><div><label>ДВИЖЕНИЕ ВПЕРЁД</label><h2>Цели коллектива</h2></div><span className="mt-local">{goals.filter(g=>g.done).length} / {goals.length}</span></div><div className="mt-panel mt-inline-form"><input value={goalTitle} onChange={e=>setGoalTitle(e.target.value)} onKeyDown={e=>e.key==='Enter'&&addGoal()} placeholder="Например: подготовить 8 песен к концерту"/><button className="mt-red-button" onClick={addGoal}>Добавить</button></div><div className="mt-items">{goals.map(g=><div className="mt-goal" key={g.id}><input type="checkbox" checked={g.done} onChange={()=>setGoals(prev=>prev.map(x=>x.id===g.id?{...x,done:!x.done}:x))}/><span className={g.done?'done':''}>{g.title}</span><button onClick={()=>setGoals(prev=>prev.filter(x=>x.id!==g.id))}>×</button></div>)}</div>{goals.length===0&&<p className="mt-empty">Добавь первую цель группы.</p>}</section>}

      {tab === 'Музыка' && <section className="mt-view">
        <div className="mt-section-title"><div><label>МУЗЫКАЛЬНОЕ ПРОСТРАНСТВО</label><h2>Музыка группы</h2><p className="mt-hint">Общая картина музыкальной работы коллектива.</p></div></div>
        <div className="mt-stats"><div><b>{songs.length}</b><span>Песен в библиотеке</span></div><div><b>{setlist.length}</b><span>Позиций в сет-листе</span></div><div><b>{audioItems.length}</b><span>Аудиозаписей</span></div><div><b>{ideas.length}</b><span>Идей группы</span></div></div>
        <div className="mt-panel"><div className="mt-section-title"><div><label>МУЗЫКАЛЬНЫЙ МАТЕРИАЛ</label><h2>Последние песни</h2></div></div>{songs.length ? <div className="mt-items">{songs.slice(-4).reverse().map(song=><article className="mt-item" key={song.id}><div><h3>{song.title}</h3><p>{[song.artist,song.key,song.bpm ? song.bpm+' BPM' : ''].filter(Boolean).join(' · ') || 'Детали пока не заполнены'}</p></div><span>{song.progress}%</span></article>)}</div> : <p className="mt-empty">Библиотека песен пока пуста.</p>}</div>
        <div className="mt-panel"><div className="mt-section-title"><div><label>ПЛАН РАБОТЫ</label><h2>Ближайшие события</h2></div></div>{[...rehearsals.map(item=>({...item,kind:'Репетиция'})),...concerts.map(item=>({...item,kind:'Концерт'}))].filter(item=>new Date(item.date).getTime()>=Date.now()).sort((a,b)=>new Date(a.date).getTime()-new Date(b.date).getTime()).slice(0,5).map(item=><div className="mt-list-row" key={item.kind+item.id}><b>{item.title}</b><span>{item.kind} · {dateLabel(item.date)}{item.place?' · '+item.place:''}</span></div>)}{![...rehearsals,...concerts].some(item=>new Date(item.date).getTime()>=Date.now())&&<p className="mt-empty">Предстоящих репетиций и концертов пока нет.</p>}</div>
        <div className="mt-panel"><div className="mt-section-title"><div><label>ЗАПИСИ</label><h2>Недавнее аудио</h2></div></div>{audioItems.length ? <div className="mt-items">{audioItems.slice(-4).reverse().map(item=><article className="mt-item" key={item.id}><div><h3>{item.name}</h3><p>{item.kind} · {new Date(item.createdAt).toLocaleDateString('ru-RU')}</p></div></article>)}</div> : <p className="mt-empty">В аудиобанке пока нет записей.</p>}</div>
      </section>}
      {tab === 'ИИ МУЗЫКАНТ' && <section className="mt-view">
        <div className="mt-section-title"><div><label>ЦИФРОВОЙ УЧАСТНИК КОЛЛЕКТИВА</label><h2>ИИ МУЗЫКАНТ</h2></div><span className="mt-local">МУЗЫКАЛЬНЫЙ НАСТАВНИК</span></div>
        <div className="mt-ai-hero"><div className="mt-ai-orb"><MusicIcon name="brain" size={38}/></div><div><h3>Твой музыкальный наставник</h3><p>Помогает с теорией, практикой, ритмом, аранжировками, партиями и развитием группы. Задавай вопросы простым языком.</p></div></div>
        <div className="mt-ai-chat">
          <div className="mt-ai-chat-head"><span className="mt-ai-status-dot"/> <div><b>ИИ МУЗЫКАНТ</b><small>ИИ автоматически переключается на резервного бота при сбое</small></div><button type="button" onClick={()=>{setAiMessages([]);setAiError('');}}>Очистить чат</button></div>
          <div className="mt-ai-messages">
            {!aiMessages.length && <div className="mt-ai-welcome"><span>♫</span><b>С чего начнём?</b><p>Могу помочь разобрать музыкальную теорию, подобрать упражнения, улучшить ритм, подготовить сет-лист или придумать аранжировку.</p><div className="mt-ai-suggestions">{['Как улучшить чувство ритма?','Помоги придумать структуру рок-песни','Как басу и барабанам играть плотнее вместе?'].map(q=><button type="button" key={q} onClick={()=>setAiDraft(q)}>{q}</button>)}</div></div>}
            {aiMessages.map(message=><article key={message.id} className={'mt-ai-message '+message.role}><span>{message.role==='user'?'ТЫ':message.source==='bot'?'РЕЗЕРВНЫЙ БОТ':'ИИ МУЗЫКАНТ'}</span><p>{message.content}</p></article>)}
            {aiSending&&<article className="mt-ai-message assistant"><span>ИИ МУЗЫКАНТ</span><p className="mt-ai-typing">Подбираю музыкальный ответ…</p></article>}
          </div>
          {aiError&&<p className="mt-ai-error">{aiError}</p>}
          <form className="mt-ai-compose" onSubmit={e=>{e.preventDefault();void sendAIMessage();}}>
            <textarea value={aiDraft} onChange={e=>setAiDraft(e.target.value)} onKeyDown={e=>{if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();void sendAIMessage();}}} placeholder="Напиши вопрос о музыке, инструменте или репетиции…" rows={2}/>
            <button className="mt-red-button" type="submit" disabled={!aiDraft.trim()||aiSending}>{aiSending?'Отправка…':'Отправить ↑'}</button>
          </form>
          <p className="mt-ai-footnote">История ИИ-чата сохраняется в твоём аккаунте и синхронизируется между устройствами. Не отправляй личные и конфиденциальные данные.</p>
        </div>
      </section>}
      {tab === 'Концерты' && <section className="mt-view"><div className="mt-event-switch" role="tablist" aria-label="Календарь событий"><button type="button" role="tab" aria-selected="true" className="active">Концерты</button><button type="button" role="tab" aria-selected="false" onClick={()=>setTab('Репетиции')}>Репетиции</button></div><div className="mt-section-title"><div><label>СЦЕНА И ВЫСТУПЛЕНИЯ</label><h2>Календарь концертов</h2></div><span className="mt-local">{concerts.length} запланировано</span></div>
        <div className="mt-panel mt-calendar-panel"><div className="mt-calendar-heading"><button aria-label="Предыдущий месяц" onClick={()=>setConcertCalendarMonth(m=>new Date(m.getFullYear(),m.getMonth()-1,1))}>‹</button><h3>{concertCalendarMonth.toLocaleDateString('ru-RU',{month:'long',year:'numeric'})}</h3><button aria-label="Следующий месяц" onClick={()=>setConcertCalendarMonth(m=>new Date(m.getFullYear(),m.getMonth()+1,1))}>›</button></div><div className="mt-calendar-grid mt-calendar-weekdays">{['Пн','Вт','Ср','Чт','Пт','Сб','Вс'].map(day=><span key={day}>{day}</span>)}</div><div className="mt-calendar-grid">{concertCalendarDays.map(cell=>{const hasEvent=concerts.some(item=>item.date.slice(0,10)===cell.date);return <button key={cell.date} className={'mt-calendar-day'+(!cell.current?' outside':'')+(selectedConcertCalendarDate===cell.date?' selected':'')+(hasEvent?' has-event':'')} onClick={()=>{setSelectedConcertCalendarDate(cell.date);setConcertDate(cell.date+'T19:00');}}><span>{cell.day}</span>{hasEvent&&<i/>}</button>;})}</div><div className="mt-calendar-legend"><span><i/> Запланирован концерт</span><button onClick={()=>{const now=new Date();const today=[now.getFullYear(),String(now.getMonth()+1).padStart(2,'0'),String(now.getDate()).padStart(2,'0')].join('-');setSelectedConcertCalendarDate(today);setConcertCalendarMonth(new Date(now.getFullYear(),now.getMonth(),1));setConcertDate(today+'T19:00');}}>Сегодня</button></div></div>
        <div className="mt-panel mt-form"><label>{editingConcertId ? 'РЕДАКТИРОВАТЬ КОНЦЕРТ' : '＋ ДОБАВИТЬ КОНЦЕРТ'}</label><p className="mt-hint">Выбрана дата: {new Date(selectedConcertCalendarDate+'T12:00:00').toLocaleDateString('ru-RU',{day:'numeric',month:'long',year:'numeric'})}. Выбери день в календаре, затем заполни данные выступления.</p><input aria-label="Название концерта" value={concertTitle} onChange={e=>setConcertTitle(e.target.value)} placeholder="Название концерта или мероприятия *"/><input aria-label="Дата и время концерта" type="datetime-local" value={concertDate} onChange={e=>{setConcertDate(e.target.value);if(e.target.value)setSelectedConcertCalendarDate(e.target.value.slice(0,10));}}/><input aria-label="Площадка концерта" value={concertPlace} onChange={e=>setConcertPlace(e.target.value)} placeholder="Площадка / адрес (например, клуб, город)"/><textarea aria-label="Дополнительная информация о концерте" value={concertDetails} onChange={e=>setConcertDetails(e.target.value)} placeholder="Дополнительно: время сбора, контакты организатора, технические детали…"/><div className="mt-inline-form"><button className="mt-red-button" type="button" onClick={addConcert}>{editingConcertId ? 'Сохранить изменения' : '＋ Сохранить концерт'}</button>{editingConcertId&&<button type="button" onClick={()=>{setEditingConcertId(null);setConcertTitle('');setConcertDate('');setConcertPlace('');setConcertDetails('');}}>Отмена</button>}</div><p className="mt-hint">* Название и дата обязательны. Данные синхронизируются между участниками этой группы.</p></div>
        <div className="mt-panel"><div className="mt-section-title"><div><label>ВЫБРАННЫЙ ДЕНЬ</label><h2>{new Date(selectedConcertCalendarDate+'T12:00:00').toLocaleDateString('ru-RU',{day:'numeric',month:'long'})}</h2></div><span className="mt-local">{selectedDayConcerts.length} концертов</span></div>{selectedDayConcerts.length?selectedDayConcerts.map(concert=><div className="mt-list-row" key={concert.id}><span><b>{concert.title}</b><small>{dateLabel(concert.date)}{concert.place?' · '+concert.place:''}</small></span><button onClick={()=>editConcert(concert)}>Изменить</button><button onClick={()=>setConcerts(prev=>prev.filter(item=>item.id!==concert.id))}>Удалить</button></div>):<p className="mt-empty">На этот день концертов пока нет. Выбери дату и добавь выступление выше.</p>}</div>
        <div className="mt-panel"><div className="mt-section-title"><div><label>АФИША ГРУППЫ</label><h2>Все запланированные выступления</h2></div></div>{concerts.length? <div className="mt-items">{concerts.map(concert=><article className="mt-item mt-concert-card" key={concert.id}><div><label>{dateLabel(concert.date)}</label><h3>{concert.title}</h3><p>{concert.place||'Площадка пока не указана'}</p>{concert.details&&<p>{concert.details}</p>}</div><div><button type="button" onClick={()=>editConcert(concert)}>Изменить</button><button type="button" onClick={()=>setConcerts(prev=>prev.filter(item=>item.id!==concert.id))}>Удалить</button></div></article>)}</div>:<p className="mt-empty">Концертов пока нет. Чтобы добавить первое выступление, выбери дату в календаре и заполни форму выше.</p>}</div></section>}
      {tab === 'Чат' && <section className="mt-view"><div className="mt-section-title"><div><label>ОБЩЕНИЕ КОЛЛЕКТИВА</label><h2>Чат группы</h2></div><span className="mt-local">{chatMessages.length} сообщений</span></div><div className="mt-panel"><div className="mt-items">{chatMessages.map(message=><article className="mt-item" key={message.id}><div><label>{members.find(member=>member.id===message.sender_id)?.name||'Участник'} · {dateLabel(message.created_at)}</label><p>{message.body}</p></div>{(message.sender_id===userId||isAdmin)&&<button onClick={async()=>{const {error}=await supabase.from('music_team_messages').delete().eq('id',message.id);if(error)setChatError('Не удалось удалить сообщение: '+error.message);else setChatMessages(prev=>prev.filter(item=>item.id!==message.id));}}>Удалить</button>}</article>)}</div>{!chatMessages.length&&<p className="mt-empty">Сообщений пока нет. Напиши первое сообщение группе.</p>}{chatError&&<p className="mt-error">{chatError}</p>}<div className="mt-inline-form"><input value={chatDraft} maxLength={4000} onChange={e=>setChatDraft(e.target.value)} onKeyDown={e=>{if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();void sendChatMessage();}}} placeholder="Сообщение участникам группы…"/><button className="mt-red-button" disabled={chatSending||!chatDraft.trim()} onClick={()=>void sendChatMessage()}>{chatSending?'Отправка…':'Отправить'}</button></div><p className="mt-hint">История последних 100 сообщений синхронизируется у участников группы.</p></div></section>}
      {tab === 'Задачи' && <section className="mt-view"><div className="mt-section-title"><div><label>ОБЩИЙ ПЛАН КОЛЛЕКТИВА</label><h2>Задачи группы</h2></div><span className="mt-local">{teamTasks.filter(task=>task.done).length}/{teamTasks.length} выполнено</span></div><div className="mt-panel mt-inline-form"><input value={teamTaskTitle} onChange={e=>setTeamTaskTitle(e.target.value)} onKeyDown={e=>e.key==='Enter'&&addTeamTask()} placeholder="Что нужно сделать группе?"/><select value={teamTaskMemberId} onChange={e=>setTeamTaskMemberId(e.target.value)}><option value="">Ответственный</option>{members.map(member=><option key={member.id} value={member.id}>{member.name}</option>)}</select><input type="date" value={teamTaskDueDate} onChange={e=>setTeamTaskDueDate(e.target.value)} aria-label="Срок выполнения"/><button className="mt-red-button" onClick={addTeamTask}>Добавить задачу</button></div><div className="mt-items">{teamTasks.map(task=><div className="mt-goal" key={task.id}><input type="checkbox" checked={task.done} onChange={()=>setTeamTasks(prev=>prev.map(item=>item.id===task.id?{...item,done:!item.done}:item))}/><span className={task.done?'done':''}>{task.title}<small style={{display:'block',opacity:.65}}>{members.find(member=>member.id===task.memberId)?.name||'Без ответственного'}{task.dueDate?' · до '+new Date(task.dueDate+'T00:00:00').toLocaleDateString('ru-RU'):''}</small></span><button onClick={()=>setTeamTasks(prev=>prev.filter(item=>item.id!==task.id))}>×</button></div>)}</div>{teamTasks.length===0&&<p className="mt-empty">Общих задач пока нет. Добавьте первую задачу коллектива.</p>}<div className="mt-section-title" style={{marginTop:28}}><div><label>ЛИЧНЫЙ ПЛАН</label><h2>Мои задачи · {activeMember?.name}</h2></div><span className="mt-local">{personalTasks.filter(task=>task.done).length}/{personalTasks.length} выполнено</span></div><div className="mt-panel mt-inline-form"><input value={taskTitle} onChange={e=>setTaskTitle(e.target.value)} onKeyDown={e=>e.key==='Enter'&&addMemberTask()} placeholder="Личная музыкальная задача"/><button className="mt-red-button" onClick={addMemberTask}>Добавить</button></div><div className="mt-items">{personalTasks.map(task=><div className="mt-goal" key={task.id}><input type="checkbox" checked={task.done} onChange={()=>setMemberTasks(prev=>prev.map(item=>item.id===task.id?{...item,done:!item.done}:item))}/><span className={task.done?'done':''}>{task.title}</span><button onClick={()=>setMemberTasks(prev=>prev.filter(item=>item.id!==task.id))}>×</button></div>)}</div></section>}
      {tab === 'Статистика' && <section className="mt-view"><div className="mt-section-title"><div><label>ДИНАМИКА КОЛЛЕКТИВА</label><h2>Статистика</h2></div></div><div className="mt-stats"><div><b>{rehearsals.length}</b><span>Репетиций запланировано</span></div><div><b>{ideas.length}</b><span>Идей сохранено</span></div><div><b>{goals.filter(g=>g.done).length}/{goals.length}</b><span>Целей выполнено</span></div></div></section>}
      {tab === 'Участники' && <section className="mt-view"><div className="mt-section-title"><div><label>СОСТАВ КОЛЛЕКТИВА</label><h2>Участники группы</h2></div><span className="mt-local">{members.length} проф.</span></div><div className="mt-member-list">{members.map(member=><div key={member.id} className={'mt-member-card'+(member.id===userId?' active':'')}><span className="mt-member-avatar-wrap"><span className="mt-member-avatar">{member.avatarUrl?<img src={member.avatarUrl} alt="" onError={()=>setMembers(prev=>prev.map(item=>item.id===member.id?{...item,avatarUrl:undefined}:item))}/>:member.name.slice(0,1).toUpperCase()}</span><i className={'mt-presence-dot'+(onlineMemberIds.has(member.id)?' online':'')} aria-label={onlineMemberIds.has(member.id)?'В сети':'Не в сети'} title={onlineMemberIds.has(member.id)?'В сети':'Не в сети'}/></span><span className="mt-member-meta"><b>{member.name}{member.id===userId?' · Вы':''}</b><small>{member.role} · {member.instrument || 'Инструмент не указан'}</small><small className="mt-presence-label">{onlineMemberIds.has(member.id)?'В сети':'Не в сети'}</small>{member.phone&&<small>{member.phone}</small>}</span></div>)}</div>{isAdmin&&<><div className="mt-panel mt-form"><label>ПРИГЛАСИТЬ ПО EMAIL</label><p className="mt-hint">Укажи email участника. Приглашение действует 7 дней. После регистрации и подтверждения почты участник сможет вступить в группу.</p><input type="email" value={inviteEmail} onChange={e=>setInviteEmail(e.target.value)} placeholder="Email участника"/><select value={inviteRole} onChange={e=>setInviteRole(e.target.value)}><option>Участник</option><option>Вокалист</option><option>Гитарист</option><option>Бас-гитарист</option><option>Барабанщик</option><option>Клавишник</option><option>Менеджер</option></select><button className="mt-red-button" disabled={inviteBusy||!inviteEmail.trim()} onClick={()=>void sendInvitation()}>{inviteBusy?'Создаём…':'＋ Создать приглашение по email'}</button>{inviteLink&&<div className="mt-auth-message">Ссылка для участника: <input readOnly value={inviteLink}/><button className="mt-link" onClick={()=>{void (async()=>{try{await navigator.clipboard.writeText(inviteLink);notify('Ссылка скопирована');}catch{notify('Не удалось скопировать ссылку');}})();}}>Скопировать</button></div>}</div><div className="mt-panel mt-form"><label>ОДНА ССЫЛКА ДЛЯ ВСЕЙ ГРУППЫ</label><p className="mt-hint">Создай одну общую ссылку и отправь её всем участникам в VK, мессенджере или любым другим способом. Каждый человек сможет самостоятельно вступить в эту группу по одной и той же ссылке. Ссылка действует 7 дней и подходит для многократного использования. Для вступления нужно войти в MUSIC-TEAM по email.</p><button className="mt-red-button" disabled={inviteBusy} onClick={()=>void createVkInvitation()}>{inviteBusy?'Создаём…':'＋ Создать общую ссылку для всех'}</button>{vkInviteLink&&<div className="mt-auth-message"><input readOnly value={vkInviteLink}/><button className="mt-link" onClick={()=>void shareVkInvitation()}>Отправить через VK</button><button className="mt-link" onClick={()=>{void (async()=>{try{await navigator.clipboard.writeText(vkInviteLink);notify('Ссылка скопирована');}catch{notify('Не удалось скопировать ссылку');}})();}}>Скопировать ссылку</button></div>}</div></>}</section>}
      {tab === 'Кабинет' && <section className="mt-view"><div className="mt-section-title"><div><label>ПЕРСОНАЛЬНОЕ ПРОСТРАНСТВО</label><h2>Личный кабинет</h2></div><span className="mt-local">ЛИЧНЫЙ АККАУНТ</span></div>{activeMember&&<><div className="mt-cabinet-hero"><div className="mt-cabinet-avatar">{activeMember.avatarUrl?<img src={activeMember.avatarUrl} alt="Фото профиля" onError={()=>setMembers(prev=>prev.map(member=>member.id===activeMember.id?{...member,avatarUrl:undefined}:member))}/>:activeMember.name.slice(0,1).toUpperCase()}</div><div><h3>{activeMember.name}</h3><p>{activeMember.instrument || activeMember.role || 'Музыкант коллектива'}</p><small>{group} · {activeMember.role} · В группе с {new Date(activeMember.joinedAt).toLocaleDateString('ru-RU')}</small>{activeMember.phone&&<small>{activeMember.phone}</small>}</div></div><div className="mt-panel mt-form"><label>МОЙ ПРОФИЛЬ</label><label>ФОТО ПРОФИЛЯ</label><input type="file" accept="image/jpeg,image/png,image/webp,image/avif" onChange={e=>{const file=e.currentTarget.files?.[0];if(file)void uploadAvatar(file);e.currentTarget.value='';}}/><input value={activeMember.name} onChange={e=>updateActiveMember('name',e.target.value)} placeholder="Имя"/><p className="mt-hint">Роль в группе: {activeMember.role}</p><input value={activeMember.instrument} onChange={e=>updateActiveMember('instrument',e.target.value)} placeholder="Инструмент"/><textarea value={activeMember.bio} onChange={e=>updateActiveMember('bio',e.target.value)} placeholder="О себе, музыкальные интересы, опыт и цели"/><button className="mt-red-button" onClick={()=>{void onProfileChange(activeMember.name,activeMember.instrument,activeMember.bio);notify('Профиль сохранён');}}>Сохранить профиль</button></div><div className="mt-stats"><div><b>{personalNotes.length}</b><span>Мои записи</span></div><div><b>{personalTasks.length}</b><span>Мои задачи</span></div><div><b>{personalTasks.filter(task=>task.done).length}</b><span>Выполнено</span></div></div><div className="mt-panel mt-form"><label>БЫСТРЫЕ ПЕРЕХОДЫ</label><div className="mt-cabinet-actions"><button onClick={()=>setTab('Дневник')}><MusicIcon name="note"/>Мой дневник</button><button onClick={()=>setTab('Задачи')}><MusicIcon name="task"/>Мои задачи</button><button onClick={()=>setTab('Инструменты')}><MusicIcon name="tools"/>Практика</button></div></div><button className="mt-link mt-switch-member" onClick={()=>setTab('Участники')}>Сменить участника / открыть другой кабинет →</button></>}</section>}
      {tab === 'Репетиции' && <section className="mt-view"><div className="mt-event-switch" role="tablist" aria-label="Календарь событий"><button type="button" role="tab" aria-selected="false" onClick={()=>setTab('Концерты')}>Концерты</button><button type="button" role="tab" aria-selected="true" className="active">Репетиции</button></div><div className="mt-section-title"><div><label>ПЛАНИРОВАНИЕ</label><h2>Календарь репетиций</h2></div><button className="mt-link" onClick={()=>setRehearsalMode(v=>!v)}>{rehearsalMode?'Закрыть режим':'Режим репетиции'}</button></div>
        <div className="mt-panel mt-calendar-panel"><div className="mt-calendar-heading"><button aria-label="Предыдущий месяц" onClick={()=>setCalendarMonth(m=>new Date(m.getFullYear(),m.getMonth()-1,1))}>‹</button><h3>{calendarMonth.toLocaleDateString('ru-RU',{month:'long',year:'numeric'})}</h3><button aria-label="Следующий месяц" onClick={()=>setCalendarMonth(m=>new Date(m.getFullYear(),m.getMonth()+1,1))}>›</button></div><div className="mt-calendar-grid mt-calendar-weekdays">{['Пн','Вт','Ср','Чт','Пт','Сб','Вс'].map(day=><span key={day}>{day}</span>)}</div><div className="mt-calendar-grid">{calendarDays.map(cell=>{const hasEvent=rehearsals.some(item=>item.date.slice(0,10)===cell.date);return <button key={cell.date} className={'mt-calendar-day'+(!cell.current?' outside':'')+(selectedCalendarDate===cell.date?' selected':'')+(hasEvent?' has-event':'')} onClick={()=>{setSelectedCalendarDate(cell.date);setEventDate(cell.date+'T19:00');}}><span>{cell.day}</span>{hasEvent&&<i/>}</button>;})}</div><div className="mt-calendar-legend"><span><i/> Запланирована репетиция</span><button onClick={()=>{const now=new Date();const today=`${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,'0')}-${String(now.getDate()).padStart(2,'0')}`;setSelectedCalendarDate(today);setCalendarMonth(new Date(now.getFullYear(),now.getMonth(),1));setEventDate(today+'T19:00');}}>Сегодня</button></div></div>
        <div className="mt-panel mt-form"><label>{editingRehearsalId ? 'РЕДАКТИРОВАТЬ РЕПЕТИЦИЮ' : 'ДОБАВИТЬ РЕПЕТИЦИЮ'}</label><p className="mt-hint">Выбрана дата: {new Date(selectedCalendarDate+'T12:00:00').toLocaleDateString('ru-RU',{day:'numeric',month:'long',year:'numeric'})}</p><input value={eventTitle} onChange={e=>setEventTitle(e.target.value)} placeholder="Название репетиции"/><input type="datetime-local" value={eventDate} onChange={e=>{setEventDate(e.target.value);if(e.target.value)setSelectedCalendarDate(e.target.value.slice(0,10));}}/><input value={eventPlace} onChange={e=>setEventPlace(e.target.value)} placeholder="Место проведения (необязательно)"/><div className="mt-inline-form"><button className="mt-red-button" onClick={addRehearsal}>{editingRehearsalId ? 'Сохранить изменения' : '＋ Отметить репетицию'}</button>{editingRehearsalId&&<button onClick={()=>{setEditingRehearsalId(null);setEventTitle('');setEventDate('');setEventPlace('');}}>Отмена</button>}</div></div>
        <div className="mt-panel"><div className="mt-section-title"><div><label>ВЫБРАННЫЙ ДЕНЬ</label><h2>{new Date(selectedCalendarDate+'T12:00:00').toLocaleDateString('ru-RU',{day:'numeric',month:'long'})}</h2></div><span className="mt-local">{selectedDayRehearsals.length} событий</span></div>{selectedDayRehearsals.length?selectedDayRehearsals.map(r=><div className="mt-list-row" key={r.id}><span><b>{r.title}</b><small>{dateLabel(r.date)}{r.place?' · '+r.place:''}</small></span><button onClick={()=>setRehearsals(prev=>prev.filter(x=>x.id!==r.id))}>Удалить</button></div>):<p className="mt-empty">На этот день репетиций пока нет. Выбери время и добавь её выше.</p>}</div>
        {rehearsalMode&&<div className="mt-panel"><label>ПЛАН РЕПЕТИЦИИ · ГОТОВНОСТЬ ПЕСЕН</label>{songs.map(song=><div className="mt-goal" key={song.id}><input type="checkbox" checked={rehearsalChecks.includes(song.id)} onChange={()=>setRehearsalChecks(prev=>prev.includes(song.id)?prev.filter(x=>x!==song.id):[...prev,song.id])}/><span>{song.title}</span><small>{song.progress}%</small></div>)}{!songs.length&&<p className="mt-empty">Добавь песни в библиотеку.</p>}<p className="mt-hint">Отмечено: {rehearsalChecks.length} из {songs.length}</p></div>}
        <div className="mt-panel"><div className="mt-section-title"><div><label>ВСЕ СОБЫТИЯ</label><h2>План репетиций</h2></div><span className="mt-local">{rehearsals.length}</span></div><div className="mt-items">{rehearsals.map(r=><article className="mt-item" key={r.id}><div><label>{dateLabel(r.date)}</label><h3>{r.title}</h3><p>{r.place||'Место не указано'}</p></div><div><button onClick={()=>editRehearsal(r)}>Изменить</button><button onClick={()=>setRehearsals(prev=>prev.filter(x=>x.id!==r.id))}>Удалить</button></div></article>)}</div>{!rehearsals.length&&<p className="mt-empty">Пока нет запланированных репетиций.</p>}</div></section>}


      {tab === 'Библиотека' && <section className="mt-view"><div className="mt-section-title"><div><label>КАТАЛОГ КОМПОЗИЦИЙ</label><h2>Библиотека песен</h2></div><span className="mt-local">{songs.length} песен</span></div><div className="mt-panel mt-form"><label>НОВАЯ КОМПОЗИЦИЯ</label><input value={songTitle} onChange={e=>setSongTitle(e.target.value)} placeholder="Название песни *"/><input value={songArtist} onChange={e=>setSongArtist(e.target.value)} placeholder="Автор / источник"/><div className="mt-inline-form"><input value={songKey} onChange={e=>setSongKey(e.target.value)} placeholder="Тональность"/><input type="number" min="1" max="300" value={songBpm} onChange={e=>setSongBpm(e.target.value)} placeholder="BPM"/></div><input value={songStructure} onChange={e=>setSongStructure(e.target.value)} placeholder="Структура: интро · куплет · припев · соло"/><textarea value={songLyrics} onChange={e=>setSongLyrics(e.target.value)} placeholder="Текст песни / аккорды"/><textarea value={songNotes} onChange={e=>setSongNotes(e.target.value)} placeholder="Заметки по аранжировке и партиям"/><button className="mt-red-button" onClick={addSong}>＋ Добавить песню</button></div><div className="mt-items">{songs.map(song=><article className="mt-item" key={song.id}><div><label>{song.key||'Тональность не указана'} {song.bpm ? ' · '+song.bpm+' BPM' : ''}</label><h3>{song.title}</h3><p>{song.artist||'Автор не указан'}{song.structure?' · '+song.structure:''}</p>{song.lyrics&&<p>{song.lyrics}</p>}{song.notes&&<p>{song.notes}</p>}<div className="mt-song-progress"><span>Готовность: {song.progress}%</span><input type="range" min="0" max="100" value={song.progress} onChange={e=>setSongs(prev=>prev.map(x=>x.id===song.id?{...x,progress:Number(e.target.value)}:x))}/></div></div><div><button onClick={()=>setSetlist(prev=>prev.includes(song.id)?prev:[...prev,song.id])}>＋ В сет-лист</button><button onClick={()=>setSongs(prev=>prev.filter(x=>x.id!==song.id))}>Удалить</button></div></article>)}</div>{!songs.length&&<p className="mt-empty">Добавь первую композицию в каталог.</p>}</section>}
      {tab === 'Сет-лист' && <section className="mt-view"><div className="mt-section-title"><div><label>ПРОГРАММА ВЫСТУПЛЕНИЯ</label><h2>Сет-лист</h2></div><span className="mt-local">{setlist.length} треков</span></div><div className="mt-panel"><p className="mt-hint">Добавляй композиции из библиотеки и расставляй их в порядке выступления.</p>{setlist.map((sid,index)=>{const song=songs.find(x=>x.id===sid);return song?<div className="mt-list-row" key={sid}><b>{index+1}. {song.title}</b><span>{song.bpm? song.bpm+' BPM':''} <button className="mt-link" onClick={()=>setSetlist(prev=>{const a=[...prev];if(index>0)[a[index-1],a[index]]=[a[index],a[index-1]];return a;})}>↑</button> <button className="mt-link" onClick={()=>setSetlist(prev=>{const a=[...prev];if(index<a.length-1)[a[index+1],a[index]]=[a[index],a[index+1]];return a;})}>↓</button> <button className="mt-link" onClick={()=>setSetlist(prev=>prev.filter(x=>x!==sid))}>Убрать</button></span></div>:null;})}{!setlist.length&&<p className="mt-empty">Сет-лист пока пуст. Добавь песни из библиотеки.</p>}</div></section>}
      {tab === 'Аудиобанк' && <section className="mt-view"><div className="mt-section-title"><div><label>ДЕМО И ЗАПИСИ</label><h2>Аудиобанк</h2></div><span className="mt-local">Облачный доступ группы</span></div><div className="mt-panel mt-form"><label>ДОБАВИТЬ АУДИОФАЙЛ</label><input type="file" accept="audio/*" onChange={async e=>{const input=e.currentTarget;const file=input.files?.[0];if(!file)return;if(file.size>50*1024*1024){notify("Файл больше лимита 50 МБ");input.value="";return;}const path=`${bandId}/${id()}-${file.name.replace(/[^\w.\-а-яА-ЯёЁ]/g,"_")}`;notify("Загружаю аудиофайл в облако…");const {error}=await supabase.storage.from("music-team-audio").upload(path,file,{contentType:file.type||"application/octet-stream",upsert:false});if(error){notify("Не удалось загрузить аудио: "+error.message);input.value="";return;}setAudioItems(prev=>[{id:id(),name:file.name,kind:file.type||"audio",createdAt:new Date().toISOString(),size:file.size,storagePath:path},...prev]);notify("Аудиофайл доступен участникам группы");input.value="";}}/><p className="mt-hint">Аудиофайлы хранятся в закрытом облачном хранилище. Доступ есть только у участников этой группы. Лимит одного файла — 50 МБ.</p></div><div className="mt-items">{audioItems.map(item=><article className="mt-item" key={item.id}><div><label>{dateLabel(item.createdAt)} · {(item.size/1024/1024).toFixed(1)} МБ</label><h3>{item.name}</h3><p>{item.kind}</p></div><div>{item.storagePath&&<button onClick={async()=>{const {data,error}=await supabase.storage.from("music-team-audio").createSignedUrl(item.storagePath!,3600);if(error||!data?.signedUrl){notify("Не удалось открыть аудио");return;}window.location.assign(data.signedUrl);}}>Слушать / скачать</button>}<button onClick={async()=>{if(item.storagePath){const {error}=await supabase.storage.from("music-team-audio").remove([item.storagePath]);if(error){notify("Не удалось удалить файл: "+error.message);return;}}setAudioItems(prev=>prev.filter(x=>x.id!==item.id));notify("Запись удалена");}}>Убрать</button></div></article>)}</div>{!audioItems.length&&<p className="mt-empty">Аудиобанк пока пуст.</p>}</section>}

      {tab === 'Инструменты' && <section className="mt-view"><div className="mt-section-title"><div><label>ПРАКТИКА И ЗАПИСЬ</label><h2>Инструменты музыканта</h2></div></div>
        <div className="mt-panel mt-metronome"><label>МЕТРОНОМ</label>
          <div className="mt-meter-picker"><span>РАЗМЕР ТАКТА</span><div className="mt-meter-options">{['free','2/4','3/4','4/4','5/4','6/8','7/8','9/8','12/8'].map(value=><button key={value} className={meter===value?'active':''} onClick={()=>{setMeter(value);setCurrentBeat(0);beatRef.current=0;}}>{value==='free'?'Без тактов':value}</button>)}</div></div>
          <div className="mt-beat-lights">{Array.from({length:meter==='free'?4:Number(meter.split('/')[0])},(_,i)=><i key={i} className={(metronomeOn&&currentBeat===i+1?'on ':'')+(i===0?'accent':'')}/>)}</div>
          <div className="mt-bpm"><button onClick={()=>setBpm(v=>Math.max(30,v-1))}>−</button><strong>{bpm}<small>BPM</small></strong><button onClick={()=>setBpm(v=>Math.min(240,v+1))}>＋</button></div>
          <input type="range" min="30" max="240" value={bpm} onChange={e=>setBpm(Number(e.target.value))}/>
          <p className="mt-hint">{meter==='free'?'Ровный пульс без акцентов и границ такта.':`Размер ${meter}: сильный акцент на первой доле. Длительность доли зависит от знаменателя.`}</p>
          <button className="mt-red-button" onClick={()=>metronomeOn?stopMetronome():void startMetronome()}>{metronomeOn?'Остановить':'Запустить метроном'}</button>
        </div>
        <div className="mt-panel mt-metronome"><label>ТЮНЕР</label><p className="mt-hint">Настрой инструмент по микрофону. Играй по одной открытой струне или ноте, без фоновой музыки.</p><div className="mt-bpm"><strong>{tunerNote}<small>{tunerFrequency ? tunerFrequency.toFixed(1)+' Hz' : 'Ожидание звука'}</small></strong></div>{tunerOn&&<p className="mt-hint">{tunerCents===0?'Нота настроена':tunerCents>0?'Выше на '+tunerCents+' центов':'Ниже на '+Math.abs(tunerCents)+' центов'}</p>}<div className="mt-beat-lights"><i className={tunerOn&&Math.abs(tunerCents)<=5?'on':''}/><i className={tunerOn&&tunerCents < -5?'on':''}/><i className={tunerOn&&tunerCents > 5?'on':''}/></div><button className="mt-red-button" onClick={()=>tunerOn?stopTuner():void startTuner()}>{tunerOn?'Остановить тюнер':'Включить тюнер'}</button>{tunerError&&<p className="mt-error">{tunerError}</p>}</div>
        <div className="mt-panel mt-form"><label>ЗАПИСЬ С МИКРОФОНА</label><p className="mt-hint">Запиши фрагмент репетиции, прослушай его и сохрани в общий аудиобанк — запись будет доступна участникам группы с любого устройства.</p><button className={recording?'mt-stop-button':'mt-red-button'} onClick={()=>recording?stopRecording():void startRecording()}>{recording?'■ Остановить запись':'● Начать запись'}</button>{recordError&&<p className="mt-error">{recordError}</p>}{recordUrl&&<div className="mt-playback"><audio controls src={recordUrl}/><a href={recordUrl} download="music-team-demo.webm">Скачать аудио</a><button className="mt-red-button" disabled={savingRecording} onClick={()=>void saveRecordingToCloud()}>{savingRecording?'Сохраняю в облако…':'Сохранить в аудиобанк группы'}</button></div>}</div>
      </section>}

      <footer className="mt-footer"><div className="mt-footer-brand">MUSIC-TEAM</div><div className="mt-footer-sync">{syncStatus} <button className="mt-link" onClick={()=>setGroupMenuOpen(true)}>Сменить группу</button></div><div className="mt-footer-contact">За разработкой приложений обращайтесь к <a href="https://vk.ru/america_kalifornia" target="_blank" rel="noopener noreferrer">Роману</a></div></footer>
    </main>{toast&&<div className="mt-toast">{toast}</div>}
  </div>;
}
function AuthScreen({ onAuthenticated }: { onAuthenticated: (session: Session) => void }) {
  const [email,setEmail]=useState('');
  const [password,setPassword]=useState('');
  const [busy,setBusy]=useState(false);
  const [message,setMessage]=useState('');
  const [mode,setMode]=useState<'login'|'signup'>('login');
  const [confirmationPending,setConfirmationPending]=useState(false);
  const [legalAccepted,setLegalAccepted]=useState(false);
  const redirectTo=window.location.origin+window.location.pathname.replace(/\/?$/,'/');
  const submit=async()=>{
    setBusy(true);setMessage('');setConfirmationPending(false);
    try{
      const normalizedEmail=email.trim().toLowerCase();
      if(!normalizedEmail||!password)throw new Error('Укажи email и пароль.');
      if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail))throw new Error('Проверь адрес электронной почты.');
      if(password.length<8)throw new Error('Пароль должен содержать не менее 8 символов.');
      if(mode==='signup'){
        if(!legalAccepted)throw new Error('Для регистрации необходимо ознакомиться с документами и дать согласие.');
        const acceptedAt=new Date().toISOString();
        const {data,error}=await supabase.auth.signUp({
          email:normalizedEmail,
          password,
          options:{emailRedirectTo:redirectTo,data:{legal_consent:{accepted:true,accepted_at:acceptedAt,terms_version:'2026-12-25',privacy_version:'2026-12-25',source:'music-team-signup'}}}}
        });
        if(error)throw error;
        if(data.user && Array.isArray(data.user.identities) && data.user.identities.length===0){
          setMode('login');
          setConfirmationPending(false);
          throw new Error('Аккаунт с этим email уже существует. Переключил форму на вход. Если пароль не подходит, нажми «Забыли пароль?» и восстанови доступ.');
        }
        if(data.session){onAuthenticated(data.session);return;}
        setConfirmationPending(true);
        setMessage('Запрос регистрации принят. Если письмо не пришло, проверь папку «Спам» и попробуй отправить подтверждение повторно.');
      }else{
        const {data,error}=await supabase.auth.signInWithPassword({email:normalizedEmail,password});
        if(error){
          if(error.message.toLowerCase().includes('email not confirmed')){
            setConfirmationPending(true);
            throw new Error('Почта ещё не подтверждена. Отправь письмо подтверждения повторно и перейди по ссылке из него.');
          }
          throw error;
        }
        if(data.session)onAuthenticated(data.session);
      }
    }catch(e){setMessage(e instanceof Error?e.message:'Не удалось выполнить действие. Попробуй ещё раз.');}
    finally{setBusy(false);}
  };
  const resendConfirmation=async()=>{
    const normalizedEmail=email.trim().toLowerCase();
    if(!normalizedEmail){setMessage('Сначала введи email.');return;}
    setBusy(true);setMessage('');
    const {error}=await supabase.auth.resend({type:'signup',email:normalizedEmail,options:{emailRedirectTo:redirectTo}});
    setBusy(false);
    setConfirmationPending(true);
    setMessage(error?'Не удалось отправить письмо: '+error.message:'Запрос обработан. Если аккаунт ещё не подтверждён, письмо отправлено. Если аккаунт уже активирован — войди или восстанови пароль. Проверь также папку «Спам».');
  };
  return <div className="mt-auth-screen"><div className="mt-auth-card"><div className="mt-brand"><div className="mt-logo">M<span>•</span></div><div><b>MUSIC-TEAM</b><small>ЛИЧНЫЙ АККАУНТ · ОБЩАЯ ГРУППА</small></div></div><h1>{mode==='login'?'Вход в аккаунт':'Регистрация'}</h1><p>{mode==='login'?'Войди по email и паролю. Если тебя пригласили в группу, открой ссылку-приглашение после входа.':'Создай аккаунт. Мы отправим письмо — подтверди адрес, чтобы активировать доступ к MUSIC-TEAM.'}</p>
  <label>EMAIL</label><input type="email" autoComplete="email" value={email} onChange={e=>setEmail(e.target.value)} placeholder="name@example.com"/><label>ПАРОЛЬ</label><input type="password" autoComplete={mode==='login'?'current-password':'new-password'} value={password} onChange={e=>setPassword(e.target.value)} placeholder={mode==='login'?'Твой пароль':'Не менее 8 символов'} onKeyDown={e=>{if(e.key==='Enter')void submit();}}/>
  {mode==='signup'&&<label className="mt-consent-row" style={{display:'flex',alignItems:'flex-start',gap:10,textTransform:'none',fontSize:13,lineHeight:1.45,margin:'12px 0'}}><input type="checkbox" checked={legalAccepted} onChange={e=>setLegalAccepted(e.target.checked)} style={{width:18,height:18,marginTop:1,flexShrink:0}}/><span>Я ознакомился(лась) с <a href="/privacy" target="_blank" rel="noopener noreferrer">Политикой конфиденциальности</a> и <a href="/terms" target="_blank" rel="noopener noreferrer">Пользовательским соглашением</a> и даю согласие на обработку данных в соответствии с Политикой.</span></label>}
  <button className="mt-red-button" disabled={busy||(mode==='signup'&&!legalAccepted)} onClick={()=>void submit()}>{busy?'Подождите…':mode==='login'?'Войти':'Создать аккаунт'}</button>{message&&<div className="mt-auth-message">{message}</div>}
  {confirmationPending&&<button className="mt-link" disabled={busy} onClick={()=>void resendConfirmation()}>Отправить письмо подтверждения повторно</button>}
  {mode==='login'&&<button className="mt-link" disabled={busy} onClick={async()=>{if(!email.trim()){setMessage('Сначала введи email для восстановления пароля.');return;}setBusy(true);const {error}=await supabase.auth.resetPasswordForEmail(email.trim(),{redirectTo});setBusy(false);setMessage(error?'Не удалось отправить ссылку: '+error.message:'Если аккаунт существует, ссылка для восстановления будет отправлена на email.');}}>Забыли пароль?</button>}
  <button className="mt-link" disabled={busy} onClick={()=>{setMode(mode==='login'?'signup':'login');setMessage('');setConfirmationPending(false);}}>{mode==='login'?'Нет аккаунта? Зарегистрироваться':'Уже есть аккаунт? Войти'}</button></div></div>;
}
function TeamGate({session,onSignOut}:{session:Session;onSignOut:()=>void}){
  const [loading,setLoading]=useState(true);
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState('');
  const [profileName,setProfileName]=useState(session.user.user_metadata?.display_name||'');
  const [team,setTeam]=useState<{bandId:string;bandName:string;isAdmin:boolean;members:Member[]}|null>(null);
  const [availableTeams,setAvailableTeams]=useState<Array<{id:string;name:string;role:string}>>([]);
  const [selectedBandId,setSelectedBandId]=useState('');
  const [newBandName,setNewBandName]=useState('');
  const [inviteNotice,setInviteNotice]=useState('');
  const inviteToken=new URLSearchParams(window.location.search).get('invite');
  const loadTeam=async(preferredBandId?:string)=>{
    setLoading(true);setError('');
    try{
      const {data:profile,error:profileError}=await withTimeout(supabase.from('profiles').select('display_name,avatar_url').eq('id',session.user.id).maybeSingle(), 'Загрузка профиля');
      if(profileError)throw profileError;
      const vkUserInfo: any = await withTimeout(bridge.send('VKWebAppGetUserInfo').catch(() => null), 'Получение профиля VK').catch(() => null);
      const metadataPhoto = session.user.user_metadata?.avatar_url || session.user.user_metadata?.picture || '';
      const vkPhoto = typeof vkUserInfo?.photo_200 === 'string' ? vkUserInfo.photo_200 : (typeof vkUserInfo?.photo_100 === 'string' ? vkUserInfo.photo_100 : '');
      // Refresh VK profile photos on every entry: external VK image URLs may expire.
      // A manually uploaded Storage avatar remains the preferred source.
      let refreshedAvatarUrl = profile?.avatar_url || metadataPhoto || '';
      if (vkPhoto && (!profile?.avatar_url || /^https?:\/\//i.test(profile.avatar_url))) {
        // Copy VK's current photo into our own Storage bucket so an expiring VK CDN URL
        // cannot make the avatar disappear after the next reload.
        try {
          const photoController = new AbortController();\n          const photoTimer = window.setTimeout(() => photoController.abort(), 8000);\n          let photoResponse: Response;\n          try { photoResponse = await fetch(vkPhoto, { cache: 'no-store', signal: photoController.signal }); } finally { window.clearTimeout(photoTimer); }
          if (!photoResponse.ok) throw new Error('VK photo request failed: ' + photoResponse.status);
          const photoBlob = await photoResponse.blob();
          const photoType = photoBlob.type.startsWith('image/') ? photoBlob.type : 'image/jpeg';
          const photoExt = photoType.includes('png') ? 'png' : photoType.includes('webp') ? 'webp' : 'jpg';
          const photoPath = session.user.id + '/vk-profile.' + photoExt;
          const { error: photoUploadError } = await withTimeout(supabase.storage.from('music-team-avatars').upload(photoPath, photoBlob, { contentType: photoType, upsert: true, cacheControl: '0' }), 'Сохранение аватара', 10000);
          if (photoUploadError) throw photoUploadError;
          const { error: photoProfileError } = await withTimeout(supabase.from('profiles').update({ avatar_url: photoPath }).eq('id', session.user.id), 'Обновление аватара');
          if (photoProfileError) throw photoProfileError;
          refreshedAvatarUrl = photoPath;
        } catch (photoSyncError) {
          console.warn('MUSIC-TEAM VK avatar copy failed; using current VK URL', photoSyncError);
          const { error: vkPhotoError } = await withTimeout(supabase.from('profiles').update({ avatar_url: vkPhoto }).eq('id', session.user.id), 'Обновление аватара');
          if (vkPhotoError) console.warn('MUSIC-TEAM VK avatar sync failed', vkPhotoError.message);
          else refreshedAvatarUrl = vkPhoto;
        }
      }
      if(profile?.display_name){setProfileName(profile.display_name);}
      const {data:links,error:linkError}=await withTimeout(supabase.from('band_members').select('band_id,role,display_role,instrument,created_at,bands(id,name,owner_id)').eq('user_id',session.user.id), 'Загрузка списка групп');
      if(linkError)throw linkError;
      if(!links?.length){setAvailableTeams([]);setTeam(null);setLoading(false);return;}
      const normalized=(links as any[]).map(link=>{const band=Array.isArray(link.bands)?link.bands[0]:link.bands;return band?{link,band}:null;}).filter(Boolean) as Array<{link:any;band:any}>;
      setAvailableTeams(normalized.map(x=>({id:x.band.id,name:x.band.name,role:x.link.display_role||x.link.role})));
      const wanted=preferredBandId||selectedBandId;
      const chosen=normalized.find(x=>x.band.id===wanted)||(normalized.length===1?normalized[0]:null);
      if(!chosen){setTeam(null);setLoading(false);return;}
      const link=chosen.link;const band=chosen.band;
      setSelectedBandId(band.id);
      if(!band)throw new Error('Не удалось загрузить группу.');
      const [{data:rows,error:membersError},{data:cloud,error:cloudError}]=await Promise.all([
        withTimeout(supabase.from('band_members').select('user_id,role,display_role,instrument,created_at,profiles(display_name,phone,avatar_url,bio,instrument)').eq('band_id',band.id), 'Загрузка участников'),
        withTimeout(supabase.from('music_team_band_data').select('data').eq('band_id',band.id).maybeSingle(), 'Загрузка данных группы')
      ]);
      if(membersError)throw membersError;if(cloudError)throw cloudError;
      const mapped=await Promise.all((rows||[]).map(async(row:any)=>{const p=Array.isArray(row.profiles)?row.profiles[0]:row.profiles;let avatarUrl=(row.user_id===session.user.id?refreshedAvatarUrl:p?.avatar_url)||undefined;if(avatarUrl&&!/^https?:\/\//i.test(avatarUrl)){avatarUrl=supabase.storage.from('music-team-avatars').getPublicUrl(avatarUrl).data.publicUrl+'?v='+Date.now();}return {id:row.user_id,name:p?.display_name||'Музыкант',role:row.display_role||row.role,instrument:p?.instrument||row.instrument||'',bio:p?.bio||'',joinedAt:row.created_at,phone:p?.phone||undefined,avatarUrl};}));
      clearLocalData([...CLOUD_KEYS, ...PERSONAL_KEYS]);
      if(cloud?.data)applyCloudData(cloud.data as Record<string,unknown>, CLOUD_KEYS);
      const {data:personal,error:personalError}=await withTimeout(supabase.from('music_team_user_data').select('data').eq('user_id',session.user.id).maybeSingle(), 'Загрузка личных данных');
      if(personalError)throw personalError;
      if(personal?.data)applyCloudData(personal.data as Record<string,unknown>, PERSONAL_KEYS);
      
      localStorage.setItem('mt-group',JSON.stringify(band.name));localStorage.setItem('mt-members',JSON.stringify(mapped));localStorage.setItem('mt-active-member',JSON.stringify(session.user.id));
      setTeam({bandId:band.id,bandName:band.name,isAdmin:link.role==='OWNER'||link.role==='ADMIN',members:mapped});
    }catch(e){setError(e instanceof Error?e.message:'Не удалось загрузить группу.');}
    finally{setLoading(false);}
  };
  useEffect(()=>{
    let alive=true;
    (async()=>{
      let inviteError='';
      if(inviteToken){
        setBusy(true);
        let error: { message: string } | null = null;
        try { const result = await withTimeout(supabase.rpc('music_team_accept_invitation',{p_token:inviteToken}), 'Принятие приглашения'); error = result.error; } catch (e) { error = { message: e instanceof Error ? e.message : 'Не удалось принять приглашение.' }; }
        if(!alive)return;
        if(error)inviteError=error.message;
        else{window.history.replaceState({},'',window.location.pathname);setInviteNotice('Ты вступил в группу.');}
        setBusy(false);
      }
      if(alive){await loadTeam();if(inviteError)setError(inviteError);}
    })();
    return()=>{alive=false;};
  },[session.user.id]);
  const createBand=async()=>{
    if(newBandName.trim().length<2){setError('Название группы должно содержать минимум 2 символа.');return;}
    setBusy(true);setError('');
    const {error}=await supabase.rpc('music_team_create_band',{p_name:newBandName.trim(),p_display_name:profileName.trim()||'Музыкант'});
    if(error)setError(error.message);else await loadTeam();
    setBusy(false);
  };
  const createBandFromMenu=async(name:string)=>{
    if(name.trim().length<2)throw new Error('Название группы должно содержать минимум 2 символа.');
    const {data,error}=await supabase.rpc('music_team_create_band',{p_name:name.trim(),p_display_name:profileName.trim()||'Музыкант'});
    if(error)throw error;
    let newBandId=typeof data==='string'?data:(data&&typeof data==='object'?(data as any).id|| (data as any).band_id:'');
    if(!newBandId){
      const {data:membership,error:membershipError}=await supabase.from('band_members').select('band_id,created_at').eq('user_id',session.user.id).order('created_at',{ascending:false}).limit(1).maybeSingle();
      if(membershipError)throw membershipError;
      newBandId=membership?.band_id||'';
    }
    if(!newBandId)throw new Error('Группа создана, но не удалось определить её ID. Обнови список групп.');
    setSelectedBandId(newBandId);
    await loadTeam(newBandId);
  };
  const makeInvite=async(email:string,phone:string,role:string)=>{
    if(!team)throw new Error('Группа не выбрана.');
    const {data,error}=await supabase.rpc('music_team_create_invitation',{p_band_id:team.bandId,p_email:email.trim()||null,p_phone:phone.trim()||null,p_display_role:role});
    if(error)throw error;
    return window.location.origin+window.location.pathname+'?invite='+data;
  };
  const updateProfile=async(name:string,instrument:string,bio:string)=>{
    const {error:profileError}=await supabase.from('profiles').update({display_name:name,instrument,bio}).eq('id',session.user.id);
    if(profileError)throw profileError;
    setTeam(prev=>prev?{...prev,members:prev.members.map(m=>m.id===session.user.id?{...m,name,instrument,bio}:m)}:prev);
  };
  if(loading||busy&&!team)return <div className="mt-auth-screen">Загружаем личный профиль и состав группы…</div>;
  if(!team && availableTeams.length>1) return <div className="mt-auth-screen"><div className="mt-auth-card"><div className="mt-brand"><div className="mt-logo">M<span>•</span></div><div><b>MUSIC-TEAM</b><small>ВЫБОР МУЗЫКАЛЬНОЙ ГРУППЫ</small></div></div><h1>Выбери группу</h1><p>У аккаунта несколько групп. Выбери, в какую войти сейчас.</p>{availableTeams.map(item=><button key={item.id} className="mt-red-button" onClick={()=>void loadTeam(item.id)}>{item.name} · {item.role}</button>)}<button className="mt-link" onClick={onSignOut}>Выйти из аккаунта</button></div></div>;
  if(!team)return <div className="mt-auth-screen"><div className="mt-auth-card"><div className="mt-brand"><div className="mt-logo">M<span>•</span></div><div><b>MUSIC-TEAM</b><small>НАСТРОЙКА ЛИЧНОГО ПРОФИЛЯ</small></div></div><h1>Твой профиль</h1><label>ИМЯ И ФАМИЛИЯ</label><input value={profileName} onChange={e=>setProfileName(e.target.value)} placeholder="Как тебя показывать участникам?"/><h2>Создать свою группу</h2><input value={newBandName} onChange={e=>setNewBandName(e.target.value)} placeholder="Название музыкальной группы"/><button className="mt-red-button" disabled={busy} onClick={()=>void createBand()}>{busy?'Создаём…':'Создать группу'}</button><div className="mt-auth-message">Если тебя пригласили, открой персональную ссылку-приглашение после входа в аккаунт. Она автоматически добавит тебя в нужную группу.</div>{inviteNotice&&<p>{inviteNotice}</p>}{error&&<div className="mt-auth-message">{error}</div>}<button className="mt-link" onClick={onSignOut}>Выйти из аккаунта</button></div></div>;
  return <MainApp key={team.bandId} userId={session.user.id} bandId={team.bandId} bandName={team.bandName} initialMembers={team.members} isAdmin={team.isAdmin} availableTeams={availableTeams} onInvite={makeInvite} onProfileChange={updateProfile} onSwitchBand={(nextBandId)=>void loadTeam(nextBandId)} onCreateBand={createBandFromMenu} onSignOut={onSignOut}/>;
}

function PasswordRecoveryScreen({onDone}:{onDone:()=>void}){
  const [password,setPassword]=useState('');
  const [confirm,setConfirm]=useState('');
  const [busy,setBusy]=useState(false);
  const [message,setMessage]=useState('');
  const submit=async()=>{
    if(password.length<8){setMessage('Пароль должен содержать не менее 8 символов.');return;}
    if(password!==confirm){setMessage('Пароли не совпадают.');return;}
    setBusy(true);setMessage('');
    const {error}=await supabase.auth.updateUser({password});
    setBusy(false);
    if(error)setMessage('Не удалось изменить пароль: '+error.message);
    else{setMessage('Пароль обновлён.');window.history.replaceState({},'',window.location.pathname);onDone();}
  };
  return <div className="mt-auth-screen"><div className="mt-auth-card"><div className="mt-brand"><div className="mt-logo">M<span>•</span></div><div><b>MUSIC-TEAM</b><small>ВОССТАНОВЛЕНИЕ ДОСТУПА</small></div></div><h1>Новый пароль</h1><label>НОВЫЙ ПАРОЛЬ</label><input type="password" autoComplete="new-password" value={password} onChange={e=>setPassword(e.target.value)} placeholder="Не менее 8 символов"/><label>ПОВТОРИ ПАРОЛЬ</label><input type="password" autoComplete="new-password" value={confirm} onChange={e=>setConfirm(e.target.value)} placeholder="Повтори новый пароль"/><button className="mt-red-button" disabled={busy} onClick={()=>void submit()}>{busy?'Сохраняем…':'Сохранить пароль'}</button>{message&&<div className="mt-auth-message">{message}</div>}</div></div>;
}

export default function App() {
  const rawPath=window.location.pathname.replace(/^\/MUSIC-TEAM(?=\/|$)/,'')||'/';
  const path=rawPath.length>1&&rawPath.endsWith('/')?rawPath.slice(0,-1):rawPath;
  const [session,setSession]=useState<Session|null>(null);
  const [authReady,setAuthReady]=useState(false);
  const [authError,setAuthError]=useState('');
  const [passwordRecovery,setPasswordRecovery]=useState(false);
  useEffect(()=>{
    let alive=true;
    withTimeout(supabase.auth.getSession(), 'Проверка сессии', 10000).then(({data,error})=>{if(!alive)return;if(error)setAuthError(error.message);setSession(data.session);setAuthReady(true);}).catch((e)=>{if(!alive)return;setAuthError(e instanceof Error?e.message:'Не удалось проверить сессию.');setAuthReady(true);});
    const {data:listener}=supabase.auth.onAuthStateChange((event,next)=>{setSession(next);if(event==='PASSWORD_RECOVERY')setPasswordRecovery(true);});
    return()=>{alive=false;listener.subscription.unsubscribe();};
  },[]);
  if(path==='/privacy')return <LegalPage kind="privacy"/>;
  if(path==='/terms')return <LegalPage kind="terms"/>;
  if(!authReady)return <div className="mt-auth-screen">Загрузка аккаунта…</div>;
  if(!session)return <><AuthScreen onAuthenticated={setSession}/>{authError&&<div className="mt-auth-error">{authError}</div>}</>;
  if(passwordRecovery)return <PasswordRecoveryScreen onDone={()=>setPasswordRecovery(false)}/>;
  return <TeamGate session={session} onSignOut={()=>void supabase.auth.signOut()}/>;
}
