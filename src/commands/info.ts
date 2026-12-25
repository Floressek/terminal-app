import profile from '../data/profile';
import projects from '../data/projects';
import skills from '../data/skills';
import thesis from '../data/thesis';
import type { CommandGroup, Switches } from '../shell/command';
import { cmd, html, link, rows, title } from '../utils/markup';

const list = (items: string[]) => html`<ul>${items.map((item) => html`<li>${item}</li>\n`)}</ul>`;
const paragraphs = (items: string[]) => items.map((text) => html`<p>${text}</p>\n`);

const page = true;

export default {
  about: {
    page,
    description: 'Who I am',
    run: () =>
      html`${title(profile.name)}${paragraphs(profile.about)}<p>${cmd('work')} ${cmd('projects')} ${cmd('certs')} ${cmd('contact')}</p>`,
  },

  work: {
    page,
    description: 'Where I work and what I do there',
    run: () =>
      html`${title('Work')}${profile.experience.map(
        ({ title: role, org, url, period, points }) =>
          html`<p><b>${role}</b>, ${link(url, org)}  <i>${period}</i></p>\n${list(points)}`,
      )}`,
  },

  projects: {
    page,
    description: 'Things I have built',
    usage: 'projects [--all]',
    run({ flags }) {
      const shown = flags.all ? projects : projects.filter(({ featured }) => featured);
      return html`${title('Projects')}${shown.map(
        ({ name, tag, description, tech, link: url }) =>
          html`<p><b>${name}</b>${tag && html`  <i>${tag}</i>`}\n${description}\n<i>${tech.join(', ')}</i>\n${link(`https://${url}`, url)}</p>\n`,
      )}${!flags.all && html`<p>${cmd('projects --all', 'show the rest')}</p>`}`;
    },
  },

  skills: {
    page,
    description: 'What I work with',
    run: () =>
      html`${title('Skills')}${rows(
        skills.map(({ group: name, items }) => [html`<b>${name}</b>`, items.join(', ')]),
        { stack: true },
      )}`,
  },

  certs: {
    page,
    description: 'Certifications',
    run: () =>
      html`${title('Certifications')}${rows(
        profile.certifications.map(({ name, issuer, date }) => [
          html`<b>${name}</b>`,
          html`<i>${[issuer, date].filter(Boolean).join(', ')}</i>`,
        ]),
        { stack: true },
      )}`,
  },

  education: {
    page,
    description: 'Where I studied',
    run: () =>
      html`${title('Education')}${profile.education.map(
        ({ degree, school, period, notes }) =>
          html`<p><b>${degree}</b>  <i>${period}</i>\n${school}</p>\n${list(notes)}`,
      )}<p>${cmd('thesis', 'more about the thesis')}</p>`,
  },

  thesis: {
    page,
    description: 'RAGx, my B.Sc. thesis',
    run: () => html`${title(`${thesis.system}: ${thesis.title}`)}${rows(thesis.facts.map(([key, value]) => [html`<b>${key}</b>`, value]))}
<p>${thesis.pipeline.join(' > ')}</p>
<div class="wide"><table><thead><tr>${thesis.results.head.map((cell) => html`<th>${cell}  </th>`)}</tr></thead>
<tbody>${thesis.results.rows.map((row) => html`<tr>${row.map((cell) => html`<td>${cell}  </td>`)}</tr>\n`)}</tbody></table></div>
<p>${thesis.takeaway}</p>`,
  },

  papers: {
    page,
    description: 'Publications',
    run: () =>
      html`${title('Publications')}${profile.papers.map(
        ({ title: name, authors, venue, doi }) =>
          html`<p><b>${name}</b>\n${authors}\n<i>${venue}</i>\n${link(`https://doi.org/${doi}`, `doi.org/${doi}`)}</p>\n`,
      )}`,
  },

  interests: {
    page,
    description: 'Away from the keyboard',
    run: () =>
      html`${title('Interests')}${list(profile.interests)}<p>Look around the room, some of them are in it.</p>`,
  },

  contact: {
    page,
    description: 'How to reach me',
    run: () =>
      html`${title('Contact')}${rows(profile.contact.map(({ label, text, url }) => [html`<b>${label}</b>`, link(url, text)]))}`,
  },

  portfolio: {
    page,
    description: 'The same, as one page to read',
    run: (_, ctx) => ctx.show('portfolio'),
  },
} satisfies CommandGroup;

const waysOut = ({ horror, sound }: Switches) =>
  html`<i>${horror && html`The hands are not mine, ${cmd('horror off')} makes them let go. `}${sound && html`${cmd('sound off')} makes it quiet.`}</i>`;

export const banner = (switches: Switches) => [
  html`${title(profile.name)}<p>${profile.role} at ${profile.company}, ${profile.city}. ${profile.pitch}</p>`,
  rows(profile.highlights.map(([key, value]) => [html`<b>${key}</b>`, value])),
  html`Type ${cmd('help')} or pick something from the bar below.`,
  ...(switches.horror || switches.sound ? [waysOut(switches)] : []),
];
