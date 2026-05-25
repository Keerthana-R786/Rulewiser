import { TriggerContext } from '@devvit/public-api';
import { getSubredditRules } from '../analysis/rules';
import { analyzeWithClaude } from '../analysis/claudeAnalysis';
import { formatWarningComment } from '../comments/warningComment';
import { logViolation, trackUserViolation } from '../storage/redis';

export async function handlePostSubmit(
  event: any,
  context: TriggerContext
): Promise<void> {
  
  console.log('=== PostSubmit trigger fired! ===');
  console.log('Event:', JSON.stringify(event, null, 2));
  
  const post = event.post;
  const subredditName = event.subreddit?.name || '';
  const username = event.author?.name || 'unknown';

  console.log(`New post by u/${username}: "${post?.title || 'NO TITLE'}"`);

  if (!post) {
    console.error('No post object in event!');
    return;
  }

  try {
    // Step 1: Get subreddit rules
    const rules = await getSubredditRules(context, subredditName);

    // Step 2: Get mod settings
    const settings = await context.settings.getAll();
    const geminiApiKey = settings.GEMINI_API_KEY as string;
    const aiEnabled = settings.aiEnabled !== false;
    const commentOnViolation = settings.commentOnViolation !== false;
    const threshold = Number(settings.violationThreshold) || 70;
    const strictMode = settings.strictMode === true;
    const customContext = String(settings.customContext || '');

    console.log('Settings loaded. AI enabled:', aiEnabled, 'Gemini key:', !!geminiApiKey);

    // Step 3: Run AI analysis
    let result;
    if (aiEnabled) {
      result = await analyzeWithClaude(
        post.title,
        post.body || '',
        rules,
        customContext,
        geminiApiKey
      );
    } else {
      console.log('AI disabled - using basic check');
      // Basic check only
      result = {
        overallScore: 75,
        titleQuality: 75,
        violations: [],
        titleSuggestions: [],
        isDuplicate: false,
        spamDetected: false
      };
    }

    console.log(`Analysis complete. Score: ${result.overallScore}/100`);

    // Step 4: If score is below threshold, take action
    if (result.overallScore < threshold) {
      
      // Log violation to Redis
      await logViolation(
        context,
        subredditName,
        username,
        post.id,
        result.violations[0]?.ruleName || 'General'
      );

      // Track user violations for watchlist
      const violationCount = await trackUserViolation(
        context,
        subredditName,
        username
      );

      console.log(`u/${username} has ${violationCount} violations in last 30 days`);

      // Post warning comment
      if (commentOnViolation) {
        const commentText = formatWarningComment(username, result);
        await context.reddit.submitComment({
          id: post.id,
          text: commentText
        });
        console.log('Warning comment posted');
      }

      // Auto-remove if strict mode
      if (strictMode && result.violations.some((v: any) => v.confidence > 85)) {
        await context.reddit.remove(post.id, false);
        console.log('Post auto-removed (strict mode)');
      }
    }

  } catch (error) {
    console.error('PostSubmit handler error:', error);
  }
}
