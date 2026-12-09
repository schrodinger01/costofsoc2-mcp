# costofsoc2-mcp

An open-source [Model Context Protocol (MCP)](https://modelcontextprotocol.io) server for deterministic **SOC 2 compliance cost estimation**, vendor pricing ranges (**Vanta, Drata, Delve, Sprinto, Secureframe, Thoropass**), CPA auditor fee tiers, and 2-year TCO comparisons.

Powered by **[Cost of SOC 2](https://costofsoc2.com)** ([2026 Benchmark Report](https://costofsoc2.com/2026-soc-2-pricing-benchmark) · [Live JSON API](https://costofsoc2.com/api/benchmarks.json) · [llms.txt](https://costofsoc2.com/llms.txt)).

## Why use this MCP server?

Compliance platforms rarely publish full pricing online, and blog posts quote wide "$10k–$150k" ranges. This MCP server gives AI coding assistants (Claude Desktop, Cursor, Windsurf, Cline, Antigravity) structured, deterministic budgeting tools backed by verified community and procurement ranges (`community_range`) with explicit verification dates.

No API key is required.

## Available Tools

| Tool | Description |
| :--- | :--- |
| `estimate_soc2_cost` | Models Year 1 cash, Year 1 all-in (including engineering hours), Year 2 renewal uplift, and 2-year cash TCO by headcount (1–200), audit scope (`type1`, `type2`, `type1_then_type2`), observation window (3/6/12 mo), platform or DIY, CPA tier, pentest, and cyber insurance. Returns a pre-filled shareable `costofsoc2.com` URL. |
| `get_vendor_pricing` | Returns headcount pricing bands, audit bundling status, and Year 2 renewal notes for `vanta`, `drata`, `delve`, `sprinto`, `secureframe`, `thoropass`, `boutique-cpa`, `midmarket-cpa`, `big4-cpa`, or `pentest-web-api`. |
| `compare_soc2_platforms` | Compares 2-year cash TCO across 2 to 6 platforms (or DIY) on a shared headcount and audit scenario, ranked from lowest to highest median spend. |
| `get_2026_benchmarks` | Fetches live 2026 benchmark JSON from `https://costofsoc2.com/api/benchmarks.json` (with automatic offline fallback to the bundled verified snapshot). |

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

- *"Estimate Year 1 and Year 2 SOC 2 Type II cash cost for a 25-person SaaS team using Vanta, a boutique CPA, and an annual pentest."*
- *"Compare 2-year cash TCO across Vanta, Drata, Delve, Sprinto, and Thoropass for 35 employees."*
- *"What does Drata pricing look like by headcount band, and what Year 2 renewal uplift should we plan for?"*

## Data Provenance & Contributions

All figures are tagged with explicit provenance (`public_list`, `community_range`, or `user_submitted`) and verification dates — never fabricated vendor quotes. Have a recent quote or renewal invoice? Contribute an anonymized datapoint (no email or company name required) at **https://costofsoc2.com/submit-quote**.

*Informational budgeting estimates only; not legal, accounting, or CPA audit advice.*

## License

MIT
