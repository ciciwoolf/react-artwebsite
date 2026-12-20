'use client';

import { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import styles from './fanning-deck.module.css';
import { cloudinaryLoader, placeholderUrl } from '@/lib/cloudinary';

const lerp = (a, b, t) => a + (b - a) * t;
const clamp = (t) => Math.max(0, Math.min(1, t));
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

// Fan slot for card i: card 0 takes the centre, then the slots alternate
// outwards (right, left, right…), so list order = prominence.
function fanSlot (i, n) {
  const centre = (n - 1) / 2;
  const slots = Array.from({ length: n }, (_, s) => s)
    .sort((a, b) => Math.abs(a - centre) - Math.abs(b - centre) || b - a);
  return slots[i];
}

const STEP = 1.12; // wall pitch, in card widths
const DEAL = 0.012; // scroll gap between cards being hung on the wall

// Card size and column count that make the finished wall fill the stage:
// phones try 3 or 4 columns, wider screens 7 or 5, and keep the biggest card.
function layout (stageW, stageH, n) {
  const phone = stageW < 640;
  let best = { cardW: 0, cols: phone ? 3 : 7 };
  for (const cols of phone ? [3, 4] : [7, 5]) {
    const rows = Math.ceil(n / cols);
    const fitW = (stageW - 32) / (cols * STEP - (STEP - 1));
    const fitH = (stageH - 24) / (rows * STEP - (STEP - 1));
    const cardW = Math.max(60, Math.min(150, fitW, fitH));
    if (cardW > best.cardW) best = { cardW, cols };
  }
  return {
    ...best,
    // On a phone the closed deck starts bigger than a wall card, so the first
    // screen isn't a small stamp in empty space.
    deckScale: phone ? 1.5 : 1,
    // Fan half-width in card widths, kept close to the screen edges on phones.
    spread: Math.min(2.9, (stageW / 2 - best.cardW * 0.2) / best.cardW),
  };
}

// Where card i sits in each of the three stages, in "card widths" so the
// whole composition scales with the viewport.
function pose (i, n, stage, cols, spread = 2.9) {
  const k = n > 1 ? (fanSlot(i, n) - (n - 1) / 2) / ((n - 1) / 2) : 0;
  if (stage === 'deck') {
    // Card 0 lies flat on top; the ones beneath peek out at small angles.
    return { x: (((i * 7) % 5) - 2) * 0.02, y: i * 0.012, z: -i * 0.02, ry: 0, rz: i === 0 ? 0 : ((i * 37) % 11) - 5 };
  }
  if (stage === 'fan') {
    const s = spread / 2.9;
    return { x: k * spread, y: (k * k * 0.55 - 0.15) * s, z: -Math.abs(k) * 1.4, ry: -k * 38, rz: k * 14 };
  }
  const rows = Math.ceil(n / cols);
  const col = i % cols;
  const row = Math.floor(i / cols);
  // Centre a short last row instead of leaving it flush left.
  const inRow = row === rows - 1 ? n - row * cols : cols;
  return { x: (col - (inRow - 1) / 2) * STEP, y: (row - (rows - 1) / 2) * STEP, z: 0, ry: 0, rz: 0 };
}

export function FanningDeck ({ works }) {
  const sectionRef = useRef(null);
  const stageRef = useRef(null);
  const cardRefs = useRef([]);
  const hintRef = useRef(null);
  const [progress, setProgress] = useState(0);
  const n = works.length;

  useEffect(() => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let frame = 0;

    const render = () => {
      frame = 0;
      const section = sectionRef.current;
      const stage = stageRef.current;
      if (!section || !stage) return;
      const { cardW, cols, deckScale, spread } = layout(stage.clientWidth, stage.clientHeight, n);

      let p = 1;
      if (!reduce) {
        const rect = section.getBoundingClientRect();
        const travel = section.offsetHeight - window.innerHeight;
        p = travel > 0 ? clamp(-rect.top / travel) : 1;
      }
      // 0–0.35: deck fans out. 0.45–0.9: cards are hung on the wall one at a
      // time, in order, so the move reads as dealing rather than a scramble.
      const t1 = ease(clamp(p / 0.35));
      const dealFor = 0.45 - (n - 1) * DEAL;

      cardRefs.current.forEach((el, i) => {
        if (!el) return;
        const t2 = ease(clamp((p - 0.45 - i * DEAL) / dealFor));
        const a = pose(i, n, 'deck', cols, spread);
        const b = pose(i, n, 'fan', cols, spread);
        const w = pose(i, n, 'wall', cols, spread);
        const [from, to, t] = t2 > 0 ? [b, w, t2] : [a, b, t1];
        const cw = cardW * lerp(deckScale, 1, t1);
        const h = cw * lerp(1.25, 1, t2);
        const x = lerp(from.x, to.x, t) * cw;
        const y = lerp(from.y, to.y, t) * cw - h / 2;
        const z = lerp(from.z, to.z, t) * cw;
        el.style.width = `${cw}px`;
        el.style.height = `${h}px`;
        el.style.marginLeft = `${-cw / 2}px`;
        // Hung cards sit in front of what is left of the fan; the card in
        // flight goes over both.
        el.style.zIndex = t2 >= 1 ? 2 * n : t2 > 0 ? 3 * n : n - i;
        el.style.transform =
          `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, ${z.toFixed(1)}px) ` +
          `rotateY(${lerp(from.ry, to.ry, t).toFixed(2)}deg) rotateZ(${lerp(from.rz, to.rz, t).toFixed(2)}deg)`;
      });
      // "Scroll" hint rides just above the deck's top-right corner and fades
      // out as soon as the deck starts to fan.
      const hint = hintRef.current;
      if (hint) {
        const deckW = cardW * deckScale;
        hint.style.transform = `translate(${(deckW / 2 - 10).toFixed(1)}px, ${(-deckW * 0.625 - 40).toFixed(1)}px)`;
        hint.style.opacity = String(1 - clamp(p / 0.06));
      }
      setProgress(p);
    };

    const schedule = () => { if (!frame) frame = requestAnimationFrame(render); };
    render();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
    };
  }, [n]);

  const onCardLoad = (e) => {
    e.currentTarget.parentElement.dataset.loaded = 'true';
  };

  return (
    <section ref={sectionRef} className={styles.intro} aria-label="Introduction">
      <div className={styles.sticky}>
        <header className={styles.header} style={{ opacity: 1 - clamp((progress - 0.45) / 0.45) * 0.15 }}>
          <h1 className={styles.name}>Cici Woolf</h1>
          <p className={styles.subtitle}>Oil · Watercolor · Gouache · JavaScript</p>
        </header>

        <div ref={stageRef} className={styles.stage} aria-hidden="true">
          <span ref={hintRef} className={styles.hint}>Scroll ↓</span>
          {works.map((art, i) => (
            <div
              key={art.slug || art.mediaUrl}
              ref={(el) => { cardRefs.current[i] = el; }}
              className={styles.card}
              style={{ backgroundImage: `url(${placeholderUrl(art.mediaUrl)})` }}
            >
              <Image
                loader={cloudinaryLoader}
                src={art.mediaUrl}
                alt=""
                fill
                sizes="(max-width: 640px) 160px, 150px"
                // Every card is on screen in the first frame, so none should
                // lazy-load; only the top of the deck gets preload priority.
                {...(i < 3 ? { priority: true } : { loading: 'eager' })}
                className={styles.img}
                onLoad={onCardLoad}
              />
            </div>
          ))}
        </div>

        <footer className={styles.footer}>
          {progress > 0.92 && (
            <Link href="/gallery" className={styles.enter}>Walk along the wall →</Link>
          )}
        </footer>
      </div>
    </section>
  );
}
