import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Plus, Settings, UserRound, Volume2, VolumeX, Search, Play, Trash2, RefreshCw, X, Server, Globe2, Layers, Puzzle, Palette, Bot, ChevronRight, Wifi, HardDrive, Sparkles, PackagePlus, Users, Gauge } from 'lucide-react';
import type { Build } from './vite-env';

type ServerEntry = { id: string; name: string; host: string; port: number };
type WorldEntry = { folder: string; name: string; version: string; modifiedAt?: number; buildId?: string };
type Props = {
  accounts: string[];
  account: string;
  builds: Build[];
  version: string;
  onAccountSelect: (name: string) => void;
  onAccountsChange: (accounts: string[]) => void;
  onNavigate: (page: string) => void;
  onLaunchServer: (server: ServerEntry, buildId: string) => void;
  onLaunchWorld: (world: WorldEntry, buildId: string) => void;
  onCreateWorld: (buildId: string, name: string) => void;
};

function readList<T>(key: string, fallback: T[]): T[] {
  try {
    const value = JSON.parse(localStorage.getItem(key) || 'null');
    return Array.isArray(value) ? value : fallback;
  } catch {
    return fallback;
  }
}

function playUiSound(enabled: boolean) {
  if (!enabled) return;
  try {
    const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioContextClass) return;
    const context = new AudioContextClass();
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = 'sine';
    oscillator.frequency.setValueAtTime(720, context.currentTime);
    oscillator.frequency.exponentialRampToValueAtTime(510, context.currentTime + 0.075);
    gain.gain.setValueAtTime(0.0001, context.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.055, context.currentTime + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, context.currentTime + 0.11);
    oscillator.connect(gain);
    gain.connect(context.destination);
    oscillator.start();
    oscillator.stop(context.currentTime + 0.12);
    oscillator.onended = () => context.close();
  } catch {}
}

function displayAddress(server: ServerEntry) {
  return server.port === 25565 ? server.host : server.host + ':' + server.port;
}

function parseAddress(value: string, fallbackPort: string): { host: string; port: number } {
  let host = value.trim();
  let port = Number(fallbackPort || 25565);
  const bracketed = host.match(/^\[([^\]]+)\](?::(\d+))?$/);
  if (bracketed) {
    host = bracketed[1];
    if (bracketed[2]) port = Number(bracketed[2]);
  } else {
    const simple = host.match(/^([^:]+):(\d+)$/);
    if (simple) {
      host = simple[1];
      port = Number(simple[2]);
    }
  }
  if (!host || host.length > 253 || !/^[a-zA-Z0-9._:-]+$/.test(host)) throw new Error('Введи корректный адрес сервера.');
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error('Порт должен быть от 1 до 65535.');
  return { host, port };
}

