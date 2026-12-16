import { useEffect, useState } from 'react';
import { getHealth, type HealthResponse } from '../../services/api/health';
const steps = [
  { number: '01', icon: '◉', title: 'Share what you have', description: 'Donors post surplus food safely and easily, making every extra meal count.' },
  { number: '02', icon: '⌁', title: 'Connect with a need', description: 'Community organizations find food that fits the people they serve.' },
  { number: '03', icon: '↗', title: 'Deliver a difference', description: 'Volunteers help food reach people while it is still fresh and useful.' },
];
export function LandingPage() {
  const [health, setHealth] = useState<HealthResponse | null>(null);
  useEffect(() => { let active = true; getHealth().then(data => { if (active) setHealth(data); }).catch(() => {}); return () => { active = false; }; }, []);
  return <>
    <section className="hero"><div className="hero-copy"><div className="eyebrow">✳ A COMMUNITY-DRIVEN FOOD RESCUE PLATFORM</div><h1>A little extra.<br/><em>A lot of good.</em></h1><p>Every day, good food goes to waste while neighbors go without. Bakhsh brings donors, community organizations and volunteers together to change that.</p><div className="actions"><a className="btn primary" href="#how-it-works">Discover how Bakhsh works ↗</a><a className="btn outline" href="#mission">Our mission</a></div><div className="hero-foot">♥ Less waste. More nourishment. Stronger communities.</div></div><div className="art" aria-hidden="true"><div className="sun"/><div className="plate"><div className="leaf a"/><div className="leaf b"/><div className="leaf c"/><div className="fruit one"/><div className="fruit two"/><div className="fruit three"/></div><div className="art-sticker first">GIVE<br/>GOOD</div><div className="art-sticker second">FOOD IS<br/>CARE.</div><div className="art-caption">GOOD FOOD. SHARED FOR GOOD.</div></div></section>
    <section className="mission" id="mission"><div className="eyebrow">THE IDEA IS SIMPLE</div><h2>What is surplus for one<br/>can be sustenance for another<span>.</span></h2><p>We believe the best way to fight food waste is together. Bakhsh is being built to make giving straightforward, receiving dignified, and every rescue meaningful.</p></section>
    <section className="how" id="how-it-works"><div className="section-head"><div><div className="eyebrow">THE POWER OF TOGETHER</div><h2>One simple act.<br/>A ripple of impact.</h2></div><p>A thoughtful connection between people who have food to share and the communities who need it.</p></div><div className="cards">{steps.map(step => <article className="step" key={step.number}><span className="number">{step.number}</span><div className="step-icon">{step.icon}</div><h3>{step.title}</h3><p>{step.description}</p></article>)}</div></section>
    <section className="banner"><div><div className="eyebrow">MADE FOR REAL COMMUNITIES</div><h2>Better together.<br/><em>Always.</em></h2><p>Built for food donors, NGOs, volunteers and the people who bring positive change to life.</p></div><div className="graphic">GOOD<br/>GROWS<br/>HERE ↗</div></section>
    <div className="dev-status">Development API: <strong>{health?.status === 'ok' ? 'Connected' : 'Not connected yet'}</strong></div>
  </>;
}