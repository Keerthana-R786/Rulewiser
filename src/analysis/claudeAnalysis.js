export async function analyzeWithClaude(title, body, rules, customContext = '') {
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
    // Check which API key is available
    const geminiKey = process.env.GEMINI_API_KEY;
    const openaiKey = process.env.OPENAI_API_KEY;
    const claudeKey = process.env.CLAUDE_API_KEY;
    try {
        // Try Gemini first (FREE with generous limits)
        if (geminiKey) {
            const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${geminiKey}`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    contents: [{ parts: [{ text: prompt }] }],
                    generationConfig: {
                        temperature: 0.7,
                        maxOutputTokens: 1000,
                    }
                })
            });
            const data = await response.json();
            const text = data.candidates[0].content.parts[0].text;
            const clean = text.replace(/```json|```/g, '').trim();
            return JSON.parse(clean);
        }
        // Try OpenAI (has free tier)
        if (openaiKey) {
            const response = await fetch('https://api.openai.com/v1/chat/completions', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${openaiKey}`
                },
                body: JSON.stringify({
                    model: 'gpt-4o-mini',
                    messages: [{ role: 'user', content: prompt }],
                    max_tokens: 1000,
                    temperature: 0.7
                })
            });
            const data = await response.json();
            const text = data.choices[0].message.content;
            const clean = text.replace(/```json|```/g, '').trim();
            return JSON.parse(clean);
        }
        // Try Claude (paid)
        if (claudeKey) {
            const response = await fetch('https://api.anthropic.com/v1/messages', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'x-api-key': claudeKey,
                    'anthropic-version': '2023-06-01'
                },
                body: JSON.stringify({
                    model: 'claude-sonnet-4-20250514',
                    max_tokens: 1000,
                    messages: [{ role: 'user', content: prompt }]
                })
            });
            const data = await response.json();
            const text = data.content[0].text;
            const clean = text.replace(/```json|```/g, '').trim();
            return JSON.parse(clean);
        }
        // No API key found
        console.error('No AI API key configured');
        throw new Error('No AI API key found');
    }
    catch (error) {
        console.error('AI analysis failed:', error);
        // Fallback result if AI fails
        return {
            overallScore: 50,
            titleQuality: 50,
            violations: [],
            titleSuggestions: [],
            isDuplicate: false,
            spamDetected: false
        };
    }
}
//# sourceMappingURL=claudeAnalysis.js.map