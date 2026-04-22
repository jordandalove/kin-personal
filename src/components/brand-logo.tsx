import {
  SiAirbnb,
  SiAmericanexpress,
  SiAnthropic,
  SiApple,
  SiAudible,
  SiBankofamerica,
  SiBinance,
  SiBitcoin,
  SiBurgerking,
  SiCashapp,
  SiChase,
  SiClaude,
  SiCoinbase,
  SiDelta,
  SiDiscord,
  SiDiscover,
  SiDoordash,
  SiDropbox,
  SiEbay,
  SiEpicgames,
  SiEtsy,
  SiFacebook,
  SiFigma,
  SiFitbit,
  SiGithub,
  SiGoogle,
  SiIkea,
  SiInstacart,
  SiInstagram,
  SiKfc,
  SiLyft,
  SiMastercard,
  SiMcdonalds,
  SiNetflix,
  SiNike,
  SiNotion,
  SiPaypal,
  SiPeloton,
  SiPinterest,
  SiPlaystation,
  SiReddit,
  SiRevolut,
  SiRobinhood,
  SiRoblox,
  SiShopify,
  SiSnapchat,
  SiSpotify,
  SiStarbucks,
  SiSteam,
  SiStrava,
  SiStripe,
  SiTacobell,
  SiTarget,
  SiTesla,
  SiTiktok,
  SiTwitch,
  SiUber,
  SiVenmo,
  SiVisa,
  SiWellsfargo,
  SiX,
  SiYoutube,
  SiZoom,
} from "@icons-pack/react-simple-icons";

type Brand = {
  Icon: React.ComponentType<{
    size?: number;
    color?: string;
    title?: string;
  }>;
  color: string;
  title: string;
};

/**
 * Curated map of brands → official logo + color. All Simple Icons, MIT-
 * licensed SVGs, rendered inline (no CDN). Trademarks belong to their
 * respective owners; we display them for identification only (nominative
 * fair use).
 */
