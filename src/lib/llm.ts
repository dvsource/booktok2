import OpenAI from "openai";

function getOpenAI() {
  const apiKey = process.env.OPENAI_API_KEY;

  if (!apiKey) {
    throw new Error("Missing OpenAI API key");
  }

  return new OpenAI({ apiKey });
}

export interface WordExpansion {
  forms: Record<string, string>;
  contextualMeaning: string;
}

export async function expandWordWithContext(
  word: string,
  contextSentences: string[]
): Promise<WordExpansion> {
  const openai = getOpenAI();
  const context = contextSentences.join(" ");

  const prompt = `Analyze the word "${word}" in the following context:

Context: "${context}"

Provide:
1. Different forms of this word (noun, verb, adjective, adverb forms if applicable)
2. The specific meaning of this word in this context

Respond in JSON format:
{
  "forms": {
    "noun": "form if applicable or null",
    "verb": "form if applicable or null",
    "adjective": "form if applicable or null",
    "adverb": "form if applicable or null"
  },
  "contextualMeaning": "specific meaning in this context"
}`;

  const response = await openai.chat.completions.create({
    model: "gpt-4o-mini",
    messages: [
      {
        role: "system",
        content:
          "You are a helpful English vocabulary assistant. Always respond with valid JSON.",
      },
      { role: "user", content: prompt },
    ],
    response_format: { type: "json_object" },
    temperature: 0.3,
  });

  const content = response.choices[0].message.content;
  if (!content) {
    throw new Error("No response from LLM");
  }

  return JSON.parse(content);
}

export async function getGeneralMeaning(word: string): Promise<string | null> {
  const openai = getOpenAI();
  const prompt = `Provide a clear, concise definition for the English word "${word}". Maximum 2 sentences.`;

  const response = await openai.chat.completions.create({
    model: "gpt-4o-mini",
    messages: [
      {
        role: "system",
        content: "You are a helpful dictionary. Be concise.",
      },
      { role: "user", content: prompt },
    ],
    temperature: 0.3,
    max_tokens: 100,
  });

  return response.choices[0].message.content;
}
