'use client';

import { useRef, useState } from 'react';
import { ArrowRight, ArrowUpRight, X, Workflow, Database, Cpu, Monitor } from 'lucide-react';

type Study = {
  name: string;
  brief: string;
  question: string;
  decision: string;
  result: string;
  stages: [string, string][];
};

export const studies: Record<string, Study> = {
  sentinelcv: {
    name: 'SentinelCV',
    brief: 'A traffic console that tells operators when a camera has stopped updating, even while other feeds stay live.',
    question: 'Can operators trust the frame on screen?',
    decision: 'A frozen camera can look like a quiet road. I gave each feed its own polling loop and tracked the last successful update so an operator can tell the difference.',
    result: 'A failing feed moves from Up to Stale to Down independently. Other cameras keep updating. The console shows when each feed last succeeded.',
    stages: [
      ['Cameras', 'The poller staggers requests for public camera images. A timeout affects only the camera that missed its update.'],
      ['Vision', 'Detection runs on the original frame. I cap the dashboard copy at 960 pixels wide to reduce transfer size. Without cloud credentials, the demo uses simulated detections.'],
      ['Console', 'FastAPI sends updates over WebSockets. Operators can check the age and status of each feed alongside its latest image.'],
    ],
  },
  'n8n-competitor-news-digest': {
    name: 'AI news digest',
    brief: 'A weekly briefing that brings AI headlines into Slack and Gmail with links back to the original reporting.',
    question: 'How can readers verify an AI briefing?',
    decision: 'A model can invent a plausible URL. I separated writing from sourcing. The model summarizes the reporting, while workflow code assembles the reading list from the original feeds.',
    result: 'Every Monday at 9 a.m. Central, the workflow requests four takeaways and a topic to watch. It formats up to ten source links for delivery in Slack and Gmail.',
    stages: [
      ['RSS feeds', 'n8n fetches AI coverage from The Verge and TechCrunch, extracts article titles and links, and limits each summary to 220 characters.'],
      ['Summary', 'GPT-4o-mini receives the cleaned headlines and summaries. The prompt asks for takeaways grounded in that input and excludes URLs.'],
      ['Delivery', 'The formatter builds source links from the stored articles. Separate branches send the formatted briefing to Slack and Gmail.'],
    ],
  },
  evalforge: {
    name: 'EvalForge',
    brief: 'A release check that catches regressions in AI answers, tool calls, and guardrails before a change ships.',
    question: 'When should a model change block a release?',
    decision: 'A model can pass a minimum score and still perform worse than the previous version. I check each metric against both a fixed limit and a previous run.',
    result: 'For example, a drop in tool accuracy from 90% to 83% clears the 80% minimum but exceeds the five-point regression limit. EvalForge flags the build. These scores illustrate the rule.',
    stages: [
      ['Test suites', 'Versioned YAML cases cover retrieved evidence, tool selection and arguments, and appropriate refusals. The same cases can run against a mock or a live endpoint.'],
      ['Scoring', 'Six metrics cover three dimensions. Measuring false refusals separately helps expose a model that rejects legitimate requests.'],
      ['CI gate', 'The gate checks thresholds and regressions against a baseline. JUnit output and individual case results help engineers investigate a failure.'],
    ],
  },
};

const icons = [Database, Cpu, Monitor];

export default function CaseStudy({ study, repo }: { study: Study; repo: string }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [step, setStep] = useState(0);
  const id = repo.split('/').pop() + '-study';
  return (
    <>
      <button className="study-link" aria-haspopup="dialog" aria-label={'Read case study for ' + study.name}
        onClick={() => { setStep(0); dialog.current?.showModal(); }}>
        Read case study <ArrowRight size={17}/>
      </button>
      <dialog ref={dialog} className="study" aria-labelledby={id}>
        <div className="study-top">
          <span className="eyeline">{study.name} / Case study</span>
          <button aria-label="Close case study" onClick={() => dialog.current?.close()}><X size={20}/></button>
        </div>
        <h2 id={id}>{study.question}</h2>
        <p>{study.decision}</p>
        <div className="system">
          <h3><Workflow size={17}/> Explore the architecture</h3>
          <div className="stages" role="group" aria-label="Architecture stages">
            {study.stages.map(([label], index) => {
              const Icon = icons[index];
              return (
                <button key={label} aria-pressed={step === index} onClick={() => setStep(index)}>
                  <Icon size={20}/>{label}
                  {index < study.stages.length - 1 && <ArrowRight className="connector" size={16}/>}
                </button>
              );
            })}
          </div>
          <p aria-live="polite"><strong>{study.stages[step][0]}.</strong> {study.stages[step][1]}</p>
        </div>
        <h3>What happens in practice</h3>
        <p>{study.result}</p>
        <a className="study-link" href={repo} target="_blank" rel="noopener noreferrer">Inspect the code <ArrowUpRight size={16}/></a>
      </dialog>
    </>
  );
}
