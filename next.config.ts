import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Las instrucciones para agentes están en CLAUDE.md: sin AGENTS.md generado.
  agentRules: false,
  experimental: { agentUpgrade: false },
};

export default nextConfig;
