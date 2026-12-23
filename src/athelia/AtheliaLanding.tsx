'use client';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import './athelia.css';
import { useArrive } from './hooks';
import { Mark, Wordmark } from './Logo';
import { Mountains } from './Mountains';
import { ResearchField } from './ResearchField';
import type { ShapeName } from './shapes';
import { StarSun } from './StarSun';

const HEADLINE = ['Intelligence should', 'not be a privilege'];
const WORDS = ['Accessible', 'Affordable', 'Open'];
const MISSION = 'We are fundamentally reducing the cost of using AI by rethinking how intelligent systems operate, reason, manage context and execute tasks. So anyone can use it, whatever their finances, location or technical expertise.';
const RESEARCH: { id: ShapeName; title: string; text: string; picture: string }[] = [
  { id: 'inference', title: 'Inference efficiency', text: 'Reaching an answer with far less computation.', picture: 'Many streams of dots arrive and only a few pass through' },
  { id: 'agents', title: 'Intelligent agent architectures', text: 'Giving each part of a task only the effort it needs.', picture: 'One central cluster of dots exchanging messages with eight smaller ones' },
  { id: 'memory', title: 'Memory systems', text: 'Keeping what matters, so nothing is worked out twice.', picture: 'A stack of dotted pages with one page drawn out' },
  { id: 'compute', title: 'Computational optimization', text: 'Doing the same mathematics in fewer steps.', picture: 'A grid of dots in which only the Athelia star is filled in' }
];
const EVERYONE: [string, string][] = [['en', 'for everyone'], ['hi', 'सबके लिए'], ['ta', 'அனைவருக்கும்'], ['bn', 'সবার জন্য'], ['te', 'అందరి కోసం'], ['gu', 'બધા માટે'], ['kn', 'ಎಲ್ಲರಿಗಾಗಿ'], ['ml', 'എല്ലാവർക്കും'], ['pa', 'ਸਭ ਲਈ'], ['ur', 'سب کے لیے']];

const vars = (v: Record<string, number>) => v as React.CSSProperties;

/** The bar changes colour with whatever is behind it: day sky, night sky or paper. */
function Header({ email }: { email?: string }) {
  const [tone, setTone] = useState('sky');
  useEffect(() => {
    let raf = 0;
    const read = () => {
      raf = 0; const box = (s: string) => document.querySelector(s)?.getBoundingClientRect(), f = box('.ath-flight'), n = box('.ath-india');
      const flown = f && f.bottom > 38 ? -f.top / (f.height - window.innerHeight) : -1, dark = flown > .488 || (!!n && n.top <= 38 && n.bottom > 70);
      setTone(dark ? 'night' : flown >= 0 || window.scrollY < 40 ? 'sky' : 'paper');
    };
    const ask = () => { if (!raf) raf = requestAnimationFrame(read); };
    ask(); window.addEventListener('scroll', ask, { passive: true }); window.addEventListener('resize', ask);
    return () => { cancelAnimationFrame(raf); window.removeEventListener('scroll', ask); window.removeEventListener('resize', ask); };
  }, []);
  return (
    <header className="ath-top" data-tone={tone}>
      <a className="ath-logo" href="#top" aria-label="Athelia AI, back to top"><Mark className="ath-mark" /><Wordmark className="ath-word" /></a>
      <nav aria-label="Main">
        <a href="#mission">Mission</a><a href="#research">Research</a><a href="#vision">Vision</a>
        {email && <a className="ath-write" href={`mailto:${email}`}>Write to us</a>}
      </nav>
    </header>
  );
}

function Headline() {
  let n = 0;
  return (
    <>
      <h1>{HEADLINE.map(line => <span key={line} className="ath-line">{line.split(' ').map(w => <span key={w} className="ath-clip"><span style={vars({ '--i': n++ })}>{w}</span>{' '}</span>)}</span>)}</h1>
      <p>Athelia AI is making artificial intelligence accessible, affordable and open to everyone.</p>
      <a className="ath-btn" href="#research">Explore our research</a>
    </>
  );
}

/** The 3D flight: this section is several screens tall, and scrolling through it moves the scene. */
function Flight({ onFail }: { onFail: () => void }) {
  const box = useRef<HTMLElement>(null), canvas = useRef<HTMLCanvasElement>(null), hero = useRef<HTMLDivElement>(null), mission = useRef<HTMLDivElement>(null), head = useRef<HTMLHeadingElement>(null), list = useRef<HTMLUListElement>(null);
  useEffect(() => {
    let stop = () => {}, gone = false;
    import('./scene').then(({ start }) => {
      if (gone) return;
      stop = start(canvas.current!, {
        progress: () => { const b = box.current!.getBoundingClientRect(); return Math.min(1, Math.max(0, -b.top / (b.height - canvas.current!.clientHeight))); },
        hero: hero.current!, mission: mission.current!, head: head.current!, areas: [...list.current!.children] as HTMLElement[], words: WORDS, shapes: RESEARCH.map(r => r.id)
      });
    }).catch(() => { if (!gone) onFail(); });
    return () => { gone = true; stop(); };
  }, [onFail]);
  return (
    <section className="ath-flight" id="top" ref={box}>
      <i className="ath-stop" id="mission" style={vars({ '--at': .3 })} /><i className="ath-stop" id="research" style={vars({ '--at': .56 })} />
      <div className="ath-stage">
        <canvas ref={canvas} aria-hidden="true" />
        <div className="ath-hero" ref={hero}><Headline /></div>
        <div className="ath-aim" ref={mission}><h2 className="ath-hide">{WORDS.join(', ')}</h2><p>{MISSION}</p></div>
        <div className="ath-guide">
          <h2 ref={head}>Four ways to make intelligence cost less</h2>
          <ul ref={list}>{RESEARCH.map(r => <li key={r.id}><h3>{r.title}</h3><p>{r.text}</p></li>)}</ul>
        </div>
      </div>
    </section>
  );
}

