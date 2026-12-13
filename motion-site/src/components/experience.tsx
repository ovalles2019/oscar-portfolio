import { useState } from 'react';
import { Pause, Play } from 'lucide-react';
import Image from 'next/image';
import { motion } from 'framer-motion';

const approach = [
  ['Understand the workflow', 'I ask the people doing the work to walk me through a recent example. Where did they get stuck, and how did they resolve it?'],
  ['Build a working prototype', 'I pick one task, connect the systems it needs, and test the result with the people who will use it.'],
  ['Prepare for deployment', 'I define what counts as a failure, how the team will spot it, and when a person should take over.'],
];

function ExperienceLights() {
  const [paused, setPaused] = useState(false);
  return (
    <>
      <div className="experience-lights" aria-hidden="true" data-paused={paused}>
        <svg viewBox="0 0 1600 110" preserveAspectRatio="none" fill="none">
          <defs>
            <linearGradient id="wave-light">
              <stop stopColor="#106aff" />
              <stop offset=".26" stopColor="#5be5ff" />
              <stop offset=".5" stopColor="#147aff" />
              <stop offset=".78" stopColor="#5be5ff" />
              <stop offset="1" stopColor="#106aff" />
            </linearGradient>
          </defs>
          {Array.from({ length: 18 }, (_, i) => (
            <path key={i} stroke="url(#wave-light)" strokeWidth={i === 0 ? 1.6 : .8}
              opacity={i === 0 ? .9 : .42 - i * .018}
              d={`M0 ${72+i} Q200 ${-35+7*i} 400 ${57+i}
                 T800 ${57+i} T1200 ${57+i} T1600 ${57+i}`} />
          ))}
        </svg>
      </div>
      <button className="control wave-control" aria-label={paused ? 'Play background motion' : 'Pause background motion'}
        onClick={() => setPaused(!paused)}>
        {paused ? <Play size={14}/> : <Pause size={14}/>}
      </button>
    </>
  );
}

export default function Experience() {
  return (
    <section id="experience" aria-labelledby="experience-title">
      <ExperienceLights />
      <div className="frame field">
        <div>
          <span className="eyeline">Experience</span>
          <h2 id="experience-title">AI Engineer at <strong className="font-semibold text-[#c21e28] dark:text-[#ff5252]">Kyndryl</strong><span>.</span></h2>
          <div className="role">
            <Image src="/oscar-kyndryl.webp" alt="Oscar Valles" width={128} height={128} className="size-32 shrink-0 rounded-full object-cover"/>
            <div>Forward deployment focus<small>Dallas, Texas</small></div>
          </div>
          <p>I work with account teams to identify where AI could help customers. At Kyndryl’s kickoff, I introduced my role and explained how teams can bring me into customer conversations.</p>
          <p>I completed Kyndryl’s Forward Deployment Engineer (FDE) bootcamp. My earlier experience running a café shapes the questions I ask. Would this tool still help during the lunch rush?</p>
        </div>
        <div>
          <h3>My approach to forward deployment</h3>
          <ol>
            {approach.map(([title, detail], index) => (
              <motion.li key={title} initial={{ y: 22, opacity: 0 }}
                whileInView={{ y: 0, opacity: 1 }} viewport={{ once: true, amount: .2 }}
                transition={{ duration: .45 }}>
                <span className="eyeline">0{index + 1}</span>
                <div><h4>{title}</h4><p>{detail}</p></div>
              </motion.li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}
