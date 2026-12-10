import { useEffect, useRef } from 'react'

/* ---------- Sound: made in the browser, so there are no audio files ---------- */
let ctx: AudioContext | null = null
function audio(): AudioContext | null {
  if (typeof window === 'undefined' || !window.AudioContext) return null
  ctx ??= new AudioContext()
  if (ctx.state === 'suspended') void ctx.resume()
  return ctx
}

function note(freq: number, delay: number, length: number, gain: number) {
  const a = audio()
  if (!a || gain <= 0) return
  const at = a.currentTime + delay
  const osc = a.createOscillator()
  const amp = a.createGain()
  osc.type = 'sine'
  osc.frequency.value = freq
  amp.gain.setValueAtTime(0.0001, at)
  amp.gain.exponentialRampToValueAtTime(gain, at + 0.02)
  amp.gain.exponentialRampToValueAtTime(0.0001, at + length)
  osc.connect(amp).connect(a.destination)
  osc.start(at)
  osc.stop(at + length + 0.05)
}

export type Sfx = 'tap' | 'pop' | 'star' | 'win'
const sounds: Record<Sfx, number[]> = {
  tap: [660], pop: [880, 1320], star: [784, 1047, 1568], win: [523, 659, 784, 1047, 1319],
}
export function playSfx(kind: Sfx, volume: number) {
  sounds[kind].forEach((f, i) => note(f, i * 0.08, 0.35, (volume / 100) * 0.16))
}

/* A soft, slow music-box loop on a pentatonic scale */
export function useMusic(on: boolean, volume: number) {
  useEffect(() => {
    if (!on) return
    const melody = [523, 659, 784, 880, 784, 659, 587, 659, 440, 523, 659, 784, 659, 587, 523, 392]
    let step = 0
    const tick = () => {
      if (document.hidden || audio()?.state !== 'running') return
      const v = (volume / 100) * 0.09
      note(melody[step % melody.length], 0, 1.6, v)
      if (step % 4 === 0) note(melody[step % melody.length] / 4, 0, 2.6, v * 0.8)
      step++
    }
    const unlock = () => audio()
    window.addEventListener('pointerdown', unlock)
    unlock()
    const timer = window.setInterval(tick, 560)
    return () => { window.clearInterval(timer); window.removeEventListener('pointerdown', unlock) }
  }, [on, volume])
}

/* Rain for the café */
export function useRain(on: boolean, volume: number) {
  useEffect(() => {
    const a = on ? audio() : null
    if (!a) return
    const buffer = a.createBuffer(1, a.sampleRate * 2, a.sampleRate)
    const data = buffer.getChannelData(0)
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
    const src = a.createBufferSource()
    const filter = a.createBiquadFilter()
    const amp = a.createGain()
    src.buffer = buffer
    src.loop = true
    filter.type = 'lowpass'
    filter.frequency.value = 900
    amp.gain.value = (volume / 100) * 0.12
    src.connect(filter).connect(amp).connect(a.destination)
    src.start()
    return () => src.stop()
  }, [on, volume])
}

