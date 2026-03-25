import { getKnowledgeBase } from './database';

/**
 * Simple text-matching knowledge base search.
 * Searches titles and content for keyword overlap with the user query.
 * Returns the top-N most relevant entries.
 *
 * For production, swap this with a vector-based approach using embeddings
 * (e.g., OpenAI text-embedding-3-small + pgvector or Pinecone).
 */
export function searchKnowledge(
  clientId: string,
  query: string,
  topK = 3
): { title: string; content: string; score: number }[] {
  const entries = getKnowledgeBase(clientId);
  if (entries.length === 0) return [];

  const queryTokens = tokenize(query);
  if (queryTokens.length === 0) return [];

  const scored = entries.map((entry: any) => {
    const titleTokens = tokenize(entry.title);
    const contentTokens = tokenize(entry.content);
    const allTokens = [...titleTokens, ...contentTokens];

    // TF-IDF-like scoring: count matching tokens, weight title matches higher
    let score = 0;
    for (const qt of queryTokens) {
      for (const tt of titleTokens) {
        if (tt.includes(qt) || qt.includes(tt)) {
          score += 3; // Title matches weighted 3x
        }
      }
      for (const ct of contentTokens) {
        if (ct.includes(qt) || qt.includes(ct)) {
          score += 1;
        }
      }
    }

    // Normalize by total tokens to avoid bias toward long content
    const normalizedScore = allTokens.length > 0 ? score / Math.sqrt(allTokens.length) : 0;

    return {
      title: entry.title,
      content: entry.content,
      score: normalizedScore,
    };
  });

  return scored
    .filter((e) => e.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, topK);
}

/**
 * Build a context string from relevant knowledge base entries.
 */
export function buildKnowledgeContext(
  clientId: string,
  query: string
): string {
  const results = searchKnowledge(clientId, query, 3);

  if (results.length === 0) return '';

  const sections = results.map(
    (r, i) => `[${i + 1}] ${r.title}\n${r.content}`
  );

  return (
    'Relevant information from our knowledge base:\n\n' +
    sections.join('\n\n') +
    '\n\nUse the above information to answer the user\'s question when relevant. If the answer is not in the knowledge base, use your general knowledge but note that the information may not be specific to this business.'
  );
}

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((t) => t.length > 2); // Skip very short tokens
}
