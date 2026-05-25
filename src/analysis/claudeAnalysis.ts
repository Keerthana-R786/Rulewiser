export interface AnalysisResult {
  overallScore: number;
  titleQuality: number;
  violations: Violation[];
  titleSuggestions: string[];
  isDuplicate: boolean;
  duplicateLink?: string;
  spamDetected: boolean;
}

export interface Violation {
  ruleName: string;
  confidence: number;
  explanation: string;
  suggestion: string;
}

export async function analyzeWithClaude(
  title: string,
  body: string,
  rules: string,
  customContext: string = '',
  apiKey?: string
): Promise<AnalysisResult> {
  
  const prompt = `You are a Reddit moderation assistant. Analyze this post against the subreddit rules.

SUBREDDIT RULES:
${rules}

${customContext ? `COMMUNITY CONTEXT:\n${customContext}\n` : ''}

POST TITLE: ${title}
POST BODY: ${body || '(no body)'}

Respond ONLY with a JSON object, no other text:
{
  "overallScore": <0-100>,
  "titleQuality": <0-100>,
  "violations": [
    {
      "ruleName": "<rule name>",
      "confidence": <0-100>,
      "explanation": "<why this violates the rule>",
      "suggestion": "<how to fix it>"
    }
  ],
  "titleSuggestions": ["<better title 1>", "<better title 2>"],
  "isDuplicate": false,
  "spamDetected": false
}`;

  try {
    // Try Gemini API (only allowed external AI API)
    const models = ['gemini-2.0-flash-lite', 'gemini-2.0-flash'];
    
    if (apiKey) {
      for (const model of models) {
        try {
          console.log(`Trying Gemini model: ${model}`);
          const response = await fetch(
            `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`,
            {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                contents: [{ parts: [{ text: prompt }] }],
                generationConfig: {
                  temperature: 0.7,
                  maxOutputTokens: 1000,
                }
              })
            }
          );

          if (!response.ok) {
            const errorText = await response.text();
            console.error(`${model} error:`, errorText);
            await new Promise(resolve => setTimeout(resolve, 2000)); // Wait 2 seconds
            continue;
          }

          const data = await response.json();
          console.log(`${model} response received successfully`);
          const text = data.candidates[0].content.parts[0].text;
          const clean = text.replace(/```json|```/g, '').trim();
          return JSON.parse(clean);
        } catch (modelError) {
          console.error(`${model} failed:`, modelError);
          await new Promise(resolve => setTimeout(resolve, 2000)); // Wait 2 seconds
          continue;
        }
      }
    }

    // Fallback to rule-based analysis
    console.log('Using rule-based analysis (AI unavailable)');
    return performRuleBasedAnalysis(title, body, rules);

  } catch (error) {
    console.error('AI analysis failed:', error);
    return performRuleBasedAnalysis(title, body, rules);
  }
}

// Simple rule-based analysis when AI is unavailable
function performRuleBasedAnalysis(title: string, body: string, _rules: string): AnalysisResult {
  const violations: Violation[] = [];
  let overallScore = 100;
  let titleQuality = 100;

  // Check title quality
  if (title.length < 10) {
    violations.push({
      ruleName: 'Low Quality Title',
      confidence: 85,
      explanation: 'Title is too short and vague. Good titles should be descriptive and specific.',
      suggestion: 'Make your title more descriptive. Include key details about your question or topic.'
    });
    titleQuality = 30;
    overallScore -= 40;
  }

  if (title.toLowerCase() === 'help' || title.toLowerCase() === 'question' || title.toLowerCase() === 'urgent') {
    violations.push({
      ruleName: 'Vague Title',
      confidence: 90,
      explanation: 'Title is too generic. Titles like "help", "question", or "urgent" don\'t tell readers what your post is about.',
      suggestion: 'Replace with a specific title like "How do I fix X error?" or "Question about Y feature"'
    });
    titleQuality = 20;
    overallScore -= 50;
  }

  if (title.match(/[!]{2,}/)) {
    violations.push({
      ruleName: 'Excessive Punctuation',
      confidence: 75,
      explanation: 'Multiple exclamation marks can appear spammy or low-effort.',
      suggestion: 'Use normal punctuation. One exclamation mark is enough for emphasis.'
    });
    overallScore -= 15;
  }

  if (title.toUpperCase() === title && title.length > 5) {
    violations.push({
      ruleName: 'All Caps Title',
      confidence: 80,
      explanation: 'Writing in all caps is considered shouting and is against most subreddit rules.',
      suggestion: 'Use normal capitalization for your title.'
    });
    overallScore -= 20;
  }

  // Check body
  if (!body || body.trim().length < 20) {
    violations.push({
      ruleName: 'Low Effort Post',
      confidence: 70,
      explanation: 'Post body is too short or missing. Provide more context and details.',
      suggestion: 'Add more details about your question, issue, or topic. Include relevant background information.'
    });
    overallScore -= 25;
  }

  const titleSuggestions: string[] = [];
  if (titleQuality < 50) {
    titleSuggestions.push(`Detailed question about ${title.toLowerCase()}`);
    titleSuggestions.push(`How to solve: ${title.toLowerCase()}`);
  }

  return {
    overallScore: Math.max(0, overallScore),
    titleQuality,
    violations,
    titleSuggestions,
    isDuplicate: false,
    spamDetected: false
  };
}
