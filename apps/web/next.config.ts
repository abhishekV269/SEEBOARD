// Purpose: Next.js configuration for SEEBOARD web application.
// TODO(slice-8): Add next-intl or i18n configuration if needed.

import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  transpilePackages: ["@seeboard/ui", "@seeboard/tokens"],
};

export default nextConfig;
