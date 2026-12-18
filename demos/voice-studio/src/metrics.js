// Real-time Voice & Style Metrics Analyzer
const BANNED_BUZZWORDS = [
  "excited to announce",
  "pleased to announce",
  "thrilled to announce",
  "game-changer",
  "revolutionize",
  "leverage",
  "seamlessly",
  "cutting-edge",
  "paradigm shift",
  "delve into",
  "it is important to remember",
  "it's important to note",
  "foster collaboration",
  "synergy",
  "unparalleled",
  "in today's digital world",
  "in today's fast-paced"
];

export function analyzeVoiceMetrics(text) {
  if (!text || typeof text !== "string") {
    return {
      wordCount: 0,
      sentenceCount: 0,
      avgSentenceLength: 0,
      sentenceLengthStdev: null,
      emDashCount: 0,
      buzzwords: [],
      contractionsCount: 0,
      hallucinatedMetrics: [],
      sentenceLengths: []
    };
  }

  const words = text.trim().split(/\s+/).filter(Boolean);
  const wordCount = words.length;

  // Strip markdown headings/fences and leading list numbers ("1. ", "- ") so numbered lists
  // do not split into bogus 1-word sentences right after the item number.
  const normalizedForSentences = text
    .split(/\r?\n/)
    .map(line => line.trim())
    .filter(line => line.length > 0 && !line.startsWith("#") && !line.startsWith("```"))
    .map(line => line.replace(/^\d+\.\s+|^[-*•]\s+/, ""))
    .join("\n")
    .replace(/([.!?]\s+)\d+\.\s+/g, "$1");

  const rawSentences = normalizedForSentences
    .split(/\n+|(?<=[.!?])\s+/)
    .map(s => s.trim())
    .filter(s => /[a-zA-Z0-9]/.test(s));

  const sentenceLengths = rawSentences
    .map(s => s.split(/\s+/).filter(Boolean).length)
    .filter(len => len > 0);
  const sentenceCount = sentenceLengths.length;

  let avgSentenceLength = 0;
  let sentenceLengthStdev = null;

  if (sentenceCount > 0) {
    const totalSentenceWords = sentenceLengths.reduce((sum, len) => sum + len, 0);
    avgSentenceLength = Math.round((totalSentenceWords / sentenceCount) * 10) / 10;
    if (sentenceCount >= 2) {
      const variance = sentenceLengths.reduce((acc, len) => acc + Math.pow(len - avgSentenceLength, 2), 0) / sentenceCount;
      sentenceLengthStdev = Math.round(Math.sqrt(variance) * 10) / 10;
    }
  }

  // Em-dash count (— or --)
  const emDashMatches = text.match(/—|--/g);
  const emDashCount = emDashMatches ? emDashMatches.length : 0;

  // Buzzword scan
  const lower = text.toLowerCase();
  const buzzwords = [];
  for (const bw of BANNED_BUZZWORDS) {
    if (lower.includes(bw)) {
      buzzwords.push(bw);
    }
  }

  // Contraction count
  const contractionMatches = text.match(/\b\w+['’](?:t|s|re|ve|d|ll|m)\b/gi);
  const contractionsCount = contractionMatches ? contractionMatches.length : 0;

  // Percent / Metric check
  const percentMatches = text.match(/\b\d+(?:\.\d+)?%\b/g);
  const hallucinatedMetrics = percentMatches ? Array.from(new Set(percentMatches)) : [];

  return {
    wordCount,
    sentenceCount,
    avgSentenceLength,
    sentenceLengthStdev,
    emDashCount,
    buzzwords,
    contractionsCount,
    hallucinatedMetrics,
    sentenceLengths
  };
}
