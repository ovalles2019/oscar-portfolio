import { ArrowDown, Download, Mail } from 'lucide-react';
import Skyline from './skyline';
import Orbit from './orbit';

export default function Hero() {
  return (
    <section id="hero">
      <div className="frame intro">
        <div className="bio">
          <div className="location"><i/> Dallas, TX <span>/</span> 2× AWS Certified</div>
          <h1>Oscar Valles<span>.</span></h1>
          <h2>AI Engineer</h2>
          <p>At Kyndryl, I work with teams to turn customer workflows into AI tools they can test and deploy. I’m working toward a Forward Deployment Engineer (FDE) role.</p>
          <div className="actions">
            <a className="action primary" href="#projects">Explore projects <ArrowDown size={17}/></a>
            <a className="action" href="/resume.pdf" download="Oscar-Valles-Resume.pdf">Résumé <Download size={17}/></a>
          </div>
          <div className="social">
            <a href="https://github.com/ovalles2019" aria-label="GitHub">
              <svg viewBox="0 0 24 24" fill="currentColor" width="22" aria-hidden>
                <path d="M12 1a11 11 0 0 0-3.48 21.44c.55.1.75-.24.75-.53v-2.06c-3.06.66-3.71-1.3-3.71-1.3-.5-1.28-1.22-1.61-1.22-1.61-1-.68.08-.67.08-.67 1.1.08 1.69 1.14 1.69 1.14.98 1.68 2.58 1.2 3.21.92.1-.71.38-1.2.7-1.47-2.44-.28-5-1.22-5-5.44 0-1.2.42-2.18 1.13-2.95-.11-.28-.49-1.4.11-2.91 0 0 .93-.3 3.03 1.13a10.5 10.5 0 0 1 5.5 0c2.1-1.43 3.02-1.13 3.02-1.13.61 1.51.23 2.63.12 2.91a4.25 4.25 0 0 1 1.13 2.95c0 4.23-2.57 5.16-5.02 5.43.4.34.75 1.01.75 2.04v3.02c0 .3.2.64.76.53A11 11 0 0 0 12 1Z"/>
              </svg>
            </a>
            <a href="https://www.linkedin.com/in/oscarvalles87/" aria-label="LinkedIn">
              <svg viewBox="0 0 24 24" width="21" fill="currentColor" aria-hidden>
                <path fillRule="evenodd" d="M4 2h16q2 0 2 2v16q0 2-2 2H4q-2 0-2-2V4q0-2 2-2ZM5 9h3v10H5ZM6.5 4.5a1.75 1.75 0 1 0 0 3.5 1.75 1.75 0 0 0 0-3.5ZM10 9v10h3v-5.4c0-2.9 3.3-3.1 3.3 0V19h3v-6.2c0-4.8-4.6-4.8-6.3-2.6V9Z"/>
              </svg>
            </a>
            <a href="mailto:ovalles6845@gmail.com" aria-label="Email Oscar"><Mail size={22}/></a>
          </div>
        </div>
        <Orbit/>
        <Skyline/>
      </div>
    </section>
  );
}
