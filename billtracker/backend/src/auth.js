// Single-user app: the iOS client authenticates with a shared API key rather
// than full user accounts. Swap this for real auth before adding more users.
export function requireApiKey(req, res, next) {
  const key = req.header("x-api-key");
  if (!key || key !== process.env.APP_API_KEY) {
    return res.status(401).json({ error: "unauthorized" });
  }
  next();
}
