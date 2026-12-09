export function getSiteUrl(): string | undefined {
  const configuredSiteUrl = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  const vercelHost =
    process.env.VERCEL_PROJECT_PRODUCTION_URL?.trim() ||
    process.env.VERCEL_URL?.trim();

  return (
    configuredSiteUrl ||
    (vercelHost ? `https://${vercelHost}` : undefined)
  );
}
