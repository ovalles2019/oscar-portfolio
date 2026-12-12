'use client';

import { useState } from 'react';
import { ArrowUpRight, Menu, Moon, Sun, X } from 'lucide-react';
import { useTheme } from './theme-provider';

const links = [['hero','Home'], ['projects','Projects'], ['experience','Experience'], ['skills','Skills'], ['weekly-digest','Digest']];

export default function Navbar() {
  const { theme, toggle } = useTheme();
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);
  return (
    <header className="mast" onKeyDown={e => { if (e.key === 'Escape') close(); }}>
      <div className="frame bar">
        <a href="#hero" aria-label="Oscar Valles home" onClick={close}>
          <svg viewBox="0 0 62 34" width="58" fill="none" strokeWidth="6" aria-hidden>
            <circle cx="17" cy="17" r="13" stroke="currentColor" />
            <path d="M29 3L43 29H45L59 3" stroke="var(--ink)" />
          </svg>
        </a>
        <nav id="navigation" data-open={open}>
          {links.map(([id, label]) => <a key={id} href={'#'+id} onClick={close}>{label}</a>)}
        </nav>
        <div className="tools">
          <button onClick={toggle} aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}>
            {theme === 'dark' ? <Sun size={19}/> : <Moon size={19}/>}
          </button>
          <a href="#contact" className="action" onClick={close}>Let’s talk <ArrowUpRight size={17}/></a>
          <button className="menu" aria-expanded={open} aria-controls="navigation" aria-label={open?'Close menu':'Open menu'} onClick={()=>setOpen(!open)}>
            {open ? <X/> : <Menu/>}
          </button>
        </div>
      </div>
    </header>
  );
}
