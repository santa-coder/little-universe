import { createContext, useCallback, useContext, useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { BrowserRouter, Link, NavLink, Route, Routes, useLocation, useNavigate } from 'react-router-dom'
import { AnimatePresence, MotionConfig, motion } from 'framer-motion'
import {
  ArrowLeft, ArrowRight, BookOpen, Coffee, Flower2, Gamepad2, Gift,
  Heart, Library, Menu, Moon, Settings, Sparkles, Star, Volume2, VolumeX, X
} from 'lucide-react'
import './App.css'
import { friend } from './friend'
import { Bloom, Burst, Sky, playSfx, useMusic, useRain, type Sfx } from './magic'

const STORAGE_KEY = 'Madams-little-universe-v1'

type AppState = {
  version: 1
  visited: string[]
  stars: string[]
  garden: { plot: number; stage: number; watered: boolean }[]
  finalViewed: boolean
  favorites: number[]
  gameRecords: { starCatcher: number; bubblePop: number; memoryMoves: number }
  settings: { music: boolean; effects: boolean; volume: number; reducedMotion: boolean; theme: 'dream' | 'sunrise' }
}

const defaults: AppState = {
  version: 1,
  visited: [],
  stars: [],
  garden: Array.from({ length: 8 }, (_, plot) => ({ plot, stage: 0, watered: false })),
  finalViewed: false,
  favorites: [],
  gameRecords: { starCatcher: 0, bubblePop: 0, memoryMoves: 99 },
  settings: { music: false, effects: true, volume: 55, reducedMotion: false, theme: 'dream' },
}

const starIds = ['letter', 'jar', 'garden', 'fun', 'wheel', 'cafe', 'wall']

function loadState(): AppState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return structuredClone(defaults)
    const parsed = JSON.parse(raw)
    if (!parsed || parsed.version !== 1) return structuredClone(defaults)
    const merged: AppState = { ...structuredClone(defaults), ...parsed }
    merged.stars = merged.stars.filter(id => starIds.includes(id))
    return merged
  } catch {
    return structuredClone(defaults)
  }
}

type Store = {
  state: AppState
  update: (updater: (current: AppState) => AppState) => void
  visit: (route: string) => void
  collectStar: (id: string) => void
  resetProgress: () => void
  resetPreferences: () => void
}

const StoreContext = createContext<Store | null>(null)

function StoreProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AppState>(loadState)
  const update = useCallback((updater: (current: AppState) => AppState) => setState(current => updater(current)), [])
  useEffect(() => {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)) } catch { /* storage can be unavailable */ }
  }, [state])
  const visit = (route: string) => update(current => ({
    ...current,
    visited: current.visited.includes(route) ? current.visited : [...current.visited, route],
  }))
  const collectStar = (id: string) => update(current => ({
    ...current,
    stars: current.stars.includes(id) ? current.stars : [...current.stars, id],
  }))
  const resetProgress = () => update(current => ({
    ...current,
    visited: [], stars: [], garden: structuredClone(defaults.garden),
    finalViewed: false, favorites: [], gameRecords: structuredClone(defaults.gameRecords),
  }))
  const resetPreferences = () => update(current => ({ ...current, settings: structuredClone(defaults.settings) }))
  return <StoreContext.Provider value={{ state, update, visit, collectStar, resetProgress, resetPreferences }}>{children}</StoreContext.Provider>
}

function useStore() {
  const store = useContext(StoreContext)
  if (!store) throw new Error('useStore must be used within StoreProvider')
  return store
}

const destinations = [
  { name: 'Little Letter', path: '/letter', icon: Heart, tone: 'lavender', note: 'Open a warm note' },
  { name: 'Smile Jar', path: '/smile-jar', icon: Sparkles, tone: 'pink', note: 'Pick a little joy' },
  { name: 'Flower Garden', path: '/flower-garden', icon: Flower2, tone: 'mint', note: 'Grow a tiny garden' },
  { name: 'Fun Land', path: '/fun-land', icon: Gamepad2, tone: 'blue', note: 'Play three mini-games' },
  { name: 'Happiness Wheel', path: '/happiness-wheel', icon: Star, tone: 'yellow', note: 'Spin for a happy task' },
  { name: 'Cozy Café', path: '/cozy-cafe', icon: Coffee, tone: 'peach', note: 'Make a cozy moment' },
  { name: 'Appreciation Wall', path: '/appreciation-wall', icon: Heart, tone: 'pink', note: 'Read kind reminders' },
  { name: 'Treasure Hunt', path: '/treasure-hunt', icon: Sparkles, tone: 'yellow', note: 'Find seven stars' },
  { name: 'Magic Library', path: '/magic-library', icon: Library, tone: 'lavender', note: 'Discover tiny wonders' },
  { name: 'Peaceful Universe', path: '/peaceful-universe', icon: Moon, tone: 'blue', note: 'Slow down and breathe' },
  { name: 'Final Surprise', path: '/final-surprise', icon: Gift, tone: 'pink', note: 'Open the last gift' },
]

function useSfx() {
  const { state } = useStore()
  const { effects, volume } = state.settings
  return useCallback((kind: Sfx) => { if (effects) playSfx(kind, volume) }, [effects, volume])
}

function MusicButton({ className = 'music-button' }: { className?: string }) {
  const { state, update } = useStore()
  const on = state.settings.music
  return (
    <button className={className} aria-pressed={on} aria-label={on ? 'Turn music off' : 'Turn music on'}
      onClick={() => update(c => ({ ...c, settings: { ...c.settings, music: !c.settings.music } }))}>
      {on ? <Volume2 size={18} /> : <VolumeX size={18} />}
    </button>
  )
}

function Header() {
  const [open, setOpen] = useState(false)
  const { state } = useStore()
  return (
    <header className="topbar">
      <Link className="brand" to="/universe" aria-label={`${friend.name}'s Little Universe map`}>
        <span className="brand-mark">✦</span><span>{friend.name}'s Universe</span>
      </Link>
      <nav className={open ? 'nav-open' : ''} aria-label="Main navigation">
        <NavLink to="/universe" onClick={() => setOpen(false)}>Universe</NavLink>
        <NavLink to="/treasure-hunt" onClick={() => setOpen(false)}>Stars <span>{state.stars.length}/7</span></NavLink>
        <NavLink to="/settings" onClick={() => setOpen(false)}><Settings size={18} /><span className="sr-only">Settings</span></NavLink>
      </nav>
      <MusicButton />
      <button className="menu-button" onClick={() => setOpen(v => !v)} aria-label={open ? 'Close menu' : 'Open menu'}>
        {open ? <X /> : <Menu />}
      </button>
    </header>
  )
}

