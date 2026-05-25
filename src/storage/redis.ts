import { TriggerContext } from '@devvit/public-api';

// Save a value to Redis
export async function saveToRedis(
  context: TriggerContext,
  key: string,
  value: string,
  expireSeconds?: number
): Promise<void> {
  await context.redis.set(key, value);
  if (expireSeconds) {
    await context.redis.expire(key, expireSeconds);
  }
}

// Get a value from Redis
export async function getFromRedis(
  context: TriggerContext,
  key: string
): Promise<string | null> {
  const result = await context.redis.get(key);
  return result ?? null;
}

// Save subreddit rules to Redis (cache for 6 hours)
export async function cacheRules(
  context: TriggerContext,
  subredditName: string,
  rules: string
): Promise<void> {
  const key = `rules:${subredditName}`;
  await saveToRedis(context, key, rules, 21600); // 6 hours
}

// Get cached rules
export async function getCachedRules(
  context: TriggerContext,
  subredditName: string
): Promise<string | null> {
  const key = `rules:${subredditName}`;
  return await getFromRedis(context, key);
}

// Log a violation
export async function logViolation(
  context: TriggerContext,
  subredditName: string,
  username: string,
  postId: string,
  violationType: string
): Promise<void> {
  const key = `violations:${subredditName}`;
  const existing = await getFromRedis(context, key);
  const violations = existing ? JSON.parse(existing) : [];
  
  violations.push({
    username,
    postId,
    violationType,
    timestamp: Date.now()
  });
  
  // Keep only last 500 violations
  if (violations.length > 500) violations.shift();
  
  await saveToRedis(context, key, JSON.stringify(violations));
}

// Track user violations for watchlist
export async function trackUserViolation(
  context: TriggerContext,
  subredditName: string,
  username: string
): Promise<number> {
  const key = `user:violations:${subredditName}:${username}`;
  const existing = await getFromRedis(context, key);
  const data = existing ? JSON.parse(existing) : { count: 0, timestamps: [] };
  
  // Add new violation timestamp
  data.timestamps.push(Date.now());
  
  // Keep only violations from last 30 days
  const thirtyDaysAgo = Date.now() - (30 * 24 * 60 * 60 * 1000);
  data.timestamps = data.timestamps.filter((t: number) => t > thirtyDaysAgo);
  data.count = data.timestamps.length;
  
  await saveToRedis(context, key, JSON.stringify(data));
  return data.count;
}