/* ---------- Living sky: twinkling stars, shooting stars, a star trail ---------- */
export function Sky({ still }: { still: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const canvas = ref.current
    // jsdom has no canvas
    if (!canvas || navigator.userAgent.includes('jsdom')) return
    const g = canvas.getContext('2d')
    if (!g) return
    const calm = still || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    let w = 0, h = 0, frame = 0
    let stars: { x: number; y: number; r: number; p: number; s: number }[] = []
    let shooting: { x: number; y: number; life: number } | null = null
    let trail: { x: number; y: number; vx: number; vy: number; life: number }[] = []

    const draw = (t: number) => {
      g.clearRect(0, 0, w, h)
      for (const s of stars) {
        g.globalAlpha = calm ? 0.7 : 0.35 + 0.65 * Math.abs(Math.sin(t / 1000 * s.s + s.p))
        g.fillStyle = '#fff6dc'
        g.beginPath(); g.arc(s.x, s.y, s.r, 0, 7); g.fill()
      }
      if (calm) { g.globalAlpha = 1; return }
      if (!shooting && Math.random() < 0.004) shooting = { x: Math.random() * w, y: Math.random() * h * 0.4, life: 1 }
      if (shooting) {
        const tail = g.createLinearGradient(shooting.x, shooting.y, shooting.x - 120, shooting.y - 50)
        tail.addColorStop(0, '#fff'); tail.addColorStop(1, 'transparent')
        g.globalAlpha = shooting.life; g.strokeStyle = tail; g.lineWidth = 2
        g.beginPath(); g.moveTo(shooting.x, shooting.y); g.lineTo(shooting.x - 120, shooting.y - 50); g.stroke()
        shooting.x += 9; shooting.y += 3.8; shooting.life -= 0.014
        if (shooting.life <= 0) shooting = null
      }
      trail = trail.filter(p => p.life > 0)
      for (const p of trail) {
        g.globalAlpha = p.life; g.fillStyle = '#ffd98a'
        g.beginPath()
        for (let i = 0; i < 8; i++) {
          const r = (i % 2 ? 1.2 : 5) * p.life, a = i * Math.PI / 4
          g.lineTo(p.x + Math.cos(a) * r, p.y + Math.sin(a) * r)
        }
        g.fill()
        p.x += p.vx; p.y += p.vy; p.life -= 0.025
      }
      g.globalAlpha = 1
      frame = requestAnimationFrame(draw)
    }
    const resize = () => {
      const ratio = Math.min(window.devicePixelRatio || 1, 2)
      w = window.innerWidth; h = window.innerHeight
      canvas.width = w * ratio; canvas.height = h * ratio
      g.setTransform(ratio, 0, 0, ratio, 0, 0)
      stars = Array.from({ length: Math.min(190, Math.round(w * h / 6500)) }, () => ({
        x: Math.random() * w, y: Math.random() * h, r: 0.4 + Math.random() * 1.4, p: Math.random() * 7, s: 0.4 + Math.random(),
      }))
      cancelAnimationFrame(frame)
      draw(0)
    }
    const move = (e: PointerEvent) => {
      if (calm || trail.length > 40 || Math.random() > 0.45) return
      trail.push({ x: e.clientX, y: e.clientY, vx: Math.random() - 0.5, vy: Math.random(), life: 1 })
    }
    resize()
    window.addEventListener('resize', resize)
    window.addEventListener('pointermove', move)
    return () => { cancelAnimationFrame(frame); window.removeEventListener('resize', resize); window.removeEventListener('pointermove', move) }
  }, [still])
  return <canvas ref={ref} className="sky-canvas" aria-hidden="true" />
}

/* ---------- Celebration burst ---------- */
export function Burst() {
  const bits = useRef(Array.from({ length: 70 }, (_, i) => ({
    x: (Math.random() - 0.5) * 90,
    y: (Math.random() - 0.65) * 90,
    d: Math.random() * 0.25,
    c: ['#ffd98a', '#ff9fc4', '#b8a6ff', '#9fe3c4', '#9fd4ff'][i % 5],
    s: ['✦', '♥', '✿', '●'][i % 4],
  }))).current
  return (
    <div className="burst" aria-hidden="true">
      {bits.map((b, i) => (
        <span key={i} style={{ '--x': `${b.x}vw`, '--y': `${b.y}vh`, color: b.c, animationDelay: `${b.d}s` } as React.CSSProperties}>{b.s}</span>
      ))}
    </div>
  )
}

/* ---------- A flower that grows: bud, tulip, full bloom ---------- */
export function Bloom({ stage, hue }: { stage: number; hue: number }) {
  const petal = `hsl(${hue} 85% 74%)`
  return (
    <svg className="bloom" viewBox="0 0 80 100" aria-hidden="true">
      <path className="stem" d={stage === 1 ? 'M40 98 Q37 85 40 74' : 'M40 98 Q33 70 40 42'} />
      <path className="leaf" d={stage === 1 ? 'M40 80 Q22 78 20 66 Q36 66 40 80 M39 78 Q54 74 58 62 Q42 63 39 78' : 'M38 78 Q18 76 14 60 Q34 60 38 78 M37 68 Q56 66 64 50 Q42 50 37 68'} />
      {stage === 2 && <path key="bud" className="head" fill={petal} d="M26 28 Q26 52 40 52 Q54 52 54 28 L47 36 L40 22 L33 36 Z" />}
      {stage >= 3 && (
        <g key="full" className="head">
          {Array.from({ length: 8 }, (_, i) => <ellipse key={i} cx="40" cy="20" rx="9" ry="17" fill={petal} stroke="#fff" strokeWidth="1" transform={`rotate(${i * 45} 40 36)`} />)}
          <circle cx="40" cy="36" r="10" fill="#ffcf5c" />
        </g>
      )}
    </svg>
  )
}