function Mascot({ message = 'A tiny moment of joy is on the way!' }: { message?: string }) {
  const [visible, setVisible] = useState(true)
  useEffect(() => { const t = window.setTimeout(() => setVisible(false), 7000); return () => window.clearTimeout(t) }, [])
  return (
    <AnimatePresence>
      {visible && (
        <motion.aside className="mascot" initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 20, opacity: 0 }}>
          <button className="mascot-close" onClick={() => setVisible(false)} aria-label="Hide mascot"><X size={14} /></button>
          <div className="cloud-face" aria-label="Cheerful cloud mascot"><span>•ᴗ•</span></div>
          <p>{message}</p>
        </motion.aside>
      )}
    </AnimatePresence>
  )
}

function StarCollectible({ id, label }: { id: string; label: string }) {
  const { state, collectStar } = useStore()
  const sfx = useSfx()
  const [burst, setBurst] = useState(false)
  const collected = state.stars.includes(id)
  const collect = () => {
    if (collected) return
    collectStar(id); sfx('star'); setBurst(true)
    window.setTimeout(() => setBurst(false), 1800)
  }
  return (
    <>
      <button className={`hidden-star ${collected ? 'collected' : ''}`} onClick={collect}
        aria-label={collected ? `${label} already collected` : `Discover hidden star: ${label}`}
        title={collected ? 'Collected!' : 'A hidden star'}>
        <Star fill={collected ? 'currentColor' : 'none'} size={20} />
      </button>
      {burst && <Burst />}
    </>
  )
}

function PageShell({ title, eyebrow, children, route }: { title: string; eyebrow: string; children: ReactNode; route: string }) {
  const { visit } = useStore()
  useEffect(() => { visit(route) }, [route]) // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <motion.main className="destination" initial={{ opacity: 0, y: 18, filter: 'blur(8px)' }} animate={{ opacity: 1, y: 0, filter: 'blur(0px)', transitionEnd: { filter: 'none' } }} exit={{ opacity: 0, y: -10, transition: { duration: .22 } }} transition={{ duration: .55, ease: [0.22, 1, 0.36, 1] }}>
      <div className="page-heading">
        <Link className="back-link" to="/universe"><ArrowLeft size={17} /> Universe map</Link>
        <div><p className="eyebrow">{eyebrow}</p><h1>{title}</h1></div>
      </div>
      {children}
    </motion.main>
  )
}

function Welcome() {
  const navigate = useNavigate()
  const sfx = useSfx()
  const [opening, setOpening] = useState(false)
  const enter = () => {
    setOpening(true)
    sfx('win')
    window.setTimeout(() => navigate('/universe'), 900)
  }
  const greeting = `Hey ${friend.name}!`
  return (
    <main className={`welcome ${opening ? 'opening' : ''}`}>
      <MusicButton className="music-button floating" />
      <div className="petals" aria-hidden="true">
        {Array.from({ length: 16 }, (_, i) => <i key={i} style={{ left: `${(i * 61) % 100}%`, animationDelay: `${-i * 1.3}s`, animationDuration: `${11 + (i % 5) * 2}s` }} />)}
      </div>
      <div className="moon-glow" aria-hidden="true" />
      <section className="welcome-card">
        <h1><span className="sr-only">{greeting}</span>
          {greeting.split(' ').map((word, w) => (
            <span className="word" key={w} aria-hidden="true">
              {[...word].map((ch, i) => <motion.span key={i} initial={{ opacity: 0, y: 40, rotate: 12 }} animate={{ opacity: 1, y: 0, rotate: 0 }} transition={{ delay: .3 + (w * 4 + i) * .09, type: 'spring', stiffness: 160, damping: 12 }}>{ch}</motion.span>)}
            </span>
          ))}
        </h1>
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.3, duration: .9 }}>
          <p className="welcome-subtitle">Looks like someone deserves a little break today.</p>
          <p className="welcome-copy">Welcome to your own little universe.</p>
          <button className="primary-button portal-button" onClick={enter}>Enter My Universe <Sparkles size={19} /></button>
        </motion.div>
      </section>
      <div className="portal" aria-hidden="true" />
    </main>
  )
}

const spots = [[9, 76], [22, 50], [11, 20], [34, 14], [40, 68], [51, 40], [62, 11], [70, 71], [77, 41], [90, 17], [91, 74]]

function UniverseMap() {
  const { state } = useStore()
  const progress = Math.round((destinations.filter(d => state.visited.includes(d.path)).length / destinations.length) * 100)
  const line = [...spots].sort((a, b) => a[0] - b[0]).map(p => p.join(' ')).join(' L ')
  return (
    <PageShell title="Your little universe" eyebrow="Universe Map" route="/universe">
      <section className="map-shell">
        <div className="map-top">
          <div><p>Discovery progress</p><strong>{progress}% explored</strong></div>
          <div className="star-counter"><Star fill="currentColor" size={18} /> {state.stars.length} / 7</div>
        </div>
        <div className="progress-track"><span style={{ width: `${progress}%` }} /></div>
        <div className="island-map">
          <svg className="map-path" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
            <motion.path d={`M ${line}`} vectorEffect="non-scaling-stroke" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: .9, duration: 1.4 }} />
          </svg>
          {destinations.map((item, index) => {
            const Icon = item.icon
            const visited = state.visited.includes(item.path)
            return (
              <motion.div className="island" key={item.path} style={{ '--x': `${spots[index][0]}%`, '--y': `${spots[index][1]}%` } as CSSProperties}
                initial={{ opacity: 0, scale: .3 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: index * .07, type: 'spring', stiffness: 180, damping: 14 }} whileHover={{ scale: 1.09 }} whileTap={{ scale: .94 }}>
                <Link to={item.path} className={`island-card ${item.tone}`} aria-label={`Visit ${item.name}`}>
                  <span className="planet" style={{ animationDelay: `${-index * .7}s` }}><Icon size={30} />{visited && <span className="island-number">✓</span>}</span>
                  <strong>{item.name}</strong>
                  <small>{item.note}</small>
                </Link>
              </motion.div>
            )
          })}
        </div>
      </section>
      <Mascot message="Every planet is open. Follow the one that feels nicest today!" />
    </PageShell>
  )
}