export default function Ps5Home(props: Props) {
  const [stage, setStage] = useState<'welcome' | 'users' | 'home'>(() => localStorage.getItem('cat-ps5-welcome-seen') === '1' ? 'home' : 'welcome');
  const [tab, setTab] = useState<'Games' | 'Media'>('Games');
  const [servers, setServers] = useState<ServerEntry[]>(() => readList<ServerEntry>('cat-ps5-servers', []));
  const [selectedServerId, setSelectedServerId] = useState('');
  const [worlds, setWorlds] = useState<WorldEntry[]>([]);
  const [selectedWorldId, setSelectedWorldId] = useState('');
  const [selectedBuildId, setSelectedBuildId] = useState(() => localStorage.getItem('cat-ps5-build') || '');
  const [soundEnabled, setSoundEnabled] = useState(() => localStorage.getItem('cat-ps5-sound') !== 'off');
  const [query, setQuery] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [showServerModal, setShowServerModal] = useState(false);
  const [showWorldModal, setShowWorldModal] = useState(false);
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [serverName, setServerName] = useState('');
  const [serverAddress, setServerAddress] = useState('');
  const [serverPort, setServerPort] = useState('25565');
  const [worldName, setWorldName] = useState('Мой новый мир');
  const [profileName, setProfileName] = useState('');
  const [notice, setNotice] = useState('');
  const [worldsBusy, setWorldsBusy] = useState(false);

  const activeBuild = props.builds.find(build => build.id === selectedBuildId);
  const activeVersion = activeBuild?.version || props.version || '1.21.11';
  const selectedServer = servers.find(server => server.id === selectedServerId) || servers[0] || null;
  const visibleServers = useMemo(() => {
    const value = query.trim().toLowerCase();
    return value ? servers.filter(server => (server.name + ' ' + displayAddress(server)).toLowerCase().includes(value)) : servers;
  }, [servers, query]);
  const selectedWorld = worlds.find(world => world.folder === selectedWorldId) || worlds[0] || null;

  useEffect(() => {
    if (!selectedBuildId && props.builds.length) {
      const first = props.builds[0].id;
      setSelectedBuildId(first);
      localStorage.setItem('cat-ps5-build', first);
    }
    if (selectedBuildId && !props.builds.some(build => build.id === selectedBuildId)) {
      setSelectedBuildId(props.builds[0]?.id || '');
    }
  }, [props.builds, selectedBuildId]);

  useEffect(() => {
    if (tab !== 'Media' || stage !== 'home') return;
    let live = true;
    setWorldsBusy(true);
    window.cat.listWorlds({ buildId: selectedBuildId || undefined, version: activeVersion })
      .then(items => { if (live) { setWorlds(items); if (!selectedWorldId && items[0]) setSelectedWorldId(items[0].folder); } })
      .catch(error => { if (live) setNotice(error?.message || 'Не удалось прочитать список миров.'); })
      .finally(() => { if (live) setWorldsBusy(false); });
    return () => { live = false; };
  }, [tab, stage, selectedBuildId, activeVersion]);

  const persistServers = (next: ServerEntry[]) => {
    setServers(next);
    localStorage.setItem('cat-ps5-servers', JSON.stringify(next));
  };

  const selectProfile = (name: string) => {
    const clean = name.trim().slice(0, 16);
    if (!clean) return;
    const next = props.accounts.includes(clean) ? props.accounts : [clean, ...props.accounts];
    props.onAccountsChange(next);
    props.onAccountSelect(clean);
    localStorage.setItem('cat-ps5-welcome-seen', '1');
    setStage('home');
    setShowProfileModal(false);
    setNotice('Профиль «' + clean + '» выбран.');
  };

  const addServer = (event: FormEvent) => {
    event.preventDefault();
    try {
      const endpoint = parseAddress(serverAddress, serverPort);
      const name = serverName.trim() || endpoint.host;
      const duplicate = servers.some(server => server.host.toLowerCase() === endpoint.host.toLowerCase() && server.port === endpoint.port);
      if (duplicate) throw new Error('Этот сервер уже есть в списке.');
      const entry: ServerEntry = { id: crypto.randomUUID(), name, host: endpoint.host, port: endpoint.port };
      persistServers([...servers, entry]);
      setSelectedServerId(entry.id);
      setServerName('');
      setServerAddress('');
      setServerPort('25565');
      setShowServerModal(false);
      setNotice('Сервер «' + name + '» добавлен.');
    } catch (error: any) {
      setNotice(error.message || 'Не удалось добавить сервер.');
    }
  };

  const refreshWorlds = async () => {
    setWorldsBusy(true);
    try {
      const items = await window.cat.listWorlds({ buildId: selectedBuildId || undefined, version: activeVersion });
      setWorlds(items);
      setSelectedWorldId(items[0]?.folder || '');
      setNotice(items.length ? 'Найдено миров: ' + items.length : 'В этой папке пока нет сохранённых миров.');
    } catch (error: any) {
      setNotice(error.message || 'Не удалось обновить список миров.');
    } finally {
      setWorldsBusy(false);
    }
  };

  const submitNewWorld = (event: FormEvent) => {
    event.preventDefault();
    const clean = worldName.trim();
    if (!clean) return;
    props.onCreateWorld(selectedBuildId, clean);
    setShowWorldModal(false);
    setNotice('Minecraft запускается. В игре выбери «Одиночная игра» → «Создать новый мир» и укажи имя «' + clean + '». После создания вернись сюда и нажми обновить.');
  };

  const addProfile = (event: FormEvent) => {
    event.preventDefault();
    const clean = profileName.trim();
    if (!clean || clean.length > 16) return;
    selectProfile(clean);
    setProfileName('');
  };

  const soundToggle = () => {
    const next = !soundEnabled;
    setSoundEnabled(next);
    localStorage.setItem('cat-ps5-sound', next ? 'on' : 'off');
  };

  if (stage === 'welcome') {
    return <div className="ps5-auth" onClickCapture={() => playUiSound(soundEnabled)}>
      <div className="ps5-auth-glow" />
      <div className="ps5-auth-content">
        <div className="ps5-auth-mark"><span>PS</span><i>5</i></div>
        <div className="ps5-kicker">WELCOME BACK</div>
        <h1>Твой Minecraft.<br/><span>Твой мир.</span></h1>
        <p>CAT Launcher встречает тебя в новом пространстве, вдохновлённом интерфейсом PlayStation 5.</p>
        <button className="ps5-primary" onClick={() => setStage('users')}><span className="ps5-button-mark">PS</span> Продолжить <ChevronRight size={18}/></button>
        <small>Нажми, чтобы выбрать пользователя</small>
      </div>
      <div className="ps5-auth-bottom"><span>CAT LAUNCHER</span><span>ЛОКАЛЬНЫЕ ПРОФИЛИ · MICROSOFT В РАЗДЕЛЕ АККАУНТЫ</span></div>
    </div>;
  }

  if (stage === 'users') {
    const profiles = props.accounts.length ? props.accounts : ['Player'];
    return <div className="ps5-auth ps5-users" onClickCapture={() => playUiSound(soundEnabled)}>
      <div className="ps5-users-top"><div className="ps5-auth-mark small"><span>PS</span><i>5</i></div><span>КТО ИГРАЕТ?</span></div>
      <div className="ps5-users-content">
        <div className="ps5-kicker">ВЫБОР ПОЛЬЗОВАТЕЛЯ</div>
        <h1>Добро пожаловать</h1>
        <p>Выбери профиль, чтобы открыть библиотеку Minecraft.</p>
        <div className="ps5-profile-grid">
          {profiles.map((name, index) => <button key={name} className={'ps5-profile-card' + (name === props.account ? ' selected' : '')} onClick={() => selectProfile(name)}>
            <span className={'ps5-profile-avatar avatar-' + (index % 5)}>{name.slice(0, 1).toUpperCase()}</span>
            <b>{name}</b>
            <small>{name === props.account ? 'Текущий профиль' : 'Локальный профиль'}</small>
          </button>)}
          <button className="ps5-profile-card add" onClick={() => setShowProfileModal(true)}><span className="ps5-profile-add"><Plus size={27}/></span><b>Добавить пользователя</b><small>Новый профиль Minecraft</small></button>
        </div>
      </div>
      {showProfileModal && <div className="ps5-modal-backdrop" onClick={() => setShowProfileModal(false)}><form className="ps5-modal" onClick={event => event.stopPropagation()} onSubmit={addProfile}><button type="button" className="ps5-modal-close" onClick={() => setShowProfileModal(false)}><X/></button><div className="ps5-kicker">НОВЫЙ ПРОФИЛЬ</div><h2>Добавить пользователя</h2><label>Имя игрока<input value={profileName} onChange={event => setProfileName(event.target.value)} maxLength={16} placeholder="Например, Alex" autoFocus/></label><button className="ps5-primary" type="submit" disabled={!profileName.trim()}>Добавить профиль <ChevronRight size={18}/></button></form></div>}
      <div className="ps5-auth-bottom"><button onClick={() => setStage('welcome')}>← Назад</button><span>CAT LAUNCHER · MINECRAFT</span></div>
    </div>;
  }

  return <div className={'ps5-shell ps5-' + tab.toLowerCase()} onClickCapture={() => playUiSound(soundEnabled)}>
    <div className="ps5-noise" />
    <header className="ps5-topbar">
      <div className="ps5-brand"><div className="ps5-auth-mark tiny"><span>PS</span><i>5</i></div><div><b>CAT LAUNCHER</b><small>MINECRAFT EDITION</small></div></div>
      <nav className="ps5-main-tabs">
        <button className={tab === 'Games' ? 'active' : ''} onClick={() => { setTab('Games'); setQuery(''); }}>Games</button>
        <button className={tab === 'Media' ? 'active' : ''} onClick={() => { setTab('Media'); setQuery(''); }}>Media</button>
      </nav>
      <div className="ps5-top-actions">
        {searchOpen && <input className="ps5-top-search" value={query} onChange={event => setQuery(event.target.value)} placeholder={tab === 'Games' ? 'Поиск серверов' : 'Поиск миров'} autoFocus/>}
        <button className="ps5-round-action" title="Поиск" onClick={() => setSearchOpen(value => !value)}><Search size={18}/></button>
        <button className="ps5-round-action" title={soundEnabled ? 'Выключить звуки' : 'Включить звуки'} onClick={soundToggle}>{soundEnabled ? <Volume2 size={18}/> : <VolumeX size={18}/>}</button>
        <button className="ps5-round-action" title="Настройки" onClick={() => props.onNavigate('Настройки')}><Settings size={18}/></button>
        <button className="ps5-user-chip" onClick={() => setStage('users')}><span className="ps5-user-avatar">{props.account.slice(0, 1).toUpperCase()}</span><span>{props.account}</span><ChevronRight size={15}/></button>
      </div>
    </header>

    <main className="ps5-content">
      <div className="ps5-library-head">
        <div><span className="ps5-kicker">{tab === 'Games' ? 'ИГРОВАЯ БИБЛИОТЕКА' : 'МЕДИА И СОХРАНЕНИЯ'}</span><h2>{tab === 'Games' ? 'Games' : 'Media'}</h2></div>
        <label className="ps5-build-select"><HardDrive size={15}/><span>Профиль</span><select value={selectedBuildId} onChange={event => { setSelectedBuildId(event.target.value); localStorage.setItem('cat-ps5-build', event.target.value); }}><option value="">Обычный Minecraft</option>{props.builds.map(build => <option key={build.id} value={build.id}>{build.name} · {build.version} · {build.loader}</option>)}</select></label>
      </div>

      {tab === 'Games' ? <>
        <div className="ps5-tile-strip">
          {visibleServers.map((server, index) => <button key={server.id} className={'ps5-app-tile server-tile tile-' + (index % 6) + (selectedServer?.id === server.id ? ' selected' : '')} onClick={() => setSelectedServerId(server.id)}>
            <span className="ps5-tile-emblem"><Server size={28}/></span><b>{server.name}</b><small>{displayAddress(server)}</small>
          </button>)}
          <button className="ps5-app-tile ps5-add-tile" onClick={() => setShowServerModal(true)}><span className="ps5-tile-emblem"><Plus size={31}/></span><b>Добавить сервер</b><small>Новый адрес Minecraft</small></button>
        </div>
        {selectedServer ? <section className="ps5-feature">
          <div className="ps5-feature-backdrop server-backdrop" />
          <div className="ps5-feature-copy">
            <div className="ps5-kicker"><Wifi size={13}/> MINECRAFT SERVER</div>
            <h1>{selectedServer.name}</h1>
            <p className="ps5-feature-address">{displayAddress(selectedServer)}</p>
            <p>Сервер сохранён в твоей библиотеке. Выбери профиль Minecraft сверху и подключайся одним нажатием.</p>
            <div className="ps5-feature-actions"><button className="ps5-primary" onClick={() => props.onLaunchServer(selectedServer, selectedBuildId)}><Play size={18} fill="currentColor"/> Подключиться</button><button className="ps5-glass-button" onClick={() => { if (window.confirm('Удалить сервер «' + selectedServer.name + '» из библиотеки?')) { const next = servers.filter(item => item.id !== selectedServer.id); persistServers(next); setSelectedServerId(next[0]?.id || ''); } }}><Trash2 size={17}/> Убрать из списка</button></div>
          </div>
          <div className="ps5-feature-art"><div className="ps5-block-scene"><span>⛏</span><i>⬛</i><b>▦</b><em>✦</em></div><div className="ps5-art-caption">YOUR NEXT<br/>ADVENTURE</div></div>
          <div className="ps5-feature-footer"><span>CAT NETWORK</span><span>JAVA EDITION · {activeVersion}</span></div>
        </section> : <section className="ps5-feature ps5-empty-feature"><div className="ps5-feature-copy"><div className="ps5-kicker">ТВОЯ БИБЛИОТЕКА</div><h1>Добавь первый сервер</h1><p>Сохрани адрес любимого Minecraft-сервера, чтобы подключаться к нему прямо отсюда.</p><button className="ps5-primary" onClick={() => setShowServerModal(true)}><Plus size={18}/> Добавить сервер</button></div><div className="ps5-feature-art"><div className="ps5-block-scene"><span>▦</span><i>✦</i><b>⛏</b></div></div></section>}
        <div className="ps5-bottom-row"><button onClick={() => props.onNavigate('Сборки')}><Layers size={17}/> Управление сборками <ChevronRight size={15}/></button><button onClick={() => props.onNavigate('Моды')}><Puzzle size={17}/> Каталог модов <ChevronRight size={15}/></button><button onClick={() => props.onNavigate('Ресурспаки')}><Palette size={17}/> Ресурспаки <ChevronRight size={15}/></button><button onClick={() => props.onNavigate('CAT AI')}><Sparkles size={17}/> CAT AI <ChevronRight size={15}/></button><button onClick={() => props.onNavigate('Аккаунты')}><UserRound size={17}/> Аккаунты <ChevronRight size={15}/></button></div>
      </> : <>
        <div className="ps5-tile-strip">
          {worlds.filter(world => !query.trim() || world.name.toLowerCase().includes(query.trim().toLowerCase())).map((world, index) => <button key={world.folder} className={'ps5-app-tile world-tile tile-' + (index % 6) + (selectedWorld?.folder === world.folder ? ' selected' : '')} onClick={() => setSelectedWorldId(world.folder)}>
            <span className="ps5-tile-emblem"><Globe2 size={28}/></span><b>{world.name}</b><small>{world.version}</small>
          </button>)}
          <button className="ps5-app-tile ps5-add-tile" onClick={() => setShowWorldModal(true)}><span className="ps5-tile-emblem"><Plus size={31}/></span><b>Создать мир</b><small>Новая одиночная игра</small></button>
        </div>
        <section className="ps5-feature media-feature">
          <div className="ps5-feature-backdrop world-backdrop" />
          <div className="ps5-feature-copy">
            <div className="ps5-kicker"><Globe2 size={13}/> SINGLEPLAYER LIBRARY</div>
            <h1>{selectedWorld ? selectedWorld.name : 'Твои одиночные миры'}</h1>
            <p className="ps5-feature-address">{selectedWorld ? 'Сохранение на этом компьютере' : worldsBusy ? 'Сканируем папку saves…' : 'Здесь появятся миры, которые ты создал в Minecraft.'}</p>
            <p>{selectedWorld ? 'Мир найден в сохранениях выбранного профиля. Можно запустить его отдельно.' : 'Создай новый мир или обнови список, если только что вернулся из игры.'}</p>
            <div className="ps5-feature-actions">{selectedWorld ? <button className="ps5-primary" onClick={() => props.onLaunchWorld(selectedWorld, selectedBuildId)}><Play size={18} fill="currentColor"/> Играть в мир</button> : <button className="ps5-primary" onClick={() => setShowWorldModal(true)}><Plus size={18}/> Создать мир</button>}<button className="ps5-glass-button" disabled={worldsBusy} onClick={refreshWorlds}><RefreshCw size={17}/> {worldsBusy ? 'Обновляем…' : 'Обновить список'}</button></div>
          </div>
          <div className="ps5-feature-art"><div className="ps5-world-orb"><span>🌍</span><i>✦</i><b>⛏</b></div><div className="ps5-art-caption">BUILD YOUR<br/>OWN WORLD</div></div>
          <div className="ps5-feature-footer"><span>LOCAL SAVES</span><span>{worlds.length} {worlds.length === 1 ? 'МИР' : 'МИРОВ'} · {activeVersion}</span></div>
        </section>
        <div className="ps5-bottom-row"><button onClick={() => props.onNavigate('Сборки')}><Layers size={17}/> Профили Minecraft <ChevronRight size={15}/></button><button onClick={() => props.onNavigate('Настройки')}><Settings size={17}/> Настройки игры <ChevronRight size={15}/></button><button onClick={() => props.onNavigate('CAT AI')}><Bot size={17}/> CAT AI <ChevronRight size={15}/></button><button onClick={() => props.onNavigate('Аккаунты')}><UserRound size={17}/> Аккаунты <ChevronRight size={15}/></button><span className="ps5-bottom-hint">{worlds.length ? 'Миры берутся из папки saves выбранной сборки' : 'После создания мира вернись и обнови список'}</span></div>
      </>}
    </main>

    <div className="ps5-extra-nav"><span>CAT WORKSPACE</span><button onClick={() => props.onNavigate('CAT Workshop')}><PackagePlus size={15}/> Workshop</button><button onClick={() => props.onNavigate('CAT Social')}><Users size={15}/> Social</button><button onClick={() => props.onNavigate('CAT Desktop')}><Gauge size={15}/> Desktop</button></div>
    <footer className="ps5-footer"><span><i/> CAT Launcher готов к игре</span><span>Вошёл как {props.account}</span><span>✦ Сделано с любовью к Minecraft</span></footer>

    {showServerModal && <div className="ps5-modal-backdrop" onClick={() => setShowServerModal(false)}><form className="ps5-modal" onClick={event => event.stopPropagation()} onSubmit={addServer}><button type="button" className="ps5-modal-close" onClick={() => setShowServerModal(false)}><X/></button><div className="ps5-kicker">GAMES · НОВЫЙ ЭЛЕМЕНТ</div><h2>Добавить сервер</h2><p>Укажи название и адрес Java-сервера.</p><label>Название<input value={serverName} onChange={event => setServerName(event.target.value)} placeholder="Например, Hypixel"/></label><label>Адрес сервера<input value={serverAddress} onChange={event => setServerAddress(event.target.value)} placeholder="play.example.net или play.example.net:25565" required/></label><label>Порт<input type="number" min="1" max="65535" value={serverPort} onChange={event => setServerPort(event.target.value)}/></label><button className="ps5-primary full" type="submit"><Plus size={18}/> Добавить в Games</button></form></div>}

    {showWorldModal && <div className="ps5-modal-backdrop" onClick={() => setShowWorldModal(false)}><form className="ps5-modal" onClick={event => event.stopPropagation()} onSubmit={submitNewWorld}><button type="button" className="ps5-modal-close" onClick={() => setShowWorldModal(false)}><X/></button><div className="ps5-kicker">MEDIA · НОВОЕ СОХРАНЕНИЕ</div><h2>Создать мир</h2><p>CAT Launcher откроет выбранный профиль Minecraft. Сам мир создаётся в меню одиночной игры.</p><label>Название мира<input value={worldName} onChange={event => setWorldName(event.target.value)} maxLength={40} placeholder="Мой новый мир" required/></label><button className="ps5-primary full" type="submit"><Play size={18} fill="currentColor"/> Открыть Minecraft</button><small className="ps5-modal-note">После создания нажми «Обновить список» на вкладке Media.</small></form></div>}

    {notice && <button className="ps5-toast" onClick={() => setNotice('')}>{notice}<X size={14}/></button>}
  </div>;
}
