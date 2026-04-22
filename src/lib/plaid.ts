import { Configuration, PlaidApi, PlaidEnvironments } from "plaid";

let cached: PlaidApi | null = null;

export function getPlaid(): PlaidApi {
  if (cached) return cached;
  const env = (process.env.PLAID_ENV ?? "sandbox") as keyof typeof PlaidEnvironments;
  const config = new Configuration({
    basePath: PlaidEnvironments[env],
    baseOptions: {
      headers: {
        "PLAID-CLIENT-ID": process.env.PLAID_CLIENT_ID,
        "PLAID-SECRET": process.env.PLAID_SECRET,
        "Plaid-Version": "2020-09-14",
      },
    },
  });
  cached = new PlaidApi(config);
  return cached;
}

export const PLAID_CLIENT_NAME = "Kin";
export const PLAID_LANGUAGE = "en";
export const PLAID_COUNTRY_CODES: ("US" | "CA" | "GB")[] = ["US"];
