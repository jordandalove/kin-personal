/**
 * Map Plaid's primary "personal_finance_category" to a Kin default-category
 * name. Falls back to "Other" when a transaction's category isn't in the map.
 *
 * Plaid hierarchy reference: https://plaid.com/documents/transactions-personal-finance-category-taxonomy.csv
 * We match on the PRIMARY level for simplicity. The downstream sync looks up
 * the user's category by name; if that name doesn't exist for the user, we
 * default to "Other".
 */

const PRIMARY_TO_KIN: Record<string, string> = {
  INCOME: "Other Income",
  TRANSFER_IN: "Other Income",
  TRANSFER_OUT: "Other",
  LOAN_PAYMENTS: "Other",
  BANK_FEES: "Other",
  ENTERTAINMENT: "Entertainment",
  FOOD_AND_DRINK: "Dining",
  GENERAL_MERCHANDISE: "Shopping",
  HOME_IMPROVEMENT: "Housing",
  MEDICAL: "Health",
  PERSONAL_CARE: "Health",
  GENERAL_SERVICES: "Other",
  GOVERNMENT_AND_NON_PROFIT: "Other",
  TRANSPORTATION: "Transport",
  TRAVEL: "Transport",
  RENT_AND_UTILITIES: "Utilities",
};

/**
 * Heuristic refinements based on the DETAILED category, where useful.
 * Detailed value looks like "FOOD_AND_DRINK_GROCERIES".
 */
const DETAILED_OVERRIDES: Record<string, string> = {
  FOOD_AND_DRINK_GROCERIES: "Groceries",
  FOOD_AND_DRINK_RESTAURANT: "Dining",
  FOOD_AND_DRINK_FAST_FOOD: "Dining",
  FOOD_AND_DRINK_COFFEE: "Dining",
  RENT_AND_UTILITIES_RENT: "Housing",
  RENT_AND_UTILITIES_TELEPHONE: "Utilities",
  RENT_AND_UTILITIES_INTERNET_AND_CABLE: "Utilities",
  RENT_AND_UTILITIES_GAS_AND_ELECTRICITY: "Utilities",
  RENT_AND_UTILITIES_WATER: "Utilities",
  TRANSPORTATION_GAS: "Transport",
  TRANSPORTATION_PARKING: "Transport",
  TRANSPORTATION_PUBLIC_TRANSIT: "Transport",
  TRANSPORTATION_TAXIS_AND_RIDE_SHARES: "Transport",
  INCOME_WAGES: "Salary",
  INCOME_DIVIDENDS: "Other Income",
  INCOME_INTEREST_EARNED: "Other Income",
  GENERAL_MERCHANDISE_CLOTHING_AND_ACCESSORIES: "Shopping",
  GENERAL_MERCHANDISE_ELECTRONICS: "Shopping",
  GENERAL_MERCHANDISE_ONLINE_MARKETPLACES: "Shopping",
  ENTERTAINMENT_TV_AND_MOVIES: "Entertainment",
  ENTERTAINMENT_MUSIC_AND_AUDIO: "Entertainment",
  ENTERTAINMENT_VIDEO_GAMES: "Entertainment",
  PERSONAL_CARE_HAIR_AND_BEAUTY: "Health",
  PERSONAL_CARE_GYMS_AND_FITNESS_CENTERS: "Health",
  MEDICAL_PHARMACIES_AND_SUPPLEMENTS: "Health",
  MEDICAL_PRIMARY_CARE: "Health",
};

const FALLBACK_CATEGORY = "Other";

export function plaidCategoryToKin(
  primary: string | null | undefined,
  detailed: string | null | undefined
): string {
  if (detailed && DETAILED_OVERRIDES[detailed]) {
    return DETAILED_OVERRIDES[detailed];
  }
  if (primary && PRIMARY_TO_KIN[primary]) {
    return PRIMARY_TO_KIN[primary];
  }
  return FALLBACK_CATEGORY;
}
