import { Devvit } from '@devvit/public-api';
import { handlePostSubmit } from '../triggers/postSubmit';

// Configure what your app needs
Devvit.configure({
  redditAPI: true,
  http: true,
  redis: true,
});

// Settings mods can configure
Devvit.addSettings([
  {
    name: 'aiEnabled',
    label: 'Enable AI Analysis (Claude)',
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

export default Devvit;