function LittleLetter() {
  const sfx = useSfx()
  const [stage, setStage] = useState<'closed' | 'opening' | 'open'>('closed')
  const openLetter = () => {
    if (stage !== 'closed') return
    setStage('opening'); sfx('star')
    window.setTimeout(() => setStage('open'), 850)
  }
  const lines = [...friend.letter]
  return (
    <PageShell title="The little letter" eyebrow={`A note for ${friend.name}`} route="/letter">
      <section className="letter-stage">
        <StarCollectible id="letter" label="letter envelope" />
        {stage !== 'open' ? (
          <motion.button className={`envelope ${stage}`} onClick={openLetter} whileHover={{ y: -6 }} aria-label="Open the letter">
            <span className="envelope-flap" /><span className="seal">{friend.initial}</span>
            <p>Someone left a little note for you...</p>
          </motion.button>
        ) : (
          <motion.article className="letter-paper" initial={{ y: 90, scale: .8, opacity: 0 }} animate={{ y: 0, scale: 1, opacity: 1 }} transition={{ type: 'spring', stiffness: 90, damping: 14 }}>
            <span className="paper-flower">🌷</span>
            <h2>Hey {friend.name}!</h2>
            {lines.map((text, i) => <motion.p key={i} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: .5 + i * .8, duration: .8 }}>{text}</motion.p>)}
            <motion.p className="signature" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: .5 + lines.length * .8 }}>With warm wishes,<br />{friend.from} 🌷</motion.p>
            <button className="secondary-button" onClick={() => setStage('closed')}>Replay animation</button>
          </motion.article>
        )}
      </section>
    </PageShell>
  )
}

const smileMessages = [
  ['Funny', 'Hydration department requests your cooperation.'], ['Cute', 'Your smile deserves its own fan club.'],
  ['Encouragement', 'Official reminder: You are allowed to take breaks.'], ['Random positivity', 'Breaking news: Someone is doing better than they think.'],
  ['Encouragement', 'Today is a good day to be proud of yourself.'], ['Appreciation', 'Your hard work matters, even when progress feels slow.'],
  ['Funny', 'The snack stash believes in you.'], ['Cute', 'Tiny progress counts, especially on slow days.'],
  ['Random positivity', 'A soft breeze and a fresh chance can arrive in ordinary moments.'], ['Encouragement', 'You do not need to have everything figured out today.'],
  ['Funny', 'Your bed called. It says no pressure, but it misses you.'],
  ['Funny', 'Scientists agree: one snack counts as self care.'],
  ['Funny', 'Your to-do list can wait. It has no legs.'],
  ['Funny', 'Warning: dangerous levels of awesome detected.'],
  ['Funny', 'Even your phone needs recharging. Take the hint.'],
  ['Funny', 'A plant somewhere is proud of you for drinking water.'],
  ['Funny', 'Today’s forecast: a high chance of you being great.'],
  ['Cute', 'A tiny cloud is sending you a hug.'],
  ['Cute', 'You are somebody’s favourite notification.'],
  ['Cute', 'The stars saved you a front row seat.'],
  ['Cute', 'Consider this a virtual flower, just for you. 🌷'],
  ['Cute', 'Your laugh is a very good sound.'],
  ['Cute', 'Somewhere a puppy is wagging in your honour.'],
  ['Cute', 'You make ordinary days a bit softer.'],
  ['Encouragement', 'One step is enough for today.'],
  ['Encouragement', 'You have handled harder moments than this one.'],
  ['Encouragement', 'Start small. Small still counts.'],
  ['Encouragement', 'It is okay to ask for help.'],
  ['Encouragement', 'Slow is still moving.'],
  ['Encouragement', 'Be as kind to yourself as you are to others.'],
  ['Appreciation', 'Thank you for being the way you are.'],
  ['Appreciation', 'People feel lighter after talking to you.'],
  ['Appreciation', 'Your effort is noticed, even when nobody says it.'],
  ['Appreciation', 'You bring something good to the people around you.'],
  ['Appreciation', 'The little things you do really matter.'],
  ['Appreciation', 'Having you around is a real gift.'],
  ['Appreciation', 'You are a very good person to know.'],
  ['Random positivity', 'Something nice could happen in the next hour.'],
  ['Random positivity', 'There are good songs you have not heard yet.'],
  ['Random positivity', 'The sky is putting on a new show this evening.'],
  ['Random positivity', 'Fresh starts are free.'],
  ['Random positivity', 'Your next favourite memory has not happened yet.'],
  ['Random positivity', 'Good things also arrive quietly.'],
  ['Random positivity', 'Tomorrow gets a brand new page.'],
] as [string, string][]

function SmileJar() {
  const sfx = useSfx()
  const [shake, setShake] = useState(0)
  const [index, setIndex] = useState(-1)
  const [category, setCategory] = useState('All')
  const [remaining, setRemaining] = useState(smileMessages.map((_, i) => i))
  const filtered = smileMessages.map((item, i) => ({ item, i })).filter(({ item }) => category === 'All' || item[0] === category)
  const next = () => {
    const pool = filtered.filter(({ i }) => remaining.includes(i))
    const available = pool.length ? pool : filtered
    const chosen = available[Math.floor(Math.random() * available.length)]
    setIndex(chosen.i); setShake(v => v + 1); sfx('pop')
    setRemaining(current => {
      const next = current.filter(i => i !== chosen.i)
      return next.length ? next : smileMessages.map((_, i) => i)
    })
  }
  const selected = index >= 0 ? smileMessages[index] : null
  return (
    <PageShell title="The smile jar" eyebrow="One happy note at a time" route="/smile-jar">
      <section className="jar-layout">
        <StarCollectible id="jar" label="smile jar" />
        <div className="jar-wrap"><div className={`jar ${shake ? 'shaking' : ''}`} key={shake}><span className="jar-lid" /><span className="jar-note n1">✦</span><span className="jar-note n2">♡</span><span className="jar-note n3">☺</span></div></div>
        <div className="jar-panel">
          <div className="category-pills">
            {['All', 'Funny', 'Cute', 'Encouragement', 'Appreciation', 'Random positivity'].map(c => (
              <button key={c} className={category === c ? 'active' : ''} onClick={() => setCategory(c)}>{c}</button>
            ))}
          </div>
          <AnimatePresence mode="wait">
            {selected && <motion.div key={index} className="message-card" initial={{ opacity: 0, y: 15, rotate: -2 }} animate={{ opacity: 1, y: 0, rotate: 0 }} exit={{ opacity: 0 }}>
              <small>{selected[0]}</small><p>“{selected[1]}”</p>
            </motion.div>}
          </AnimatePresence>
          <button className="primary-button" onClick={next}>{selected ? 'New smile' : 'Pick a message'} <Sparkles size={18} /></button>
        </div>
      </section>
    </PageShell>
  )
}

