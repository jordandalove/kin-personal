import { BRAND_MAP } from "@/components/brand-logo";

/**
 * Keywords in a transaction description that imply a brand. Match the
 * longest/most specific keyword first to prefer "apple music" over "apple".
 */
const KEYWORDS: { pattern: string; brand: string }[] = [
  // Compound/specific first (longest match wins in insertion order).
  { pattern: "apple music", brand: "apple" },
  { pattern: "apple tv", brand: "apple" },
  { pattern: "apple pay", brand: "apple" },
  { pattern: "apple one", brand: "apple" },
  { pattern: "youtube music", brand: "youtube" },
  { pattern: "youtube premium", brand: "youtube" },
  { pattern: "bank of america", brand: "bankofamerica" },
  { pattern: "wells fargo", brand: "wellsfargo" },
  { pattern: "american express", brand: "amex" },
  { pattern: "burger king", brand: "burgerking" },
  { pattern: "taco bell", brand: "tacobell" },
  { pattern: "cash app", brand: "cashapp" },
  { pattern: "doordash", brand: "doordash" },
  { pattern: "door dash", brand: "doordash" },
  { pattern: "uber eats", brand: "uber" },
  { pattern: "epic games", brand: "epicgames" },
  { pattern: "play station", brand: "playstation" },
  { pattern: "playstation", brand: "playstation" },
  { pattern: "mcdonald", brand: "mcdonalds" },

  // Single-word brands
  { pattern: "netflix", brand: "netflix" },
  { pattern: "spotify", brand: "spotify" },
  { pattern: "audible", brand: "audible" },
  { pattern: "youtube", brand: "youtube" },
  { pattern: "twitch", brand: "twitch" },
  { pattern: "uber", brand: "uber" },
  { pattern: "lyft", brand: "lyft" },
  { pattern: "doordash", brand: "doordash" },
  { pattern: "instacart", brand: "instacart" },
  { pattern: "airbnb", brand: "airbnb" },
  { pattern: "delta", brand: "delta" },
  { pattern: "target", brand: "target" },
  { pattern: "ikea", brand: "ikea" },
  { pattern: "starbucks", brand: "starbucks" },
  { pattern: "kfc", brand: "kfc" },
  { pattern: "apple", brand: "apple" },
  { pattern: "google", brand: "google" },
  { pattern: "github", brand: "github" },
  { pattern: "notion", brand: "notion" },
  { pattern: "figma", brand: "figma" },
  { pattern: "zoom", brand: "zoom" },
  { pattern: "dropbox", brand: "dropbox" },
  { pattern: "slack", brand: "slack" },
  { pattern: "discord", brand: "discord" },
  { pattern: "pinterest", brand: "pinterest" },
  { pattern: "reddit", brand: "reddit" },
  { pattern: "snapchat", brand: "snapchat" },
  { pattern: "tiktok", brand: "tiktok" },
  { pattern: "instagram", brand: "instagram" },
  { pattern: "facebook", brand: "facebook" },
  { pattern: "paypal", brand: "paypal" },
  { pattern: "venmo", brand: "venmo" },
  { pattern: "stripe", brand: "stripe" },
  { pattern: "chase", brand: "chase" },
  { pattern: "discover", brand: "discover" },
  { pattern: "revolut", brand: "revolut" },
  { pattern: "robinhood", brand: "robinhood" },
  { pattern: "coinbase", brand: "coinbase" },
  { pattern: "binance", brand: "binance" },
  { pattern: "bitcoin", brand: "bitcoin" },
  { pattern: "shopify", brand: "shopify" },
  { pattern: "etsy", brand: "etsy" },
  { pattern: "ebay", brand: "ebay" },
  { pattern: "nike", brand: "nike" },
  { pattern: "tesla", brand: "tesla" },
  { pattern: "peloton", brand: "peloton" },
  { pattern: "strava", brand: "strava" },
  { pattern: "fitbit", brand: "fitbit" },
  { pattern: "steam", brand: "steam" },
  { pattern: "roblox", brand: "roblox" },
  { pattern: "mastercard", brand: "mastercard" },
  { pattern: "visa", brand: "visa" },
  { pattern: "claude", brand: "claude" },
  { pattern: "anthropic", brand: "anthropic" },
  { pattern: "twitter", brand: "x" },
];

export function detectBrand(
  description: string | null | undefined
): string | null {
  if (!description) return null;
  const text = description.toLowerCase();
  for (const { pattern, brand } of KEYWORDS) {
    if (text.includes(pattern) && BRAND_MAP[brand]) {
      return brand;
    }
  }
  return null;
}
