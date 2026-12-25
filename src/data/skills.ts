interface SkillGroup {
  group: string;
  items: string[];
}

const skills: SkillGroup[] = [
  {
    group: 'AI and ML',
    items: [
      'LLMs',
      'AI agents',
      'RAG',
      'Agentic RAG',
      'Embeddings',
      'Reranking',
      'OCR',
      'Evaluation',
    ],
  },
  { group: 'Data platforms', items: ['Databricks', 'MLflow', 'Qdrant'] },
  { group: 'Languages', items: ['Python', 'SQL', 'TypeScript', 'JavaScript', 'Java', 'C#'] },
  {
    group: 'Backend',
    items: ['NestJS', 'REST APIs', 'Async processing', 'Database-driven architectures'],
  },
  { group: 'Cloud', items: ['Azure', 'AWS', 'GCP'] },
  {
    group: 'Databases',
    items: ['PostgreSQL', 'MySQL', 'MongoDB', 'Oracle', 'Azure MongoDB vCore'],
  },
  { group: 'Tools', items: ['Docker', 'Git', 'Terraform', 'Jupyter', 'Linux', 'JetBrains IDEs'] },
];

export default skills;