function FlowerGarden() {
  const { state, update } = useStore()
  const sfx = useSfx()
  const [selected, setSelected] = useState<number | null>(null)
  const planted = state.garden.filter(item => item.stage > 0).length
  const plant = (plot: number) => { sfx('tap'); setSelected(plot); update(current => ({
    ...current,
    garden: current.garden.map(item => item.plot === plot ? { ...item, stage: item.stage ? item.stage : 1 } : item),
  })) }
  const water = (plot: number) => { sfx('pop'); update(current => ({
    ...current,
    garden: current.garden.map(item => item.plot === plot ? { ...item, watered: true, stage: Math.min(3, item.stage + 1) } : item),
  })) }
  return (
    <PageShell title="The flower garden" eyebrow="Plant, water, and grow" route="/flower-garden">
      <section className="garden-layout">
        <StarCollectible id="garden" label="garden butterfly" />
        <div className="garden-board">
          {state.garden.map(item => (
            <button key={item.plot} className={`garden-plot stage-${item.stage}`} onClick={() => item.stage ? setSelected(item.plot) : plant(item.plot)} aria-label={item.stage ? `View flower in plot ${item.plot + 1}` : `Plant flower in plot ${item.plot + 1}`}>
              {item.stage > 0 && <Bloom stage={item.stage} hue={[335, 265, 15, 205, 300, 350, 245, 25][item.plot]} />}
              {item.stage === 0 && <span className="empty-soil">+</span>}
              {item.watered && item.stage > 0 && <span className="water-drop">◦</span>}
            </button>
          ))}
        </div>
        <aside className="garden-info">
          <p className="eyebrow">Garden progress</p><h2>{planted} flower{planted === 1 ? '' : 's'} growing</h2>
          {selected !== null ? (
            <>
              <p>Plot {selected + 1} · {state.garden[selected].stage >= 3 ? 'Fully blooming' : 'Growing gently'}</p>
              <button className="primary-button" disabled={!state.garden[selected].stage || state.garden[selected].stage >= 3} onClick={() => water(selected)}>{state.garden[selected].stage >= 3 ? 'In full bloom' : 'Water this flower'}</button>
            </>
          ) : <p>Tap an empty plot to plant. Tap your flower to care for it.</p>}
        </aside>
      </section>
    </PageShell>
  )
}

function StarCatcher() {
  const { state, update } = useStore()
  const [status, setStatus] = useState<'idle' | 'playing' | 'over'>('idle')
  const [score, setScore] = useState(0)
  const [time, setTime] = useState(30)
  const [basket, setBasket] = useState(50)
  const [star, setStar] = useState({ left: 50, top: 5 })
  const sfx = useSfx()
  const basketRef = useRef(basket)
  const starRef = useRef(star)
  useEffect(() => { basketRef.current = basket }, [basket])
  useEffect(() => {
    if (status !== 'playing') return
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'ArrowLeft') setBasket(v => Math.max(8, v - 8))
      if (event.key === 'ArrowRight') setBasket(v => Math.min(92, v + 8))
    }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [status])
  useEffect(() => {
    if (status !== 'playing') return
    const timer = window.setInterval(() => setTime(v => {
      if (v <= 1) { setStatus('over'); return 0 }
      return v - 1
    }), 1000)
    return () => window.clearInterval(timer)
  }, [status])
  useEffect(() => {
    if (status === 'over') {
      update(current => ({ ...current, gameRecords: { ...current.gameRecords, starCatcher: Math.max(current.gameRecords.starCatcher, score) } }))
    }
  }, [status, score, update])
  const newStar = () => { starRef.current = { left: 8 + Math.random() * 84, top: 3 }; setStar(starRef.current) }
  const catchStar = () => {
    if (status !== 'playing') return
    setScore(v => v + 1); sfx('pop'); newStar()
  }
  useEffect(() => {
    if (status !== 'playing') return
    const timer = window.setInterval(() => {
      const { left, top } = starRef.current
      if (top >= 82 && Math.abs(left - basketRef.current) < 10) { setScore(v => v + 1); sfx('pop'); newStar() }
      else if (top > 96) newStar()
      else { starRef.current = { left, top: top + 1.4 }; setStar(starRef.current) }
    }, 30)
    return () => window.clearInterval(timer)
  }, [status, sfx])
  const start = () => { setScore(0); setTime(30); setStatus('playing') }
  return (
    <div className="game-card">
      <div className="game-hud"><strong>Star Catcher</strong><span>Score {score}</span><span>Best {state.gameRecords.starCatcher}</span><span>{time}s</span></div>
      {status === 'idle' && <div className="game-overlay"><Sparkles /><h3>Catch the little stars</h3><p>Move the basket with your finger, mouse or arrow keys.</p><button className="primary-button" onClick={start}>Start game</button></div>}
      {status === 'over' && <div className="game-overlay"><h3>Nice catch!</h3><p>You collected {score} stars.</p><button className="primary-button" onClick={start}>Play again</button></div>}
      {status === 'playing' && (
        <div className="star-field" onPointerMove={event => {
          const rect = event.currentTarget.getBoundingClientRect()
          if (rect) setBasket(((event.clientX - rect.left) / rect.width) * 100)
        }}>
          <button className="falling-star" style={{ left: `${star.left}%`, top: `${star.top}%` }} onClick={catchStar} aria-label="Catch star"><Star fill="currentColor" /></button>
          <button className="basket" style={{ left: `${basket}%` }} aria-label="Basket">🧺</button>
        </div>
      )}
      <div className="game-controls">
        <button onClick={() => setBasket(v => Math.max(8, v - 8))} aria-label="Move basket left">←</button>
        <button onClick={() => setBasket(v => Math.min(92, v + 8))} aria-label="Move basket right">→</button>
      </div>
    </div>
  )
}

