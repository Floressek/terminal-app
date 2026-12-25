import type { ReactNode } from 'react';
import profile from '../../data/profile';
import projects from '../../data/projects';
import skills from '../../data/skills';
import './Portfolio.css';

const External = ({ href, children }: { href: string; children: ReactNode }) => (
  <a href={href} target="_blank" rel="noopener noreferrer">
    {children}
  </a>
);

interface EntryProps {
  title: string;
  aside?: string;
  children?: ReactNode;
}

const Entry = ({ title, aside, children }: EntryProps) => (
  <li>
    <p>
      <b>{title}</b> <i>{aside}</i>
    </p>
    {children}
  </li>
);

interface SectionProps {
  title: string;
  wide?: boolean;
  children: ReactNode;
}

const Section = ({ title, wide, children }: SectionProps) => (
  <section className={wide ? 'folio-wide' : undefined}>
    <h2>{title}</h2>
    {children}
  </section>
);

const Terms = ({ items }: { items: [term: string, definition: ReactNode][] }) => (
  <dl>
    {items.map(([term, definition]) => (
      <div key={term}>
        <dt>{term}</dt>
        <dd>{definition}</dd>
      </div>
    ))}
  </dl>
);

export default function Portfolio({ onBack }: { onBack: () => void }) {
  return (
    <article className="folio">
      <button type="button" className="stop" onClick={onBack}>
        Back to the prompt
      </button>
      <header>
        <h1>{profile.name}</h1>
        <p>
          <b>
            {profile.role} at {profile.company}, {profile.city}
          </b>
        </p>
        {profile.about.map((text) => (
          <p key={text}>{text}</p>
        ))}
      </header>

      <Section title="Work">
        <ul>
          {profile.experience.map(({ title, org, url, period, points }) => (
            <Entry key={title} title={title} aside={period}>
              <p>
                <External href={url}>{org}</External>
              </p>
              <p>{points.join('. ')}.</p>
            </Entry>
          ))}
        </ul>
      </Section>

      <Section title="Education">
        <ul>
          {profile.education.map(({ degree, school, period, notes }) => (
            <Entry key={degree} title={degree} aside={period}>
              <p>{school}</p>
              <p>{notes.join('. ')}.</p>
            </Entry>
          ))}
        </ul>
      </Section>

      <Section title="Projects" wide>
        <ul className="folio-grid">
          {projects.map(({ dir, name, tag, description, tech, link }) => (
            <Entry key={dir} title={name} aside={tag}>
              <p>{description}</p>
              <p>
                <i>{tech.join(', ')}</i>
              </p>
              <p>
                <External href={`https://${link}`}>{link}</External>
              </p>
            </Entry>
          ))}
        </ul>
      </Section>

      <Section title="Certifications">
        <ul>
          {profile.certifications.map(({ name, issuer, date }) => (
            <Entry key={name} title={name} aside={[issuer, date].filter(Boolean).join(', ')} />
          ))}
        </ul>
      </Section>

      <Section title="Skills">
        <Terms items={skills.map(({ group, items }) => [group, items.join(', ')])} />
      </Section>

      <Section title="Publications">
        <ul>
          {profile.papers.map(({ title, authors, venue, doi }) => (
            <Entry key={doi} title={title}>
              <p>{authors}</p>
              <p>
                <i>{venue}</i>
              </p>
              <p>
                <External href={`https://doi.org/${doi}`}>doi.org/{doi}</External>
              </p>
            </Entry>
          ))}
        </ul>
      </Section>

      <Section title="Contact">
        <Terms
          items={profile.contact.map(({ label, text, url }) => [
            label,
            <External href={url}>{text}</External>,
          ])}
        />
      </Section>
    </article>
  );
}