/* The same story without 3D, for people who ask for less motion and for browsers without WebGL. */
function Hero() {
  return <section className="ath-hero ath-calm" id="top"><Headline /><StarSun /></section>;
}

/** The mission turns from grey to ink, word by word, as it is scrolled through. */
function Mission() {
  const ref = useRef<HTMLParagraphElement>(null), words = MISSION.split(' ');
  useEffect(() => {
    const e = ref.current!; if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let raf = 0;
    const read = () => { raf = 0; const b = e.getBoundingClientRect(), H = window.innerHeight; e.style.setProperty('--p', String(Math.min(1, Math.max(0, (H * .82 - b.top) / (b.height + H * .22))) * 1.04)); };
    const ask = () => { if (!raf) raf = requestAnimationFrame(read); };
    read(); window.addEventListener('scroll', ask, { passive: true }); window.addEventListener('resize', ask);
    return () => { cancelAnimationFrame(raf); window.removeEventListener('scroll', ask); window.removeEventListener('resize', ask); };
  }, []);
  return (
    <section className="ath-mission" id="mission">
      <h2 className="ath-hide">Our mission</h2>
      <p ref={ref} style={vars({ '--n': words.length })}>{words.map((w, i) => <span key={i} style={vars({ '--i': i })}>{w}{' '}</span>)}</p>
    </section>
  );
}

/** Moves on by itself until somebody chooses an area. Hovering or focusing the list pauses it. */
function Research() {
  const [on, setOn] = useState(0), [auto, setAuto] = useState(true), [ref, here] = useArrive<HTMLElement>('0px 0px -40% 0px');
  return (
    <section className="ath-research" id="research" ref={ref}>
      <div className="ath-picture"><ResearchField shape={RESEARCH[on].id} label={RESEARCH[on].picture} /></div>
      <div className="ath-areas">
        <h2>Four ways to make intelligence cost less</h2>
        <ul className={auto && here ? 'ath-auto' : undefined}>
          {RESEARCH.map((r, i) => (
            <li key={r.id}>
              <button type="button" aria-pressed={i === on} onClick={() => { setOn(i); setAuto(false); }}>
                <strong>{r.title}</strong><span>{r.text}</span>
                <i onAnimationEnd={() => auto && setOn((on + 1) % RESEARCH.length)} />
              </button>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

function India() {
  const [k, setK] = useState(0);
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const t = window.setInterval(() => { if (!document.hidden) setK(v => (v + 1) % EVERYONE.length); }, 2600); return () => window.clearInterval(t);
  }, []);
  return (
    <section className="ath-india">
      <Mountains />
      <div><h2>Born in India,<br />built for the world</h2>
        <p className="ath-every"><span className="ath-hide">AI for everyone</span><span key={k} aria-hidden="true" lang={EVERYONE[k][0]}>{EVERYONE[k][1]}</span></p></div>
    </section>
  );
}

function Vision({ email }: { email?: string }) {
  const [ref, here] = useArrive<HTMLElement>();
  return (
    <section className={'ath-vision' + (here ? '' : ' ath-wait')} id="vision" ref={ref}>
      <h2>A future where access to intelligence is limited by human imagination, not financial capacity.</h2>
      {email && <a className="ath-btn" href={`mailto:${email}`}>{email}</a>}
    </section>
  );
}

function Footer() {
  const [ref, here] = useArrive<HTMLElement>('0px');
  return (
    <footer className={'ath-foot' + (here ? '' : ' ath-wait')} ref={ref}>
      <Wordmark className="ath-big" /><p>© {new Date().getFullYear()} Athelia AI</p>
    </footer>
  );
}

const canFly = () => {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return false;
  try { return !!document.createElement('canvas').getContext('webgl2'); } catch { return false; }
};

export function AtheliaLanding({ contactEmail }: { contactEmail?: string }) {
  const [fly, setFly] = useState(true), fail = useRef(() => setFly(false)).current;
  useLayoutEffect(() => { if (!canFly()) setFly(false); }, []);
  return (
    <div className="athelia">
      <a className="ath-skip" href="#mission">Skip to content</a>
      <Header email={contactEmail} />
      <main>{fly ? <Flight onFail={fail} /> : <><Hero /><Mission /><Research /></>}<India /><Vision email={contactEmail} /></main>
      <Footer />
    </div>
  );
}
