# DevPulse GEO Tools (`llms.txt`, AI Crawler `robots.txt` & Schema.org JSON-LD)

Live tool suite: **https://allengoldon.github.io/llms-txt-geo-tools/**

A 100% client-side, zero-upload AI Search Readiness (GEO / Technical SEO) workbench enforced by `Content-Security-Policy: default-src 'none'; connect-src 'none'` and zero external CDNs.

## Included Interactive Tools

1. **`llms.txt` & `llms-full.txt` Studio + Soft-404 Validator** (`tools/llms-txt-generator/`)
   - Generates `llmstxt.org`-compliant `llms.txt` and `llms-full.txt` Markdown files with `## Optional` filtering and token estimates.
   - Detects SPA HTML Soft-404 traps (`<!DOCTYPE html>`, `<div id="root">`, rewrite fallbacks) and Markdown grammar issues.
2. **14 AI Crawlers `robots.txt` Policy Builder & Diff Comparator** (`tools/ai-robots-txt-builder/`)
   - Granular `Allow` / `Disallow` / custom path controls across 14 AI crawlers (`OAI-SearchBot`, `ChatGPT-User`, `GPTBot`, `ClaudeBot`, `Claude-SearchBot`, `Claude-User`, `PerplexityBot`, `Perplexity-User`, `Google-Extended`, `Applebot-Extended`, `Meta-ExternalAgent`, `Amazonbot`, `Bytespider`, `CCBot`).
   - One-click presets (`GEO Optimal`, `Allow All 14`, `Block All 14`, `Docs-Only AI Search`) plus live line-by-line diff and 14-bot before/after policy comparison.
3. **Schema.org JSON-LD Generator & Validator** (`tools/schema-jsonld-generator/`)
   - Generates and validates `SoftwareApplication`, `FAQPage`, `Organization`, and combined `@graph` JSON-LD bundles.

## Automation & Agency Resources

- **AI Search GEO/SEO Agency Delivery Kit ($29/$59)**: https://havsoul.gumroad.com/l/ai-geo-audit-agency-kit
- **AI Site Readiness (llms.txt) & SEO Auditor MCP (Apify)**: https://apify.com/devpulse_labs/ai-site-seo-llms-audit-mcp
- **Web Table & Docs Clipper Pro ($19/$49)**: https://havsoul.gumroad.com/l/web-table-docs-clipper-pro

## Local Build & Verification

```bash
python3 -B scripts/build_site.py
python3 -B -m unittest discover -s tests -v
```
