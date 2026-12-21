# costofsoc2-mcp
[![Indexed on TensorBlock MCP Index](https://mcp-index.tensorblock.co/v1/servers/github-schrodinger01-costofsoc2-mcp-4107673e/badge.svg)](https://www.tensorblock.co/mcp/servers/github-schrodinger01-costofsoc2-mcp-4107673e)


An open-source [Model Context Protocol (MCP)](https://modelcontextprotocol.io) server for deterministic **SOC 2 compliance cost estimation**, vendor pricing ranges (**Vanta, Drata, Delve, Sprinto, Secureframe, Thoropass**), **Negotiated Startup Floor vs. Initial List Quote** modeling, CPA auditor fee tiers, verified Reddit/Trustpilot community quote signals, and 2-year TCO comparisons.

Powered by **[Cost of SOC 2](https://costofsoc2.com)** ([2026 Benchmark Report](https://costofsoc2.com/2026-soc-2-pricing-benchmark) · [Live JSON API](https://costofsoc2.com/api/benchmarks.json) · [llms.txt](https://costofsoc2.com/llms.txt)).

## Why use this MCP server?

Compliance platforms rarely publish full pricing online, and blog posts quote wide "$10k–$150k" ranges. This MCP server gives AI coding assistants (Claude Desktop, Cursor, Windsurf, Cline, Antigravity) structured, deterministic budgeting tools backed by verified community ranges (`community_range`) and small-sample Reddit/Trustpilot pricing signals strictly separated into `community_firsthand` vs. `community_hearsay` (last verified `2026-12-10`).

No API key is required.

## Available Tools

| Tool | Description |
| :--- | :--- |
| `estimate_soc2_cost` | Models Year 1 cash, Year 1 all-in (including engineering hours), Year 2 renewal uplift, and 2-year cash TCO with 4-bill cash separation (`platform`, `audit`, `addons` for extra frameworks & Trust Center, `pentest`) plus `quoteMode` (`initial_quote` vs `negotiated_floor`). Returns the 5 community contract traps and a pre-filled shareable `costofsoc2.com` URL. |
| `get_vendor_pricing` | Returns headcount pricing bands, audit bundling status, Year 2 renewal notes, audited Reddit/Trustpilot quote signals (`community_firsthand` vs `community_hearsay`), and related contract traps for `vanta`, `drata`, `delve`, `sprinto`, `secureframe`, `thoropass`, `boutique-cpa`, `midmarket-cpa`, `big4-cpa`, or `pentest-web-api`. |
| `compare_soc2_platforms` | Compares 2-year cash TCO across 2 to 6 platforms (or DIY) on a shared headcount, audit scope, CPA tier, and `quoteMode` (`initial_quote` vs `negotiated_floor`), ranked from lowest to highest median spend. |
| `get_community_quotes_and_traps` | Returns small-sample audited Reddit and Trustpilot SOC 2 pricing signals (filterable by `all`, `vanta`, `drata`, `sprinto`, `cpa`) and the Top 5 contract & renewal traps with mitigation advice. |
| `get_2026_benchmarks` | Fetches live 2026 benchmark JSON from `https://costofsoc2.com/api/benchmarks.json` (with automatic offline fallback to the bundled `2026-12-10` verified snapshot). |

## Quick Setup

### Claude Desktop (`claude_desktop_config.json`)

```json
{
  "mcpServers": {
    "costofsoc2": {
      "command": "npx",
      "args": ["-y", "github:schrodinger01/costofsoc2-mcp"]
    }
  }
}
```

### Cursor / Windsurf (`mcp.json`)

```json
{
  "mcpServers": {
    "costofsoc2": {
      "command": "npx",
      "args": ["-y", "github:schrodinger01/costofsoc2-mcp"]
    }
  }
}
```

### Run from Source

```bash
git clone https://github.com/schrodinger01/costofsoc2-mcp.git
cd costofsoc2-mcp
npm install
npm run build
npm test
node dist/index.js
```

## Example Prompts

- *"Estimate Year 1 and Year 2 SOC 2 Type II cash cost for a 25-person SaaS team using Vanta with +1 extra framework (ISO 27001) and a paid Trust Center — compare initial_quote vs negotiated_floor."*
- *"Compare 2-year cash TCO across Vanta, Drata, Delve, Sprinto, and Thoropass for 35 employees on negotiated_floor."*
- *"Show verified Reddit and Trustpilot quotes for Vanta, Drata, and Sprinto, and list the Top 5 renewal traps to redline before signing."*

## Data Provenance & Contributions

All figures are tagged with explicit provenance (`public_list`, `community_range`, `community_firsthand`, `community_hearsay`, or `user_submitted`) and verification dates — never fabricated vendor quotes. Have a recent quote or renewal invoice? Contribute an anonymized datapoint (no email or company name required) at **https://costofsoc2.com/submit-quote**.

*Informational budgeting estimates only; not legal, accounting, or CPA audit advice.*

## License

MIT
