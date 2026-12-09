#!/usr/bin/env node
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { createCostOfSoc2Server } from "./server.js";

async function main() {
  const server = createCostOfSoc2Server();
  const transport = new StdioServerTransport();
  await server.connect(transport);
}

main().catch((error) => {
  console.error("costofsoc2-mcp failed to start:", error);
  process.exit(1);
});
