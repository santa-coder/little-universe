import { useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { friend } from './friend'
import { Burst } from './magic'
import './Reasons.css'

// Why she is special. Change any line to something true about her.
const reasons = [
  'Your smile. You may not notice it, but it changes the mood of my whole day.',
  'The way you keep going, even on days when you are tired and nobody is clapping.',
  'You care about people quietly, without asking for anything back.',
  'With you I can just be myself. No acting, no trying too hard.',
  'Even your silly talks are something I look forward to.',
  'You are stronger than you think. I wish you could see it the way I do.',
  'When something good happens to me, you are one of the first people I want to tell.',
  'You are you. There is no second copy, and I am lucky I got to know this one.',
]
// where each star sits: together they make a heart
const heart = [[50, 28], [70, 10], [90, 28], [78, 60], [50, 90], [22, 60], [10, 28], [30, 10]]

export default function Reasons({ onTap }: { onTap: () => void }) {
  const [seen, setSeen] = useState<number[]>([])
  const [active, setActive] = useState<number | null>(null)
  const done = seen.length === reasons.length

  const open = (i: number) => {
    onTap()
    setActive(i)
    setSeen(s => (s.includes(i) ? s : [...s, i]))
  }

  return (
    <section className="reasons">
      <h2>Why you're special to me</h2>
      <p className="reasons-hint">{done ? `All of this is you, ${friend.name}.` : `Tap a star. ${seen.length} of ${reasons.length} found.`}</p>
      <div className="reasons-sky">
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          {done && <motion.path d={`M ${heart.map(p => p.join(' ')).join(' L ')} Z`} vectorEffect="non-scaling-stroke" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 1.6 }} />}
        </svg>
        {heart.map(([x, y], i) => (
          <button key={i} className={`reason-star ${seen.includes(i) ? 'lit' : ''} ${active === i ? 'active' : ''}`} style={{ left: `${x}%`, top: `${y}%`, animationDelay: `${-i * .4}s` }} onClick={() => open(i)} aria-label={`Reason ${i + 1}`}>★</button>
        ))}
      </div>
      <div className="reasons-card" aria-live="polite">
        <AnimatePresence mode="wait">
          <motion.p key={active ?? 'start'} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
            {active === null ? 'Eight stars, eight reasons.' : reasons[active]}
          </motion.p>
        </AnimatePresence>
      </div>
      {done && <Burst />}
    </section>
  )
}