export const BRAND_MAP: Record<string, Brand> = {
  airbnb: { Icon: SiAirbnb, color: "#FF5A5F", title: "Airbnb" },
  amex: { Icon: SiAmericanexpress, color: "#2E77BC", title: "American Express" },
  anthropic: { Icon: SiAnthropic, color: "#D97757", title: "Anthropic" },
  apple: { Icon: SiApple, color: "#000000", title: "Apple" },
  audible: { Icon: SiAudible, color: "#F8991C", title: "Audible" },
  bankofamerica: { Icon: SiBankofamerica, color: "#012169", title: "Bank of America" },
  binance: { Icon: SiBinance, color: "#F0B90B", title: "Binance" },
  bitcoin: { Icon: SiBitcoin, color: "#F7931A", title: "Bitcoin" },
  burgerking: { Icon: SiBurgerking, color: "#D62300", title: "Burger King" },
  cashapp: { Icon: SiCashapp, color: "#00C244", title: "Cash App" },
  chase: { Icon: SiChase, color: "#117ACA", title: "Chase" },
  claude: { Icon: SiClaude, color: "#D97757", title: "Claude" },
  coinbase: { Icon: SiCoinbase, color: "#0052FF", title: "Coinbase" },
  delta: { Icon: SiDelta, color: "#003366", title: "Delta Air Lines" },
  discord: { Icon: SiDiscord, color: "#5865F2", title: "Discord" },
  discover: { Icon: SiDiscover, color: "#FF6000", title: "Discover" },
  doordash: { Icon: SiDoordash, color: "#FF3008", title: "DoorDash" },
  dropbox: { Icon: SiDropbox, color: "#0061FF", title: "Dropbox" },
  ebay: { Icon: SiEbay, color: "#E53238", title: "eBay" },
  epicgames: { Icon: SiEpicgames, color: "#313131", title: "Epic Games" },
  etsy: { Icon: SiEtsy, color: "#F16521", title: "Etsy" },
  facebook: { Icon: SiFacebook, color: "#0866FF", title: "Facebook" },
  figma: { Icon: SiFigma, color: "#F24E1E", title: "Figma" },
  fitbit: { Icon: SiFitbit, color: "#00B0B9", title: "Fitbit" },
  github: { Icon: SiGithub, color: "#181717", title: "GitHub" },
  google: { Icon: SiGoogle, color: "#4285F4", title: "Google" },
  ikea: { Icon: SiIkea, color: "#0058A3", title: "IKEA" },
  instacart: { Icon: SiInstacart, color: "#43B02A", title: "Instacart" },
  instagram: { Icon: SiInstagram, color: "#E4405F", title: "Instagram" },
  kfc: { Icon: SiKfc, color: "#F40027", title: "KFC" },
  lyft: { Icon: SiLyft, color: "#FF00BF", title: "Lyft" },
  mastercard: { Icon: SiMastercard, color: "#EB001B", title: "Mastercard" },
  mcdonalds: { Icon: SiMcdonalds, color: "#FFC72C", title: "McDonald's" },
  netflix: { Icon: SiNetflix, color: "#E50914", title: "Netflix" },
  nike: { Icon: SiNike, color: "#111111", title: "Nike" },
  notion: { Icon: SiNotion, color: "#000000", title: "Notion" },
  paypal: { Icon: SiPaypal, color: "#003087", title: "PayPal" },
  peloton: { Icon: SiPeloton, color: "#181A1D", title: "Peloton" },
  pinterest: { Icon: SiPinterest, color: "#BD081C", title: "Pinterest" },
  playstation: { Icon: SiPlaystation, color: "#003087", title: "PlayStation" },
  reddit: { Icon: SiReddit, color: "#FF4500", title: "Reddit" },
  revolut: { Icon: SiRevolut, color: "#0075EB", title: "Revolut" },
  robinhood: { Icon: SiRobinhood, color: "#00C805", title: "Robinhood" },
  roblox: { Icon: SiRoblox, color: "#E2231A", title: "Roblox" },
  shopify: { Icon: SiShopify, color: "#7AB55C", title: "Shopify" },
  snapchat: { Icon: SiSnapchat, color: "#FFFC00", title: "Snapchat" },
  spotify: { Icon: SiSpotify, color: "#1DB954", title: "Spotify" },
  starbucks: { Icon: SiStarbucks, color: "#006241", title: "Starbucks" },
  steam: { Icon: SiSteam, color: "#000000", title: "Steam" },
  strava: { Icon: SiStrava, color: "#FC4C02", title: "Strava" },
  stripe: { Icon: SiStripe, color: "#635BFF", title: "Stripe" },
  tacobell: { Icon: SiTacobell, color: "#702082", title: "Taco Bell" },
  target: { Icon: SiTarget, color: "#CC0000", title: "Target" },
  tesla: { Icon: SiTesla, color: "#CC0000", title: "Tesla" },
  tiktok: { Icon: SiTiktok, color: "#000000", title: "TikTok" },
  twitch: { Icon: SiTwitch, color: "#9146FF", title: "Twitch" },
  uber: { Icon: SiUber, color: "#000000", title: "Uber" },
  venmo: { Icon: SiVenmo, color: "#008CFF", title: "Venmo" },
  visa: { Icon: SiVisa, color: "#1A1F71", title: "Visa" },
  wellsfargo: { Icon: SiWellsfargo, color: "#D71E28", title: "Wells Fargo" },
  x: { Icon: SiX, color: "#000000", title: "X" },
  youtube: { Icon: SiYoutube, color: "#FF0000", title: "YouTube" },
  zoom: { Icon: SiZoom, color: "#0B5CFF", title: "Zoom" },
};

export function BrandLogo({
  brand,
  size = 40,
  iconSize = 18,
}: {
  brand: string;
  size?: number;
  iconSize?: number;
}) {
  const entry = BRAND_MAP[brand];
  if (!entry) return null;
  const { Icon, color, title } = entry;
  return (
    <span
      className="flex shrink-0 items-center justify-center rounded-full"
      style={{ backgroundColor: color, width: size, height: size }}
      aria-label={title}
      title={title}
    >
      <Icon size={iconSize} color="#ffffff" title={title} />
    </span>
  );
}
