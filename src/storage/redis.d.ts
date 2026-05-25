import { Devvit } from '@devvit/public-api';
export declare function saveToRedis(context: Devvit.Context, key: string, value: string, expireSeconds?: number): Promise<void>;
export declare function getFromRedis(context: Devvit.Context, key: string): Promise<string | null>;
export declare function cacheRules(context: Devvit.Context, subredditName: string, rules: string): Promise<void>;
export declare function getCachedRules(context: Devvit.Context, subredditName: string): Promise<string | null>;
export declare function logViolation(context: Devvit.Context, subredditName: string, username: string, postId: string, violationType: string): Promise<void>;
export declare function trackUserViolation(context: Devvit.Context, subredditName: string, username: string): Promise<number>;
