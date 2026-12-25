import profile from '../data/profile';
import projects from '../data/projects';
import skills from '../data/skills';
import thesis from '../data/thesis';
import VirtualFS, { dir, file } from './VirtualFS';

const HOME = `/home/${profile.user}`;
const bullets = (items: string[]) => items.map((item) => `- ${item}`).join('\n');
const paragraphs = (...blocks: string[]) => blocks.join('\n\n');

const readme = paragraphs(
  `# ${profile.name}`,
  `${profile.role} at ${profile.company}, ${profile.city}.\n${profile.pitch}`,
  "Type 'help' for commands or 'portfolio' for the visual version.",
);

const thesisFile = () => {
  const { head, rows } = thesis.results;
  const table = [head, ...rows].map(
    ([name = '', ...cells]) => name.padEnd(16) + cells.map((cell) => cell.padStart(10)).join(''),
  );
  return paragraphs(
    `# ${thesis.system}: ${thesis.title}`,
    thesis.facts.map(([key, value]) => `${key.padEnd(10)}${value}`).join('\n'),
    `## Pipeline\n${thesis.pipeline.map((step, i) => `${i + 1}. ${step}`).join('\n')}`,
    `## Results (1000 questions, 12 configurations)\n${table.join('\n')}`,
    thesis.takeaway,
  );
};

export default function createHome() {
  const projectDirs = Object.fromEntries(
    projects.map((project) => [
      project.dir,
      dir({
        'README.md': file(
          paragraphs(
            `# ${project.name}`,
            project.description,
            `Tech: ${project.tech.join(', ')}\nCode: https://${project.link}`,
          ),
        ),
      }),
    ]),
  );

  const home = dir({
    '.bashrc': file("alias ll='ls -la'\nalias la='ls -a'\nalias ..='cd ..'"),
    '.vimrc': file(
      '" set nocompatible\n" To leave: :q! and Enter\n" Or, politely: please-let-me-out',
    ),
    'README.md': file(readme),
    'about.md': file(paragraphs('# About', ...profile.about)),
    'contact.txt': file(
      profile.contact.map(({ label, text }) => `${label.padEnd(14)}${text}`).join('\n'),
    ),
    'education.md': file(
      paragraphs(
        '# Education',
        ...profile.education.map(
          ({ degree, school, period, notes }) =>
            `${degree}\n${school}, ${period}\n${bullets(notes)}`,
        ),
      ),
    ),
    'interests.txt': file(bullets(profile.interests)),
    'skills.md': file(
      paragraphs('# Skills', ...skills.map(({ group, items }) => `${group}\n${bullets(items)}`)),
    ),
    'thesis.md': file(thesisFile()),
    projects: dir(projectDirs),
  });

  const root = dir({
    home: dir({ [profile.user]: home }),
    etc: dir({
      hostname: file(profile.host),
      'os-release': file('NAME="Portfolio OS"\nVERSION="2.0"'),
      passwd: file(
        `root:x:0:0:root:/root:/bin/sh\n${profile.user}:x:1000:1000:${profile.name}:${HOME}:/bin/sh`,
      ),
    }),
    tmp: dir(),
    var: dir({
      log: dir({
        syslog: file('[info] tube warm\n[info] filesystem mounted\n[info] visitor detected'),
      }),
    }),
  });

  return new VirtualFS(root, HOME);
}