function BubblePop() {
  const { state, update } = useStore()
  const [status, setStatus] = useState<'idle' | 'playing' | 'over'>('idle')
  const [score, setScore] = useState(0)
  const [combo, setCombo] = useState(1)
  const sfx = useSfx()
  const comboTimer = useRef<number | undefined>(undefined)
  const [time, setTime] = useState(20)
  const [bubbles, setBubbles] = useState<{ id: number; left: number; top: number; size: number; color: string }[]>([])
  useEffect(() => {
    if (status !== 'playing') return
    const timer = window.setInterval(() => setTime(v => {
      if (v <= 1) { setStatus('over'); return 0 }
      return v - 1
    }), 1000)
    return () => window.clearInterval(timer)
  }, [status])
  useEffect(() => {
    if (status === 'over') update(current => ({ ...current, gameRecords: { ...current.gameRecords, bubblePop: Math.max(current.gameRecords.bubblePop, score) } }))
  }, [status, score, update])
  useEffect(() => {
    if (status !== 'playing') return
    const spawn = window.setInterval(() => setBubbles(v => [...v.slice(-9), { id: Date.now(), left: 5 + Math.random() * 82, top: 8 + Math.random() * 68, size: 48 + Math.random() * 48, color: ['pink', 'blue', 'lavender', 'mint'][Math.floor(Math.random() * 4)] }]), 700)
    return () => window.clearInterval(spawn)
  }, [status])
  const pop = (id: number) => { sfx('pop'); window.clearTimeout(comboTimer.current); setBubbles(v => v.filter(b => b.id !== id)); setScore(v => v + combo); setCombo(v => Math.min(5, v + 1)); comboTimer.current = window.setTimeout(() => setCombo(1), 900) }
  const start = () => { setScore(0); setCombo(1); setTime(20); setBubbles([]); setStatus('playing') }
  return (
    <div className="game-card">
      <div className="game-hud"><strong>Bubble Pop</strong><span>Score {score}</span><span>Combo x{combo}</span><span>{time}s</span></div>
      {status === 'idle' && <div className="game-overlay"><h3>Pop the floating bubbles</h3><p>Fast taps build a combo.</p><button className="primary-button" onClick={start}>Start game</button></div>}
      {status === 'over' && <div className="game-overlay"><h3>Bubble break complete!</h3><p>You scored {score}. Best: {state.gameRecords.bubblePop}</p><button className="primary-button" onClick={start}>Play again</button></div>}
      {status === 'playing' && <div className="bubble-field">{bubbles.map(b => <button key={b.id} className={`bubble ${b.color}`} style={{ left: `${b.left}%`, top: `${b.top}%`, width: b.size, height: b.size }} onClick={() => pop(b.id)} aria-label="Pop bubble" />)}</div>}
    </div>
  )
}

function MemoryMatch() {
  const symbols = ['🌷', '🦋', '🌙', '🍓', '☁️', '🌻']
  const [cards, setCards] = useState<{ id: number; symbol: string; matched: boolean }[]>([])
  const [flipped, setFlipped] = useState<number[]>([])
  const [moves, setMoves] = useState(0)
  const [time, setTime] = useState(0)
  const [running, setRunning] = useState(false)
  const start = () => {
    const shuffled = [...symbols, ...symbols].sort(() => Math.random() - .5).map((symbol, id) => ({ id, symbol, matched: false }))
    setCards(shuffled); setFlipped([]); setMoves(0); setTime(0); setRunning(true)
  }
  useEffect(() => { if (!running) return; const timer = window.setInterval(() => setTime(v => v + 1), 1000); return () => window.clearInterval(timer) }, [running])
  const flip = (card: { id: number; symbol: string; matched: boolean }) => {
    if (!running || card.matched || flipped.includes(card.id) || flipped.length === 2) return
    const next = [...flipped, card.id]
    setFlipped(next)
    if (next.length === 2) {
      setMoves(v => v + 1)
      const [a, b] = next.map(id => cards.find(c => c.id === id)!)
      if (a.symbol === b.symbol) {
        const matched = cards.map(c => c.id === a.id || c.id === b.id ? { ...c, matched: true } : c)
        setCards(matched)
        if (matched.every(c => c.matched)) setRunning(false)
        setFlipped([])
      } else window.setTimeout(() => setFlipped([]), 700)
    }
  }
  const complete = cards.length > 0 && cards.every(c => c.matched)
  return (
    <div className="game-card">
      <div className="game-hud"><strong>Memory Match</strong><span>Moves {moves}</span><span>{time}s</span></div>
      {!cards.length && <div className="game-overlay"><h3>Find all the pairs</h3><p>Match every friendly illustration.</p><button className="primary-button" onClick={start}>Start game</button></div>}
      {cards.length > 0 && <div className="memory-grid">{cards.map(card => (
        <button key={card.id} className={`memory-card ${flipped.includes(card.id) || card.matched ? 'flipped' : ''}`} onClick={() => flip(card)} aria-label={flipped.includes(card.id) || card.matched ? card.symbol : 'Hidden memory card'}>
          <span className="card-inner"><span className="card-front">✦</span><span className="card-back">{card.symbol}</span></span>
        </button>
      ))}</div>}
      {complete && <div className="game-overlay complete"><h3>Pairs found!</h3><p>{moves} moves · {time} seconds</p><button className="primary-button" onClick={start}>Play again</button></div>}
    </div>
  )
}

function FunLand() {
  const [game, setGame] = useState<'star' | 'bubble' | 'memory'>('star')
  return (
    <PageShell title="Fun Land" eyebrow="Take a playful break" route="/fun-land">
      <section className="fun-layout">
        <StarCollectible id="fun" label="fun land star" />
        <div className="game-tabs">
          <button className={game === 'star' ? 'active' : ''} onClick={() => setGame('star')}>Star Catcher</button>
          <button className={game === 'bubble' ? 'active' : ''} onClick={() => setGame('bubble')}>Bubble Pop</button>
          <button className={game === 'memory' ? 'active' : ''} onClick={() => setGame('memory')}>Memory Match</button>
        </div>
        {game === 'star' && <StarCatcher />}
        {game === 'bubble' && <BubblePop />}
        {game === 'memory' && <MemoryMatch />}
      </section>
    </PageShell>
  )
}

