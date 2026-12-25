interface Thesis {
  title: string;
  system: string;
  facts: [name: string, value: string][];
  pipeline: string[];
  results: { head: string[]; rows: string[][] };
  takeaway: string;
}

/** Results are RAGAS metrics on 1000 questions, for 4 of 12 configurations. */
const thesis: Thesis = {
  title: 'Analysis of Possibilities for Improving RAG Chatbots',
  system: 'RAGx',
  facts: [
    ['Degree', 'B.Sc., grade 5.0 (honors), WAT, 2025'],
    ['Award', 'Distinction, Młodzi Mistrzowie competition'],
    ['Paper', 'published Nov 2026, see: papers'],
    ['Corpus', 'Polish Wikipedia, 1M+ articles in Qdrant'],
    ['Hardware', 'NVIDIA H100 (WAT Cloud Lab), RTX 4070 for development'],
    ['Code', 'github.com/Floressek/ImprovedRag (MIT)'],
  ],
  pipeline: [
    'linguistic analysis (spaCy)',
    'adaptive query rewriting',
    'retrieval, single or multihop',
    'three-stage reranking (local, fusion, global)',
    'generation (Qwen, 4-bit)',
    'Chain-of-Verification',
    'answer with citations',
  ],
  results: {
    head: ['config', 'faithful', 'relevancy', 'recall', 'latency'],
    rows: [
      ['baseline', '0.768', '0.594', '0.600', '2.7 s'],
      ['multihop', '0.891', '0.714', '0.829', '18.4 s'],
      ['multihop + CoT', '0.870', '0.762', '0.828', '25.7 s'],
      ['full + CoVe', '0.858', '0.743', '0.827', '60.4 s'],
    ],
  },
  takeaway: 'Multihop retrieval gives the best return: recall goes from 0.600 to 0.829.',
};

export default thesis;
