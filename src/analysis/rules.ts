import { TriggerContext } from '@devvit/public-api';
import { cacheRules, getCachedRules } from '../storage/redis';

export async function getSubredditRules(
  context: TriggerContext,
  subredditName: string
): Promise<string> {
  
  // Check cache first
  const cached = await getCachedRules(context, subredditName);
  if (cached) {
    console.log('Using cached rules for', subredditName);
    return cached;
  }

  // Fetch fresh rules from Reddit API
  try {
    const subreddit = await context.reddit.getSubredditByName(subredditName);
    const rules = await subreddit.getRules();
    
    const rulesText = rules.map((rule: any, index: number) => 
      `Rule ${index + 1}: ${rule.shortName}\n${rule.description || ''}`
    ).join('\n\n');

    // Cache the rules
    await cacheRules(context, subredditName, rulesText);
    
    return rulesText;
  } catch (error) {
    console.error('Error fetching rules:', error);
    return 'No rules available';
  }
}
