'use client';

import { useState } from 'react';
import Image from 'next/image';
import { motion, MotionConfig } from 'framer-motion';
import { ArrowUpRight, Mail, Plus, Minus, ScanLine, Workflow, ChartNoAxesCombined } from 'lucide-react';
import projectData from '@/data/projects.json';
import digestLatest from '@/data/digest-latest.json';
import WeeklyDigest from '@/components/weekly-digest';
import Experience from '@/components/experience';
import CaseStudy, { studies } from '@/components/case-study';
import Hero from '@/components/hero';
import Skills from '@/components/skills';
import type { DigestLatest } from '@/lib/digest';

const fadeUp = {
  hidden: { opacity: 0, y: 24 },
  visible: (i: number) => ({
    opacity: 1,
    y: 0,
    transition: { delay: i * 0.08, duration: 0.5, ease: 'easeOut' as const },
  }),
};

export default function Home() {
  const [expanded, setExpanded] = useState(false);
  return (
    <MotionConfig reducedMotion="user">
    <main>
      <Hero />
      <section id="projects" className="frame">
        <div className="project-heading">
          <h2>{expanded ? 'All' : 'Selected'} projects<span>.</span></h2>
          <button aria-expanded={expanded} aria-controls="work" onClick={() => setExpanded(!expanded)}>
            {expanded ? <>Show less <Minus size={16}/></> : <>View all {projects.length} <Plus size={16}/></>}
          </button>
        </div>
        <div id="work">
          {!expanded ? <ProjectShowcase /> : (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {projects.map((p, i) => (
                <motion.article
                  key={p.study?.name ?? p.title}
                  className="group flex flex-col overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] transition-colors hover:border-[var(--border-hover)]"
                  variants={fadeUp}
                  initial="hidden"
                  whileInView="visible"
                  viewport={{ once: true }}
                  custom={i % 3}
                >
                  <div className="relative aspect-video overflow-hidden">
                    <Image fill unoptimized
                      src={p.image}
                      alt=""
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                    <span className="absolute top-3 left-3 rounded-md border border-[var(--border-subtle)] bg-black/60 px-3 py-1 text-[10px] font-bold tracking-wider text-white">
                      {p.category}
                    </span>
                  </div>
                  <div className="flex flex-1 flex-col p-5">
                    <h3 className="mb-2 text-lg font-bold text-[var(--text-primary)]">
                      {p.study?.name ?? p.title}
                    </h3>
                    <p className="mb-4 leading-relaxed text-sm text-[var(--text-muted)]">
                      {p.study?.brief ?? p.desc}
                    </p>
                    <div className="mb-4 flex flex-wrap gap-1.5">
                      {p.tech.map((t) => (
                        <span
                          key={t}
                          className="rounded-full border border-[var(--border-subtle)] bg-[var(--bg)] px-2.5 py-1 text-[11px] font-semibold text-[var(--text-primary)]"
                        >
                          {t}
                        </span>
                      ))}
                    </div>
                    <div className="mt-auto">
                      {p.study && <CaseStudy study={p.study} repo={p.github}/>}
                    </div>
                    <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
                      {p.demo ? (
                        <a
                          href={p.demo}
                          target={p.demo.startsWith('/') ? undefined : '_blank'}
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 text-sm font-semibold text-accent-green hover:opacity-80"
                        >
                          Live Demo <ArrowUpRight size={14} />
                        </a>
                      ) : null}
                      <a
                        href={p.github}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--text-primary)] hover:opacity-80"
                      >
                        Source Code <ArrowUpRight size={14} />
                      </a>
                    </div>
                  </div>
                </motion.article>
              ))}
            </div>
          )}
        </div>
      </section>

      <Experience />
      <Skills />
      <WeeklyDigest digest={digestLatest as DigestLatest} />

      <section
        id="contact"
        className="mx-auto max-w-[1400px] px-5 pb-20 md:px-10 lg:px-[80px] xl:px-[150px]"
      >
        <motion.div
          className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-10 md:p-16"
          variants={fadeUp}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true }}
          custom={0}
        >
          <span className="mb-4 inline-block rounded-full border border-[var(--border-subtle)] bg-[var(--bg)] px-3.5 py-1.5 text-[11px] font-bold tracking-[0.1em] uppercase text-[var(--text-primary)]">
            Get In Touch
          </span>
          <h2 className="mb-4 text-3xl font-extrabold text-[var(--text-primary)] md:text-4xl">
            Let&apos;s Work Together
          </h2>
          <p className="mb-8 max-w-xl text-[15px] leading-relaxed text-[var(--text-muted)]">
            Have a project in mind or a question about my work? Get in touch.
          </p>
          <div className="flex flex-wrap gap-3.5">
            <a
              href="mailto:ovalles6845@gmail.com"
              className="inline-flex items-center gap-2 rounded-full bg-[var(--pill-white)] px-[22px] py-3 text-sm font-semibold text-[var(--pill-text)] transition-transform hover:-translate-y-px"
            >
              <Mail size={16} /> Contact Me
            </a>
            <a
              href="https://github.com/ovalles2019"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-full border border-[var(--border-subtle)] px-[22px] py-3 text-sm font-semibold text-[var(--text-primary)] transition-transform hover:-translate-y-px"
            >
              GitHub
            </a>
            <a
              href="https://www.linkedin.com/in/oscarvalles87/"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-full border border-[var(--border-subtle)] px-[22px] py-3 text-sm font-semibold text-[var(--text-primary)] transition-transform hover:-translate-y-px"
            >
              LinkedIn
            </a>
          </div>
        </motion.div>

        <p className="mt-16 text-center text-sm text-[var(--text-muted)]">
          © {new Date().getFullYear()} Oscar Valles
        </p>
      </section>
    </main>
    </MotionConfig>
  );
}

