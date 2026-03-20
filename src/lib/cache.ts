import { Redis } from "@upstash/redis";

function getRedis() {
  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;

  if (!url || !token) {
    throw new Error("Missing Upstash Redis environment variables");
  }

  return new Redis({ url, token });
}

const ARCHIVED_SET_KEY = "booktok:archived_words";

export async function addWordToArchiveCache(word: string): Promise<void> {
  const redis = getRedis();
  await redis.sadd(ARCHIVED_SET_KEY, word.toLowerCase());
}

export async function removeWordFromArchiveCache(word: string): Promise<void> {
  const redis = getRedis();
  await redis.srem(ARCHIVED_SET_KEY, word.toLowerCase());
}

export async function isWordArchived(word: string): Promise<boolean> {
  const redis = getRedis();
  const isMember = await redis.sismember(ARCHIVED_SET_KEY, word.toLowerCase());
  return isMember === 1;
}
