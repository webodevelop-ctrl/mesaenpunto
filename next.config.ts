import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Las instrucciones para agentes están en CLAUDE.md: sin AGENTS.md generado.
  agentRules: false,
  experimental: { agentUpgrade: false },
  // Solo la imagen de Docker usa el servidor autónomo; `npm start` no lo admite.
  output: process.env.NEXT_OUTPUT === "standalone" ? "standalone" : undefined,
};

export default nextConfig;