const wheelChoices = [
  'Take a deep breath', 'Smile for five seconds', 'Stretch your hands', 'Drink some water',
  'Think of something funny', 'Give yourself a compliment', 'Enjoy a tiny dance break',
  'Look away from the screen for a moment',
]

function HappinessWheel() {
  const sfx = useSfx()
  const [spinning, setSpinning] = useState(false)
  const [rotation, setRotation] = useState(0)
  const [result, setResult] = useState<string | null>(null)
  const spin = () => {
    if (spinning) return
    setSpinning(true); setResult(null); sfx('tap')
    const index = Math.floor(Math.random() * wheelChoices.length)
    const segment = 360 / wheelChoices.length
    const next = rotation - (rotation % 360) + 1800 + (360 - index * segment - segment / 2)
    setRotation(next)
    window.setTimeout(() => { setResult(wheelChoices[index]); setSpinning(false); sfx('win') }, 3200)
  }
  return (
    <PageShell title="The happiness wheel" eyebrow="A tiny idea for your next moment" route="/happiness-wheel">
      <section className="wheel-layout">
        <StarCollectible id="wheel" label="happiness wheel star" />
        <div className="wheel-wrap">
          <div className="wheel-pointer" />
          <motion.div className="wheel" animate={{ rotate: rotation }} transition={{ duration: 3.2, ease: [0.12, 0.75, 0.2, 1] }}>
            {['🌬️', '😊', '🙌', '💧', '😂', '💖', '💃', '👀'].map((icon, i) => <span key={i} style={{ transform: `rotate(${i * 45 + 22.5}deg)` }}><b>{icon}</b></span>)}
          </motion.div>
          <button className="wheel-center" onClick={spin} disabled={spinning}>{spinning ? '...' : 'SPIN'}</button>
        </div>
        {result && <Burst />}
        {result && <motion.div className="result-modal" role="dialog" aria-modal="true" initial={{ scale: .9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}>
          <small>Your little moment</small><h2>{result}</h2>
          <button className="primary-button" onClick={spin}>Spin again</button>
          <button className="secondary-button" onClick={() => setResult(null)}>Close</button>
        </motion.div>}
      </section>
    </PageShell>
  )
}

function CozyCafe() {
  const [drink, setDrink] = useState('Cappuccino')
  const [weather, setWeather] = useState<'Sunny' | 'Rainy' | 'Evening'>('Rainy')
  const [preparing, setPreparing] = useState(false)
  const [sound, setSound] = useState(false)
  const { state } = useStore()
  useRain(sound, state.settings.volume)
  const messages = ['This corner feels calmer already.', 'No rush. Let the cup warm your hands.', 'The world can wait for one tiny pause.']
  const [cozyMessage, setCozyMessage] = useState(messages[0])
  const prepare = () => {
    setPreparing(true)
    setCozyMessage(messages[Math.floor(Math.random() * messages.length)])
    window.setTimeout(() => setPreparing(false), 900)
  }
  return (
    <PageShell title="The cozy café" eyebrow="A warm corner, just for you" route="/cozy-cafe">
      <section className={`cafe ${weather.toLowerCase()}`}>
        <StarCollectible id="cafe" label="cozy café cup" />
        <div className="cafe-window"><div className="weather-view">{weather === 'Rainy' ? Array.from({ length: 22 }, (_, i) => <i key={i} className="drop" style={{ left: `${(i * 37) % 100}%`, animationDelay: `${-(i % 7) * .17}s` }} />) : weather === 'Sunny' ? '☀' : '☾ ✦'}</div></div>
        <div className="cafe-shelf"><span>📚</span><span>🌿</span><span>☕</span></div>
        <div className="cafe-table">
          <div className={`drink preparing-${preparing}`}>{preparing ? '...' : <>{drink === 'Juice' ? '🧃' : drink === 'Tea' ? '🍵' : '☕'}<i className="steam" /><i className="steam two" /></>}</div>
          <div><strong>{drink}</strong><p>{cozyMessage}</p></div>
        </div>
        <aside className="cafe-controls">
          <p className="eyebrow">Choose your comfort</p>
          <div>{['Cappuccino', 'Tea', 'Hot chocolate', 'Juice'].map(d => <button key={d} className={drink === d ? 'active' : ''} onClick={() => { setDrink(d); prepare() }}>{d}</button>)}</div>
          <p className="eyebrow">Atmosphere</p>
          <div>{(['Sunny', 'Rainy', 'Evening'] as const).map(w => <button key={w} className={weather === w ? 'active' : ''} onClick={() => setWeather(w)}>{w}</button>)}</div>
          <button className="sound-button" onClick={() => setSound(v => !v)}>{sound ? <Volume2 /> : <VolumeX />} {sound ? 'Rain sound on' : 'Rain sound off'}</button>
        </aside>
      </section>
    </PageShell>
  )
}

const appreciationCards = [
  'Your dedication is admirable.', 'Small progress is still progress.', 'You deserve to appreciate yourself.',
  'Keep believing in your journey.', 'Your effort matters.', 'You bring a lot of warmth to ordinary days.',
]

function AppreciationWall() {
  const [selected, setSelected] = useState<number | null>(null)
  return (
    <PageShell title="The appreciation wall" eyebrow="Kind words to keep nearby" route="/appreciation-wall">
      <section className="wall-layout">
        <StarCollectible id="wall" label="appreciation star" />
        {appreciationCards.map((text, i) => (
          <motion.button key={text} className={`wall-card card-${i % 4} ${selected === i ? 'selected' : ''}`} onClick={() => setSelected(selected === i ? null : i)} whileHover={{ y: -5, rotate: i % 2 ? 1 : -1 }}>
            <span>{i % 3 === 0 ? '🌷' : i % 3 === 1 ? '✨' : '☁️'}</span><p>{text}</p>
          </motion.button>
        ))}
      </section>
    </PageShell>
  )
}

function TreasureHunt() {
  const { state } = useStore()
  const [room, setRoom] = useState(false)
  const complete = state.stars.length === 7
  const messages: Record<string, string> = {
    letter: 'A tiny star found near the letter.', jar: 'This smile gave off a little sparkle.', garden: 'The butterflies left this one behind.',
    fun: 'A cheerful star won a mini-game break.', wheel: 'The wheel stopped on a little surprise.', cafe: 'This one was tucked beside a warm cup.',
    wall: 'Kind words collect their own starlight.',
  }
  return (
    <PageShell title="The hidden treasure" eyebrow="Seven stars are waiting" route="/treasure-hunt">
      <section className="treasure-layout">
        <div className="treasure-map">
          <h2>{state.stars.length} / 7 stars found</h2>
          <div className="treasure-progress">{state.stars.map(id => <Star key={id} fill="currentColor" />)}{Array.from({ length: 7 - state.stars.length }, (_, i) => <Star key={i} />)}</div>
          <div className="found-list">{state.stars.map(id => <p key={id}>✓ {messages[id]}</p>)}</div>
          {complete ? <motion.button className="secret-door" onClick={() => setRoom(true)} initial={{ scale: .9 }} animate={{ scale: 1 }}>Open the secret room <Sparkles /></motion.button> : <p className="hunt-hint">Explore the universe and look for small stars near the content.</p>}
        </div>
        {room && <motion.section className="secret-room" initial={{ opacity: 0 }} animate={{ opacity: 1 }}><span>🌙</span><h2>You found the secret room</h2><p>You made it to the end of every little hunt. This room believes in you and hopes you found a few smiles along the way.</p><button className="secondary-button" onClick={() => setRoom(false)}>Close room</button></motion.section>}
      </section>
    </PageShell>
  )
}

const libraryItems = [
  { category: 'Interesting facts', text: 'Octopuses have three hearts, and two stop beating when they swim.' },
  { category: 'Funny riddle', text: 'What has lots of eyes but cannot see? A potato.' },
  { category: 'Short joke', text: 'I told my plants a joke. They were all rooted in laughter.' },
  { category: 'Light brain teaser', text: 'What gets wetter the more it dries? A towel.' },
  { category: 'Positive thought', text: 'You are allowed to begin again as many times as you need.' },
  { category: 'Random discovery', text: 'A group of flamingos is called a flamboyance.' },
  { category: 'Short joke', text: 'My calendar and I are in a committed relationship. We meet every day.' },
  { category: 'Positive thought', text: 'Rest does not cancel progress; it makes room for the next step.' },
]

function MagicLibrary() {
  const { state, update } = useStore()
  const [category, setCategory] = useState('All')
  const [index, setIndex] = useState(0)
  const categories = ['All', ...Array.from(new Set(libraryItems.map(item => item.category)))]
  const visible = category === 'All' ? libraryItems : libraryItems.filter(item => item.category === category)
  const item = visible[index % visible.length]
  const favorite = state.favorites.includes(libraryItems.indexOf(item))
  const id = libraryItems.indexOf(item)
  const toggleFavorite = () => update(current => ({
    ...current,
    favorites: current.favorites.includes(id) ? current.favorites.filter(i => i !== id) : [...current.favorites, id],
  }))
  return (
    <PageShell title="The magic library" eyebrow="A shelf of tiny discoveries" route="/magic-library">
      <section className="library-layout">
        <aside className="library-shelves">
          {categories.map(c => <button key={c} className={category === c ? 'active' : ''} onClick={() => { setCategory(c); setIndex(0) }}>{c}</button>)}
        </aside>
        <AnimatePresence mode="wait">
          <motion.article key={`${category}-${index}`} className="discovery-card" initial={{ rotateY: 70, opacity: 0 }} animate={{ rotateY: 0, opacity: 1 }} exit={{ opacity: 0 }}>
            <span className="discovery-icon"><BookOpen /></span>
            <small>{item.category}</small><p>{item.text}</p>
            <div>
              <button className="secondary-button" onClick={() => setIndex(v => v + 1)}>Next discovery <ArrowRight size={16} /></button>
              <button className="favorite-button" onClick={toggleFavorite} aria-label={favorite ? 'Remove favorite' : 'Save favorite'}>{favorite ? '♥ Saved' : '♡ Save'}</button>
            </div>
          </motion.article>
        </AnimatePresence>
      </section>
    </PageShell>
  )
}

function PeacefulUniverse() {
  const [running, setRunning] = useState(false)
  const [phase, setPhase] = useState<'Inhale' | 'Hold' | 'Exhale'>('Inhale')
  const [count, setCount] = useState(4)
  useEffect(() => {
    if (!running) return
    const timer = window.setInterval(() => setCount(v => {
      if (v > 1) return v - 1
      if (phase === 'Inhale') { setPhase('Hold'); return 2 }
      if (phase === 'Hold') { setPhase('Exhale'); return 4 }
      setPhase('Inhale')
      return 4
    }), 1000)
    return () => window.clearInterval(timer)
  }, [running, phase])
  const stop = () => { setRunning(false); setPhase('Inhale'); setCount(4) }
  return (
    <PageShell title="The peaceful universe" eyebrow="Nothing to finish right now" route="/peaceful-universe">
      <section className="peaceful-layout">
        <div className="moon"><span>☾</span></div>
        <div className="cloud c1" /><div className="cloud c2" />
        <div className="breathing-center">
          <motion.div className={`breathing-orb ${running ? `phase-${phase.toLowerCase()}` : ''}`} animate={running ? { scale: phase === 'Inhale' ? 1.25 : phase === 'Exhale' ? .82 : 1.25 } : { scale: 1 }} transition={{ duration: running ? (phase === 'Inhale' ? 4 : phase === 'Hold' ? 2 : 4) : .3 }}>
            <strong>{running ? phase : 'Breathe'}</strong><span>{running ? count : '4 · 2 · 4'}</span>
          </motion.div>
          {running ? <button className="secondary-button" onClick={stop}>Stop</button> : <button className="primary-button" onClick={() => setRunning(true)}>Begin relaxation</button>}
        </div>
      </section>
    </PageShell>
  )
}

function FinalSurprise() {
  const { state, update } = useStore()
  const sfx = useSfx()
  const [opened, setOpened] = useState(state.finalViewed)
  const [party, setParty] = useState(0)
  const openGift = () => {
    setOpened(true); setParty(v => v + 1); sfx('win')
    update(current => ({ ...current, finalViewed: true }))
  }
  const share = async () => {
    const url = window.location.origin + import.meta.env.BASE_URL
    if (navigator.share) await navigator.share({ title: `${friend.name}'s Little Universe`, url }).catch(() => undefined)
    else await navigator.clipboard?.writeText(url)
  }
  return (
    <PageShell title="One tiny surprise" eyebrow="A gift for the journey" route="/final-surprise">
      <section className="final-layout">
        {opened && party > 0 && <Burst key={party} />}
        {!opened ? (
          <motion.button className="gift" onClick={openGift} whileHover={{ y: -8, rotate: [-1, 1, 0] }} aria-label="Open the final surprise">
            <span className="gift-lid" /><span className="gift-bow">♥</span><span className="gift-box" /><p>One tiny surprise is waiting for you...</p>
          </motion.button>
        ) : (
          <motion.article className="final-letter" initial={{ opacity: 0, scale: .8 }} animate={{ opacity: 1, scale: 1 }}>
            <span className="final-sparkles">✨ 🌷 ✦</span>
            <h2>Hey {friend.name}! <span aria-hidden="true">❤️</span></h2>
            {friend.finalMessage.map((text, i) => <motion.p key={i} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: .6 + i * .9, duration: .8 }}>{text}</motion.p>)}
            <p className="signature">A little surprise from {friend.from.replace(/^A /, 'a ')}. 🌷</p>
            <div className="final-actions"><button className="secondary-button" onClick={() => setOpened(false)}>Replay animation</button><Link className="secondary-button" to="/universe">Return to universe</Link><button className="secondary-button" onClick={share}>Share link</button></div>
          </motion.article>
        )}
      </section>
    </PageShell>
  )
}

