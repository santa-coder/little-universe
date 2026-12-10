import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { friend } from './friend'
import { Burst } from './magic'
import './SecretRoom.css'

// Your words for the secret room. Change them as you like.
const story = [
  'You found all seven stars. So here is a secret.',
  'This place did not appear by magic. I made it, for you.',
  'Every planet, every flower, every little note was put here hoping it would make you smile.',
  'I wanted you to have somewhere to come on the days that feel heavy.',
]
const wishes = [
  'May you always find a reason to smile.',
  'May your hard work bloom into everything you dream of.',
  'May you never feel that you are alone.',
  'May you see yourself the way I see you.',
  'May we keep making memories together.',
]
const finale = 'You are really special to me.'

export default function SecretRoom({ onClose, onLight }: { onClose: () => void; onLight: () => void }) {
  const [step, setStep] = useState(0)
  const [released, setReleased] = useState(0)
  const closeRef = useRef<HTMLButtonElement>(null)
  const done = released >= wishes.length

  useEffect(() => {
    closeRef.current?.focus()
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', key)
    document.body.style.overflow = 'hidden'
    return () => { window.removeEventListener('keydown', key); document.body.style.overflow = '' }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (step >= story.length) return
    const t = window.setTimeout(() => setStep(s => s + 1), step === 0 ? 900 : 3600)
    return () => window.clearTimeout(t)
  }, [step])

  const release = () => { onLight(); setReleased(n => n + 1) }
  const reading = step < story.length || released === 0

  return createPortal(
    <motion.div className="dream" role="dialog" aria-modal="true" aria-label="The secret room" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 1.2 }}>
      <div className="dream-aurora" aria-hidden="true" />
      {Array.from({ length: 70 }, (_, i) => <i key={i} className="dream-star" aria-hidden="true" style={{ left: `${(Math.abs(Math.sin(i * 12.9898)) * 43758) % 100}%`, top: `${(Math.abs(Math.sin(i * 78.233)) * 24634) % 62}%`, animationDelay: `${-(i % 9) * .4}s` }} />)}
      <div className="dream-moon" aria-hidden="true" />
      <svg className="dream-hills" viewBox="0 0 100 20" preserveAspectRatio="none" aria-hidden="true">
        <path fill="#3b2a66" d="M0 20 V12 Q12 3 25 11 T52 9 Q66 1 80 10 T100 8 V20 Z" />
        <path fill="#241a48" d="M0 20 V16 Q18 9 36 16 T70 15 Q86 10 100 15 V20 Z" />
      </svg>
      <div className="dream-lake" aria-hidden="true"><b /></div>

      {/* sky lanterns drifting in the distance */}
      {Array.from({ length: 12 }, (_, i) => <span key={i} className="lantern far" aria-hidden="true" style={{ left: `${(i * 29 + 5) % 96}%`, animationDelay: `${-i * 2.3}s`, animationDuration: `${22 + (i % 4) * 5}s` }} />)}
      {/* one lantern for each wish she releases */}
      {Array.from({ length: released }, (_, i) => <span key={i} className="lantern wish" aria-hidden="true" style={{ '--x': `${[7, 84, 17, 74, 46][i]}vw`, '--y': `${[32, 29, 43, 41, 3][i]}svh` } as CSSProperties} />)}
      {Array.from({ length: 18 }, (_, i) => <i key={i} className="firefly" aria-hidden="true" style={{ left: `${(i * 53) % 100}%`, bottom: `${(i * 7) % 28}%`, animationDelay: `${-i * .8}s` }} />)}

      <button ref={closeRef} className="dream-close" onClick={onClose}>Close</button>

      <div className="dream-words" aria-live="polite">
        <h2>For {friend.name}</h2>
        <AnimatePresence mode="wait">
          <motion.p key={done ? 'end' : reading ? `s${step}` : `w${released}`} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -12 }} transition={{ duration: .7 }}>
            {done ? finale : reading ? story[Math.min(Math.max(step - 1, 0), story.length - 1)] : wishes[released - 1]}
          </motion.p>
        </AnimatePresence>
        {done ? (
          <motion.small initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.2 }}>With all my heart, {friend.from} 🌷</motion.small>
        ) : step >= story.length && (
          <motion.button className="dream-button" onClick={release} initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
            {released === 0 ? 'Release a lantern' : `Release another (${wishes.length - released} left)`}
          </motion.button>
        )}
      </div>
      {done && <Burst />}
    </motion.div>,
    document.body,
  )
}
