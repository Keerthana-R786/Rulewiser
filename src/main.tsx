import { Devvit } from '@devvit/public-api';
import { handlePostSubmit } from './triggers/postSubmit';

// Configure what your app needs
Devvit.configure({
  redditAPI: true,
  http: true,
  redis: true,
});

// Settings mods can configure
Devvit.addSettings([
  {
    type: 'string',
    name: 'GEMINI_API_KEY',
    label: 'Gemini API Key (Optional - for AI analysis)',
    isSecret: true,
    scope: 'app',
  },
  {
    name: 'aiEnabled',
    label: 'Enable AI Analysis',
    type: 'boolean',
    defaultValue: true,
  },
  {
    name: 'strictMode',
    label: 'Strict Mode (auto-remove high-confidence violations)',
    type: 'boolean',
    defaultValue: false,
  },
  {
    name: 'violationThreshold',
    label: 'Score threshold for flagging (0-100, default 70)',
    type: 'number',
    defaultValue: 70,
  },
  {
    name: 'commentOnViolation',
    label: 'Post warning comment when violation detected',
    type: 'boolean',
    defaultValue: true,
  },
  {
    name: 'customContext',
    label: 'Custom community context for AI (optional)',
    type: 'string',
    defaultValue: '',
  },
]);

// Listen for new posts
Devvit.addTrigger({
  event: 'PostSubmit',
  onEvent: handlePostSubmit,
});

console.log('RuleWiser: PostSubmit trigger registered');

// Add a simple menu action for testing
Devvit.addMenuItem({
  label: 'RuleWiser Status',
  location: 'subreddit',
  onPress: async (_event, context) => {
    context.ui.showToast('RuleWiser is active and monitoring posts!');
  },
});

// Add a menu action to manually analyze a post (for testing)
Devvit.addMenuItem({
  label: 'Analyze This Post',
  location: 'post',
  onPress: async (event, context) => {
    const post = await context.reddit.getPostById(event.targetId);
    
    context.ui.showToast('Analyzing post...');
    
    try {
      // Import the analysis functions
      const { getSubredditRules } = await import('./analysis/rules');
      const { analyzeWithClaude } = await import('./analysis/claudeAnalysis');
      const { formatWarningComment } = await import('./comments/warningComment');
      
      // Get subreddit rules
      const subreddit = await context.reddit.getCurrentSubreddit();
      const rules = await getSubredditRules(context as any, subreddit.name);
      
      // Get settings
      const settings = await context.settings.getAll();
      const geminiApiKey = settings.GEMINI_API_KEY as string;
      const customContext = String(settings.customContext || '');
      
      // Run analysis
      const result = await analyzeWithClaude(
        post.title,
        post.body || '',
        rules,
        customContext,
        geminiApiKey
      );
      
      console.log('Analysis result:', result);
      
      // Post comment if violations found
      if (result.overallScore < 70) {
        const commentText = formatWarningComment(post.authorName || 'user', result);
        await context.reddit.submitComment({
          id: post.id,
          text: commentText
        });
        context.ui.showToast(`Analysis complete! Score: ${result.overallScore}/100 - Comment posted`);
      } else {
        context.ui.showToast(`Analysis complete! Score: ${result.overallScore}/100 - No violations`);
      }
      
    } catch (error) {
      console.error('Analysis error:', error);
      context.ui.showToast('Error during analysis. Check console.');
    }
  },
});

console.log('RuleWiser: Menu items registered');

export default Devvit;
