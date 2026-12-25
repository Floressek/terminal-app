interface Job {
  title: string;
  org: string;
  url: string;
  period: string;
  points: string[];
}

interface Degree {
  degree: string;
  school: string;
  period: string;
  notes: string[];
}

interface Paper {
  title: string;
  authors: string;
  venue: string;
  doi: string;
}

interface Certificate {
  name: string;
  issuer: string;
  date?: string;
}

interface Contact {
  label: string;
  text: string;
  url: string;
}

interface Profile {
  name: string;
  user: string;
  host: string;
  role: string;
  company: string;
  city: string;
  pitch: string;
  about: string[];
  highlights: [label: string, text: string][];
  experience: Job[];
  education: Degree[];
  papers: Paper[];
  certifications: Certificate[];
  interests: string[];
  contact: Contact[];
}

/** The one place for personal facts: commands, files, the portfolio view and index.html read it. */
const profile: Profile = {
  name: 'Szymon Florek',
  user: 'szymon',
  host: 'portfolio',
  role: 'ML/AI Engineer',
  company: 'Lingaro',
  city: 'Warsaw, Poland',
  pitch: 'AI agents on Databricks, RAG systems, LLM observability.',

  about: [
    'I build applied AI systems at Lingaro. Right now that means AI agent workflows on Databricks, and making LLM applications observable, reliable and ready for production.',
    'I came to it from backend work: document ingestion, vector search, reranking, response verification, OCR automation and the APIs around them.',
    'I am also doing an M.Sc. in Computer Science at the Military University of Technology in Warsaw, where I work on agentic RAG.',
  ],

  highlights: [
    ['Now', 'AI agent workflows on Databricks, for production'],
    ['Paper', 'Ablation study of RAG correction methods in Polish, Nov 2026'],
    ['Thesis', 'RAGx, distinction in the Młodzi Mistrzowie competition'],
    ['Certs', 'Databricks GenAI Engineer, Azure AI Apps and Agents, AZ-104, NVIDIA GenAI LLMs'],
  ],

  experience: [
    {
      title: 'ML/AI Engineer',
      org: 'Lingaro',
      url: 'https://lingarogroup.com',
      period: 'Apr 2026 to now',
      points: [
        'AI agent workflows on Databricks',
        'Observability, tracing and reliability of LLM applications',
        'Taking LLM-powered systems to production',
      ],
    },
    {
      title: 'R&D Software Engineer, Backend and AI',
      org: 'Ardium',
      url: 'https://github.com/ardium-pl',
      period: 'Feb 2025 to Apr 2026',
      points: [
        'Backend architecture and database design for LLM-based systems',
        'Proofs of concept with LLMs, NLP, OCR and image classification',
        'Cloud infrastructure on GCP and Azure with Terraform, plus on-premises deployments',
      ],
    },
    {
      title: 'Junior Backend Developer',
      org: 'Ardium',
      url: 'https://github.com/ardium-pl',
      period: 'Jul 2024 to Feb 2025',
      points: [
        'Backend services in NestJS and Express, shipped in Docker',
        'MySQL, MongoDB, SQL Server, Redis and Cosmos DB',
        'OCR, semantic search and document comparison systems',
      ],
    },
  ],

  education: [
    {
      degree: 'M.Sc. Computer Science, Quantum Informatics',
      school: 'Military University of Technology (WAT), Warsaw',
      period: '2025 to now',
      notes: ['Working on agentic RAG: answer correction, retrieval quality, evaluation'],
    },
    {
      degree: 'B.Sc. Computer Science',
      school: 'Military University of Technology (WAT), Warsaw',
      period: '2022 to 2025',
      notes: [
        'Graduated with honors (5.0)',
        'Thesis: RAGx, distinction in the Młodzi Mistrzowie competition',
      ],
    },
  ],

  papers: [
    {
      title:
        'Ablation study of correction methods in Polish language Retrieval-Augmented Generation chatbots',
      authors: 'Szymon Florek, Piotr Górny',
      venue: 'Computer Science and Mathematical Modelling, No. 23/2026, pp. 5-18',
      doi: '10.5604/01.3001.0055.9903',
    },
  ],

  certifications: [
    {
      name: 'Databricks Certified Generative AI Engineer Associate',
      issuer: 'Databricks',
      date: 'Aug 2026',
    },
    { name: 'Azure AI Apps and Agents Developer Associate', issuer: 'Microsoft', date: 'Aug 2026' },
    { name: 'Azure Administrator Associate (AZ-104)', issuer: 'Microsoft', date: 'Aug 2026' },
    { name: 'NVIDIA-Certified Associate: Generative AI LLMs', issuer: 'NVIDIA', date: 'Jan 2026' },
    { name: 'Google Cloud Computing Foundations', issuer: 'Google' },
    { name: 'Introduction to Model Context Protocol', issuer: 'Anthropic' },
  ],

  interests: ['Bouldering', 'Mountaineering', 'Chess', 'Woodworking'],

  contact: [
    {
      label: 'Email',
      text: 'szymon.florek@student.wat.edu.pl',
      url: 'mailto:szymon.florek@student.wat.edu.pl',
    },
    {
      label: 'LinkedIn',
      text: 'linkedin.com/in/floressek',
      url: 'https://www.linkedin.com/in/floressek/',
    },
    { label: 'GitHub', text: 'github.com/Floressek', url: 'https://github.com/Floressek' },
    {
      label: 'Hugging Face',
      text: 'huggingface.co/Floressek',
      url: 'https://huggingface.co/Floressek',
    },
    { label: 'ORCID', text: '0009-0000-5568-6984', url: 'https://orcid.org/0009-0000-5568-6984' },
    { label: 'Website', text: 'floresek.com', url: 'https://floresek.com' },
  ],
};

export default profile;
