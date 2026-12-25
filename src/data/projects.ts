/** `dir` is the folder name in the terminal, so no spaces. `link` goes without https://. */
interface Project {
  dir: string;
  name: string;
  tag?: string;
  description: string;
  tech: string[];
  link: string;
  featured?: boolean;
}

const projects: Project[] = [
  {
    dir: 'ragx',
    name: 'RAGx',
    tag: 'B.Sc. thesis',
    description:
      'Ablation-oriented RAG system: adaptive query rewriting, multihop retrieval, Chain-of-Verification and cross-encoder reranking. Evaluated on 1000 questions over 1M+ Polish Wikipedia articles, on an NVIDIA H100.',
    tech: ['Python', 'FastAPI', 'Qdrant', 'spaCy', 'Qwen', 'Docker'],
    link: 'github.com/Floressek/ImprovedRag',
    featured: true,
  },
  {
    dir: 'hangboard-trainer',
    name: 'Hangboard Trainer',
    tag: 'team project, in progress',
    description:
      'Training app for hangboard workouts. FastAPI and PostgreSQL backend with versioned boards and workouts, a Streamlit admin panel with a hold editor, and a Flutter app.',
    tech: ['Python', 'FastAPI', 'PostgreSQL', 'Streamlit', 'Flutter', 'GitHub Actions'],
    link: 'github.com/Floressek/chwytak',
    featured: true,
  },
  {
    dir: 'terraform-template',
    name: 'Terraform template',
    description:
      'Full-stack template with Angular, NestJS and Terraform for automated deployment on Google Cloud.',
    tech: ['Angular', 'NestJS', 'Terraform', 'GCP'],
    link: 'github.com/Floressek/Terraform-template',
    featured: true,
  },
  {
    dir: 'scheduler-wat',
    name: 'Scheduler WAT',
    description: 'Scrapes the university timetable and keeps it in sync with Google Calendar.',
    tech: ['Python', 'Flask', 'Google Calendar API', 'Railway'],
    link: 'github.com/Floressek/Scheduler-WAT-v2-2024',
    featured: true,
  },
  {
    dir: 'azure-db-rag',
    name: 'Azure DB RAG',
    description: 'Earlier RAG system on Azure Cosmos DB (MongoDB vCore) with a WhatsApp interface.',
    tech: ['Python', 'Azure', 'MongoDB', 'LangChain'],
    link: 'github.com/Floressek/Azure-db-RAG',
  },
  {
    dir: 'gmail-extractor',
    name: 'Gmail extractor',
    description:
      'Pulls data out of emails with OCR and custom JSON fitting, then writes it to Google Sheets.',
    tech: ['JavaScript', 'OCR', 'Google APIs', 'Railway'],
    link: 'github.com/Floressek/Gmail-extractor',
  },
  {
    dir: 'mail-analyzer',
    name: 'Mail Analyzer',
    description: 'Desktop app that uses AI to analyse email communication.',
    tech: ['C#', '.NET MAUI'],
    link: 'github.com/Floressek/MailAnalyzer',
  },
];

export default projects;