const projects = projectData.map((p) => ({
  study: studies[p.githubUrl.split('/').pop() ?? ''],
  title: p.title,
  desc: p.description,
  tech: p.technologies,
  category: p.category.toUpperCase(),
  image: p.imageUrl,
  github: p.githubUrl,
  demo: p.demoUrl,
}));

const featured = [ScanLine, Workflow, ChartNoAxesCombined].map((Icon, i) => ({
  ...projects[i], Icon,
}));

function ProjectShowcase() {
  const [active, setActive] = useState(0);

  return (
    <div className="project-showcase">
      {featured.map(({ Icon, study, image, github, demo, category, tech }, i) => {
        const open = i === active;
        return (
          <article key={github} data-open={open}
            onPointerEnter={event => {
              // Don't hide a focused link while someone navigates with the keyboard.
              if (event.pointerType === 'mouse' && !event.currentTarget.parentElement?.querySelector(':focus-visible')) {
                setActive(i);
              }
            }}>
            <Image fill unoptimized src={image} alt="" className="project-cover" />
            <h3>
              <button className="project-tab" aria-expanded={open} aria-controls={'feature-' + i}
                onClick={() => setActive(i)}>
                <Icon size={24} aria-hidden />
                <span>{study.name}</span>
              </button>
            </h3>
            <div id={'feature-' + i} className="project-detail" inert={!open}>
              <span className="project-category">{category}</span>
              <CaseStudy study={study} repo={github} />
              <div className="project-caption">
                <p>{study.brief}</p>
                <small>{tech.join('  ·  ')}</small>
                <div className="flex gap-6">
                  {demo && <a href={demo} target={demo.startsWith('/') ? undefined : '_blank'} rel="noopener noreferrer">
                    Live Demo <ArrowUpRight size={16} />
                  </a>}
                  <a href={github} target="_blank" rel="noopener noreferrer">Source Code <ArrowUpRight size={16} /></a>
                </div>
              </div>
            </div>
          </article>
        );
      })}
    </div>
  );
}