function SettingsPage() {
  const { state, update, resetProgress, resetPreferences } = useStore()
  const [confirm, setConfirm] = useState(false)
  const setSetting = <K extends keyof AppState['settings']>(key: K, value: AppState['settings'][K]) =>
    update(current => ({ ...current, settings: { ...current.settings, [key]: value } }))
  return (
    <PageShell title="Settings" eyebrow="Make the universe feel right" route="/settings">
      <section className="settings-layout">
        <div className="settings-card">
          <h2>Comfort</h2>
          <label><span>Sound effects</span><input type="checkbox" checked={state.settings.effects} onChange={e => setSetting('effects', e.target.checked)} /></label>
          <label><span>Background music</span><input type="checkbox" checked={state.settings.music} onChange={e => setSetting('music', e.target.checked)} /></label>
          <label><span>Reduced motion</span><input type="checkbox" checked={state.settings.reducedMotion} onChange={e => setSetting('reducedMotion', e.target.checked)} /></label>
          <label><span>Master volume</span><input type="range" min="0" max="100" value={state.settings.volume} onChange={e => setSetting('volume', Number(e.target.value))} /></label>
        </div>
        <div className="settings-card">
          <h2>Appearance</h2>
          <div className="theme-options">
            {(['dream', 'sunrise'] as const).map(theme => <button key={theme} className={state.settings.theme === theme ? 'active' : ''} onClick={() => setSetting('theme', theme)}>{theme === 'dream' ? 'Dreamy pastel' : 'Soft sunrise'}</button>)}
          </div>
        </div>
        <div className="settings-card danger-card">
          <h2>Local data</h2>
          <p>Resetting only changes data saved in this browser.</p>
          <button className="secondary-button" onClick={() => setConfirm(true)}>Reset exploration progress</button>
          <button className="secondary-button" onClick={resetPreferences}>Reset preferences</button>
        </div>
      </section>
      {confirm && <div className="dialog-backdrop" role="presentation"><motion.div className="confirm-dialog" role="dialog" aria-modal="true" initial={{ scale: .9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}>
        <h2>Reset exploration progress?</h2><p>This clears visited destinations, collected stars, garden progress, and game records.</p>
        <div><button className="secondary-button" onClick={() => setConfirm(false)}>Cancel</button><button className="primary-button" onClick={() => { resetProgress(); setConfirm(false) }}>Reset</button></div>
      </motion.div></div>}
    </PageShell>
  )
}

function RouteAnnouncer() {
  const location = useLocation()
  useEffect(() => { window.scrollTo({ top: 0, behavior: 'smooth' }) }, [location.pathname])
  return null
}

function AppRoutes() {
  const location = useLocation()
  const { state } = useStore()
  const { theme, reducedMotion, music, volume } = state.settings
  useMusic(music, volume)
  return (
    <MotionConfig reducedMotion={reducedMotion ? 'always' : 'user'}>
    <div className={`universe theme-${theme} ${reducedMotion ? 'calm' : ''}`}>
      <Sky still={reducedMotion} />
      {location.pathname !== '/' && <Header />}
      <RouteAnnouncer />
      <AnimatePresence mode="wait">
        <Routes location={location} key={location.pathname}>
          <Route path="/" element={<Welcome />} />
          <Route path="/universe" element={<UniverseMap />} />
          <Route path="/letter" element={<LittleLetter />} />
          <Route path="/smile-jar" element={<SmileJar />} />
          <Route path="/flower-garden" element={<FlowerGarden />} />
          <Route path="/fun-land" element={<FunLand />} />
          <Route path="/happiness-wheel" element={<HappinessWheel />} />
          <Route path="/cozy-cafe" element={<CozyCafe />} />
          <Route path="/appreciation-wall" element={<AppreciationWall />} />
          <Route path="/treasure-hunt" element={<TreasureHunt />} />
          <Route path="/magic-library" element={<MagicLibrary />} />
          <Route path="/peaceful-universe" element={<PeacefulUniverse />} />
          <Route path="/final-surprise" element={<FinalSurprise />} />
          <Route path="/settings" element={<SettingsPage />} />
          <Route path="*" element={<PageShell title="A little path wandered off" eyebrow="404" route="/404"><p>Try <Link to="/universe">returning to the universe map</Link>.</p></PageShell>} />
        </Routes>
      </AnimatePresence>
    </div>
    </MotionConfig>
  )
}

export default function App() {
  return (
    <StoreProvider>
      <BrowserRouter basename={import.meta.env.BASE_URL}>
        <AppRoutes />
      </BrowserRouter>
    </StoreProvider>
  )
}
