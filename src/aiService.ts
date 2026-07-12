import Anthropic from "@anthropic-ai/sdk";
import * as dotenv from "dotenv";

dotenv.config();

const apiKey = process.env.ANTHROPIC_API_KEY;

// if (!apiKey) {
//   throw new Error("Missing ANTHROPIC_API_KEY in .env file");
// }

export async function generateExercise(
  apiKey: string,
  concept: string,
): Promise<string> {
  // Step 1: create client
  const client = new Anthropic({ apiKey });

  // Step 2: writing the prompt
  const prompt = `You are a TypeScript coding tutor. Generate a fill-in-blank exercise for: ${concept}
    
    Rules:
    - One realistic function
    - Every blank MUST use this EXACT text, nothing else: ___YOUR_CODE_HERE___
    - Do not use variations like "TODO" or "/* code here */". Use ONLY: ___YOUR_CODE_HERE___
    - Keep it beginner friendly
    - Return raw TypeScript code only
    - Do NOT wrap in markdown code blocks or backticks
    - Do NOT include any explanation or comments other than the blank line`;

  try {
    const response = await client.messages.create({
      max_tokens: 1024,
      messages: [{ content: prompt, role: "user" }],
      model: "claude-sonnet-4-6",
    });

    const firstBlock = response.content[0];

    if (firstBlock.type !== "text") {
      throw new Error("Unexpected response type from Claude");
    }

    return firstBlock.text;
  } catch (error) {
    console.error("Error generating exercise:", error);
    throw error; // Re-throw the error after logging it
  }
}

export async function checkAttempt(
  apiKey: string,
  exercise: string,
  userAnswer: string,
): Promise<string> {
  const client = new Anthropic({ apiKey });

  const prompt = `You are a TypeScript coding tutor. Give feedback on the following exercise and user answer: 
    Exercise:
    ${exercise}

    User Answer:
    ${userAnswer}

    Respond with one of these formats only:
    - If correct: "✅ Correct! Here's why it works: ..."
    - If wrong: "❌ Not quite. Hint: ..."

    Keep it brief and encouraging.`;

  try {
    const message = await client.messages.create({
      max_tokens: 1024,
      messages: [{ content: prompt, role: "user" }],
      model: "claude-sonnet-4-6",
    });

    const firstBlock = message.content[0];

    if (firstBlock.type !== "text") {
      throw new Error("Unexpected response type from Claude");
    }

    return firstBlock.text;
  } catch (error) {
    console.error("Error checking attempt:", error);
    throw error; // Re-throw the error after logging it
  }
}
