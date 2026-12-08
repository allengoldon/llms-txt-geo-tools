#!/usr/bin/env python3
"""Zero-dependency static site generator for DevPulse GEO Tools (llms.txt, AI robots.txt, Schema JSON-LD)."""

from __future__ import annotations

import hashlib
import html
import json
import os
import shutil
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

PROJECT_ROOT = Path(__file__).resolve().parents[1]

SYNC_ROOT_FILES = (
    ".nojekyll",
    "index.html",
    "404.html",
    "sitemap.xml",
    "robots.txt",
    "llms.txt",
    "_headers",
    "manifest.webmanifest",
    "build-manifest.json",
)
SYNC_ROOT_DIRS = (
    "assets",
    "tools",
    "privacy",
    "about",
    "contact",
)


def rel_prefix(depth: int) -> str:
    return "./" if depth == 0 else "../" * depth


def rel_target(from_parts: list[str], to_parts: list[str]) -> str:
    from_dir = "/".join(from_parts) if from_parts else "."
    to_dir = "/".join(to_parts) if to_parts else "."
    rel = os.path.relpath(to_dir, from_dir)
    if rel == ".":
        return "./"
    return rel.rstrip("/") + "/"


def canonical_for(base_url: str, parts: list[str]) -> str:
    clean = base_url.rstrip("/")
    if not parts:
        return f"{clean}/"
    return f"{clean}/{'/'.join(parts)}/"


def write_text(path: Path, content: str) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(content, encoding="utf-8")


def render_ctas_section(ctas: list[dict[str, Any]]) -> str:
    cards: list[str] = []
    for item in ctas:
        cards.append(
            f"""      <article class="cta-card">
        <div>
          <span class="pill">{html.escape(item["badge"])}</span>
          <h3>{html.escape(item["title"])}</h3>
          <p>{html.escape(item["description"])}</p>
        </div>
        <a class="btn btn-primary" href="{html.escape(item["url"])}" target="_blank" rel="{html.escape(item["rel"])}">{html.escape(item["cta_label"])}</a>
      </article>"""
        )
    return (
        '  <section aria-label="AI Search &amp; GEO Automation Kits">\n'
        '    <h2 class="section-heading">Scale Your AI Search Audits &amp; Agency Delivery</h2>\n'
        '    <div class="grid-3">\n'
        + "\n".join(cards)
        + "\n    </div>\n  </section>"
    )


def render_sister_sites_section(sisters: list[dict[str, Any]]) -> str:
    cards: list[str] = []
    for site in sisters:
        cards.append(
            f"""      <article class="card">
        <span class="pill">Zero-Upload Suite</span>
        <h3>{html.escape(site["name"])}</h3>
        <p>{html.escape(site["summary"])}</p>
        <a class="btn btn-sm" href="{html.escape(site["url"])}" target="_blank" rel="noopener noreferrer">Open Suite →</a>
      </article>"""
        )
    return (
        '  <section aria-label="DevPulse Zero-Upload Web Suites">\n'
        '    <h2 class="section-heading">More Free Zero-Upload Browser Suites by DevPulse Labs</h2>\n'
        '    <div class="grid-3">\n'
        + "\n".join(cards)
        + "\n    </div>\n  </section>"
    )


def render_shell(
    *,
    cfg: dict[str, Any],
    current_parts: list[str],
    body_attr: str,
    title: str,
    description: str,
    canonical_url: str,
    json_ld_blocks: list[dict[str, Any]],
    body_html: str,
    include_app_scripts: bool = True,
) -> str:
    site = cfg["site"]
    depth = len(current_parts)
    root_rel = rel_prefix(depth)

    home_href = rel_target(current_parts, [])
    llms_href = rel_target(current_parts, ["tools", "llms-txt-generator"])
    robots_href = rel_target(current_parts, ["tools", "ai-robots-txt-builder"])
    schema_href = rel_target(current_parts, ["tools", "schema-jsonld-generator"])
    about_href = rel_target(current_parts, ["about"])
    privacy_href = rel_target(current_parts, ["privacy"])
    contact_href = rel_target(current_parts, ["contact"])

    def active_cls(target: list[str]) -> str:
        return ' class="active"' if current_parts == target else ""

    ld_tags = "\n".join(
        f'  <script type="application/ld+json">{json.dumps(block, ensure_ascii=False)}</script>'
        for block in json_ld_blocks
    )

    scripts_block = ""
    if include_app_scripts:
        scripts_block = (
            f'  <script src="{root_rel}assets/geo-core.js" defer></script>\n'
            f'  <script src="{root_rel}assets/app.js" defer></script>\n'
        )

    return f"""<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta http-equiv="Content-Security-Policy" content="{html.escape(site['csp'])}">
  <title>{html.escape(title)}</title>
  <meta name="description" content="{html.escape(description)}">
  <meta name="robots" content="index, follow">
  <link rel="canonical" href="{html.escape(canonical_url)}">
  <link rel="icon" type="image/svg+xml" href="{root_rel}assets/icon.svg">
  <link rel="manifest" href="{root_rel}manifest.webmanifest">
  <link rel="stylesheet" href="{root_rel}assets/styles.css">
{ld_tags}
</head>
<body data-tool-page="{html.escape(body_attr)}">
  <header class="topbar">
    <div class="container topbar-inner">
      <a href="{html.escape(home_href)}" class="brand">
        <span>{html.escape(site["name"])}</span>
        <span class="brand-badge">CSP ZERO-UPLOAD</span>
      </a>
      <nav class="nav-links" aria-label="Primary navigation">
        <a href="{html.escape(home_href)}"{active_cls([])}>All GEO Tools</a>
        <a href="{html.escape(llms_href)}"{active_cls(["tools", "llms-txt-generator"])}>llms.txt</a>
        <a href="{html.escape(robots_href)}"{active_cls(["tools", "ai-robots-txt-builder"])}>AI robots.txt</a>
        <a href="{html.escape(schema_href)}"{active_cls(["tools", "schema-jsonld-generator"])}>Schema JSON-LD</a>
        <a href="{html.escape(about_href)}"{active_cls(["about"])}>GEO Guide</a>
        <a href="{html.escape(privacy_href)}"{active_cls(["privacy"])}>Privacy</a>
        <a href="{html.escape(contact_href)}"{active_cls(["contact"])}>Kits &amp; MCP</a>
        <button type="button" id="geo-theme-toggle" class="btn btn-sm" aria-label="Toggle color theme">Theme</button>
      </nav>
    </div>
  </header>

  <main class="container">
{body_html}
  </main>

  <footer class="site-footer">
    <div class="container footer-grid">
      <div>
        <strong>{html.escape(site["name"])}</strong> — 100% browser-side execution enforced by <code>default-src 'none'; connect-src 'none'</code> CSP.
      </div>
      <div class="nav-links">
        <a href="{html.escape(home_href)}">Home</a>
        <a href="{html.escape(about_href)}">GEO Guide</a>
        <a href="{html.escape(privacy_href)}">Privacy</a>
        <a href="{html.escape(contact_href)}">Tools &amp; Kits</a>
        <a href="{root_rel}llms.txt">llms.txt</a>
        <a href="{root_rel}sitemap.xml">sitemap.xml</a>
      </div>
    </div>
  </footer>
{scripts_block}</body>
</html>
"""


def build_home_body(cfg: dict[str, Any]) -> str:
    tools = cfg["tools"]
    ctas_html = render_ctas_section(cfg["monetization_ctas"])
    sisters_html = render_sister_sites_section(cfg["sister_sites"])

    tool_cards: list[str] = []
    for t in tools:
        tool_cards.append(
            f"""      <article class="card">
        <span class="pill">{html.escape(t["badge"])}</span>
        <h3>{html.escape(t["title"])}</h3>
        <p>{html.escape(t["summary"])}</p>
        <a class="btn btn-sm btn-primary" href="tools/{html.escape(t['slug'])}/">Open Dedicated Tool →</a>
      </article>"""
        )

    return f"""  <section class="hero">
    <h1>AI Search (llms.txt), 14-Bot robots.txt &amp; Schema.org JSON-LD Workbench</h1>
    <p>Make your website readable and citable by ChatGPT Search, Perplexity, Claude, and Google AI Overviews—without leaking drafts, sitemaps, or client configs to third-party servers. Built to llmstxt.org and Schema.org standards.</p>
    <div class="privacy-banner">
      <span><strong>Zero-Upload Architectural Guarantee:</strong> Strict <code>default-src 'none'; connect-src 'none'</code> CSP with zero external CDNs or telemetry. Everything runs locally in browser memory.</span>
      <a href="privacy/" class="btn btn-sm">Inspect Privacy &amp; CSP</a>
    </div>
  </section>

  <section aria-label="Interactive GEO Workbench">
    <div class="suite-tabs" role="tablist">
      <button type="button" class="suite-tab active" role="tab" aria-selected="true" data-geo-tab="llms">1. llms.txt &amp; llms-full.txt Studio</button>
      <button type="button" class="suite-tab" role="tab" aria-selected="false" data-geo-tab="robots">2. 14 AI Bots robots.txt &amp; Diff</button>
      <button type="button" class="suite-tab" role="tab" aria-selected="false" data-geo-tab="schema">3. Schema.org JSON-LD Validator</button>
    </div>
    <div id="geo-hub-mount"></div>
  </section>

  <section aria-label="Dedicated GEO Tool Suites">
    <h2 class="section-heading">3 Specialized AI Search Readiness Tools</h2>
    <div class="grid-3">
{chr(10).join(tool_cards)}
    </div>
  </section>

{ctas_html}

  <section class="card" aria-label="Frequently Asked Questions">
    <h2 class="pane-title">AI Search (GEO) Technical FAQ</h2>
    <h3>What is the difference between OAI-SearchBot, ChatGPT-User, and GPTBot?</h3>
    <p><code>OAI-SearchBot</code> indexes pages for ChatGPT Search citations, <code>ChatGPT-User</code> fetches pages on demand when a user asks about a link, and <code>GPTBot</code> crawls content for foundation model training. Blocking <code>GPTBot</code> while allowing <code>OAI-SearchBot</code> and <code>ChatGPT-User</code> preserves AI search traffic while opting out of training.</p>
    <h3>Why does my /llms.txt fail with a Soft-404 on SPAs?</h3>
    <p>Single-page apps (React, Vite, Next.js, Vue) often rewrite unknown routes to <code>index.html</code> with HTTP 200. LLM crawlers receive HTML (<code>&lt;!DOCTYPE html&gt;</code>) instead of plain Markdown. Place <code>llms.txt</code> in your static public folder, add <code>.nojekyll</code> on GitHub Pages, and verify it with our Soft-404 detector above.</p>
  </section>

{sisters_html}"""


def build_tool_page_body(cfg: dict[str, Any], tool: dict[str, Any]) -> str:
    ctas_html = render_ctas_section(cfg["monetization_ctas"])
    sisters_html = render_sister_sites_section(cfg["sister_sites"])
    privacy_rel = rel_target(["tools", tool["slug"]], ["privacy"])
    other_links: list[str] = []
    for other in cfg["tools"]:
        if other["slug"] == tool["slug"]:
            continue
        href = rel_target(["tools", tool["slug"]], ["tools", other["slug"]])
        other_links.append(
            f'<a class="btn btn-sm" href="{html.escape(href)}">{html.escape(other["short_title"])} →</a>'
        )

    return f"""  <section class="hero">
    <span class="pill">{html.escape(tool["badge"])}</span>
    <h1>{html.escape(tool["title"])}</h1>
    <p>{html.escape(tool["description"])}</p>
    <div class="privacy-banner">
      <span><strong>100% Client-Side Execution:</strong> Enforced by <code>default-src 'none'; connect-src 'none'</code> CSP. Zero external CDN scripts.</span>
      <div class="btn-group">
        <a href="{html.escape(privacy_rel)}" class="btn btn-sm">CSP Guarantee</a>
        {" ".join(other_links)}
      </div>
    </div>
  </section>

  <section aria-label="Interactive Tool">
    <div id="geo-tool-mount"></div>
  </section>

{ctas_html}

{sisters_html}"""


def build_info_pages(cfg: dict[str, Any]) -> dict[str, dict[str, Any]]:
    ctas_html = render_ctas_section(cfg["monetization_ctas"])
    sisters_html = render_sister_sites_section(cfg["sister_sites"])
    site = cfg["site"]

    privacy_body = f"""  <section class="hero">
    <h1>Zero-Upload Privacy &amp; CSP Architecture</h1>
    <p>Every generator, validator, and diff comparator in {html.escape(site["name"])} runs strictly inside your browser's JavaScript runtime.</p>
  </section>
  <section class="card">
    <h2>Technical Guarantees</h2>
    <ul>
      <li><strong>Strict Content Security Policy:</strong> Every page ships with <code>{html.escape(site["csp"])}</code>, blocking outbound <code>fetch()</code>, <code>XMLHttpRequest</code>, beacons, and WebSockets at the browser engine level.</li>
      <li><strong>Zero External CDNs:</strong> No third-party fonts, analytics tags, or remote JS libraries are loaded.</li>
      <li><strong>Local Memory Only:</strong> Your domain maps, unreleased URLs, robots.txt policies, and JSON-LD payloads stay in memory and are exported locally via Browser Blob downloads.</li>
    </ul>
  </section>
{ctas_html}"""

    about_body = f"""  <section class="hero">
    <h1>GEO &amp; AI Search Readiness Methodology</h1>
    <p>How modern websites prepare for ChatGPT Search, Perplexity, Claude, and Google AI Overviews using deterministic standards.</p>
  </section>
  <section class="card">
    <h2>Three Pillars of AI Search Readiness</h2>
    <ol>
      <li><strong>Concise Markdown Index (<code>/llms.txt</code> &amp; <code>/llms-full.txt</code>):</strong> Per <code>llmstxt.org</code>, give LLMs a clean H1 title, blockquote summary, and curated H2 link sections without noisy navigation bars—and verify no SPA Soft-404 HTML is served.</li>
      <li><strong>Granular 14-Bot <code>robots.txt</code> Governance:</strong> Separate real-time AI search indexing (<code>OAI-SearchBot</code>, <code>ChatGPT-User</code>, <code>PerplexityBot</code>, <code>Claude-SearchBot</code>) from bulk model training bots (<code>GPTBot</code>, <code>ClaudeBot</code>, <code>Google-Extended</code>, <code>Bytespider</code>, <code>CCBot</code>).</li>
      <li><strong>Verified Schema.org JSON-LD:</strong> Pair <code>Organization</code>, <code>SoftwareApplication</code>, and <code>FAQPage</code> structured data so retrieval pipelines extract authoritative facts, pricing, and entity links.</li>
    </ol>
  </section>
{ctas_html}
{sisters_html}"""

    contact_body = f"""  <section class="hero">
    <h1>Automation Kits, Hosted MCP &amp; Sister Suites</h1>
    <p>Need automated multi-domain audits in CI/Claude Desktop or client-ready GEO agency templates? Explore our live DevPulse Labs releases below.</p>
  </section>
{ctas_html}
{sisters_html}"""

    return {
        "privacy": {
            "title": f"Privacy & Zero-Upload CSP Guarantee — {site['name']}",
            "description": "Learn how DevPulse GEO Tools enforces zero server uploads using strict default-src 'none' and connect-src 'none' Content Security Policy.",
            "body": privacy_body,
        },
        "about": {
            "title": f"GEO & AI Search Readiness Guide — {site['name']}",
            "description": "Technical methodology for llmstxt.org, 14 AI crawler robots.txt policies, Soft-404 prevention, and Schema.org JSON-LD structured data.",
            "body": about_body,
        },
        "contact": {
            "title": f"AI GEO Agency Kits, MCP Server & Sister Suites — {site['name']}",
            "description": "Official DevPulse Labs kits and tools: AI Search GEO/SEO Agency Kit, AI Site Readiness Auditor MCP, Web Table Clipper Pro, and zero-upload sister suites.",
            "body": contact_body,
        },
    }


def build_site(project_root: Path = PROJECT_ROOT) -> dict[str, Any]:
    cfg = json.loads((project_root / "config" / "site_config.json").read_text(encoding="utf-8"))
    site = cfg["site"]
    base_url = site["base_url"].rstrip("/")
    dist = project_root / "dist"
    if dist.exists():
        shutil.rmtree(dist)
    dist.mkdir(parents=True, exist_ok=True)

    # Copy local assets (no external CDNs)
    write_text(dist / "assets" / "styles.css", (project_root / "src" / "css" / "styles.css").read_text(encoding="utf-8"))
    write_text(dist / "assets" / "geo-core.js", (project_root / "src" / "js" / "geo-core.js").read_text(encoding="utf-8"))
    write_text(dist / "assets" / "app.js", (project_root / "src" / "js" / "app.js").read_text(encoding="utf-8"))
    write_text(dist / "assets" / "icon.svg", (project_root / "src" / "assets" / "icon.svg").read_text(encoding="utf-8"))

    # .nojekyll + _headers + manifest.webmanifest (relative start_url for subpath hosting)
    write_text(dist / ".nojekyll", "")
    headers_content = (
        "/*\n"
        "  X-Frame-Options: DENY\n"
        "  X-Content-Type-Options: nosniff\n"
        "  Referrer-Policy: strict-origin-when-cross-origin\n"
        "  Permissions-Policy: camera=(), microphone=(), geolocation=(), interest-cohort=()\n"
        f"  Content-Security-Policy: {site['csp']}; frame-ancestors 'none'\n\n"
        "/assets/*\n"
        "  Cache-Control: public, max-age=31536000, immutable\n"
    )
    write_text(dist / "_headers", headers_content)

    manifest = {
        "name": site["name"],
        "short_name": site["short_name"],
        "description": site["tagline"],
        "start_url": "./index.html",
        "display": "standalone",
        "background_color": "#f8fafc",
        "theme_color": "#0f766e",
        "icons": [
            {
                "src": "./assets/icon.svg",
                "sizes": "any",
                "type": "image/svg+xml",
            }
        ],
    }
    write_text(dist / "manifest.webmanifest", json.dumps(manifest, indent=2) + "\n")

    sitemap_urls: list[str] = []

    # 1. Home Page
    home_canonical = canonical_for(base_url, [])
    home_ld = [
        {
            "@context": "https://schema.org",
            "@type": "WebSite",
            "name": site["name"],
            "url": home_canonical,
            "description": site["tagline"],
        },
        {
            "@context": "https://schema.org",
            "@type": "SoftwareApplication",
            "name": site["name"],
            "applicationCategory": "DeveloperApplication",
            "operatingSystem": "Web",
            "url": home_canonical,
            "offers": {"@type": "Offer", "price": "0", "priceCurrency": "USD"},
            "description": site["tagline"],
        },
        {
            "@context": "https://schema.org",
            "@type": "FAQPage",
            "mainEntity": [
                {
                    "@type": "Question",
                    "name": "What is the difference between OAI-SearchBot, ChatGPT-User, and GPTBot?",
                    "acceptedAnswer": {
                        "@type": "Answer",
                        "text": "OAI-SearchBot indexes pages for ChatGPT Search citations, ChatGPT-User fetches pages on demand for users, and GPTBot crawls content for OpenAI model training.",
                    },
                },
                {
                    "@type": "Question",
                    "name": "Why does my /llms.txt fail with a Soft-404 on SPAs?",
                    "acceptedAnswer": {
                        "@type": "Answer",
                        "text": "SPA rewrite rules often return index.html with HTTP 200 instead of plain Markdown. Serve static llms.txt files directly and include .nojekyll on GitHub Pages.",
                    },
                },
            ],
        },
    ]
    write_text(
        dist / "index.html",
        render_shell(
            cfg=cfg,
            current_parts=[],
            body_attr="hub",
            title=f"{site['name']} — llms.txt, 14 AI Bots robots.txt & Schema.org JSON-LD Suite",
            description="Free zero-upload GEO & AI SEO workbench: llmstxt.org llms.txt & llms-full.txt generator with Soft-404 validator, 14 AI crawler robots.txt diff builder, and Schema.org JSON-LD validator.",
            canonical_url=home_canonical,
            json_ld_blocks=home_ld,
            body_html=build_home_body(cfg),
        ),
    )
    sitemap_urls.append(home_canonical)

    # 2. Dedicated Tool Pages (3 tools)
    for tool in cfg["tools"]:
        parts = ["tools", tool["slug"]]
        canon = canonical_for(base_url, parts)
        tool_ld = [
            {
                "@context": "https://schema.org",
                "@type": "SoftwareApplication",
                "name": tool["title"],
                "applicationCategory": "DeveloperApplication",
                "operatingSystem": "Web",
                "url": canon,
                "offers": {"@type": "Offer", "price": "0", "priceCurrency": "USD"},
                "description": tool["description"],
            },
            {
                "@context": "https://schema.org",
                "@type": "Organization",
                "name": site["author"],
                "url": site["repo_url"],
                "sameAs": [site["repo_url"], "https://apify.com/devpulse_labs"],
            },
        ]
        write_text(
            dist / "tools" / tool["slug"] / "index.html",
            render_shell(
                cfg=cfg,
                current_parts=parts,
                body_attr=tool["tab_id"],
                title=f"{tool['seo_title']} — {site['name']}",
                description=tool["description"],
                canonical_url=canon,
                json_ld_blocks=tool_ld,
                body_html=build_tool_page_body(cfg, tool),
            ),
        )
        sitemap_urls.append(canon)

    # 3. Info Pages (privacy, about, contact)
    info_pages = build_info_pages(cfg)
    for slug, pdata in info_pages.items():
        parts = [slug]
        canon = canonical_for(base_url, parts)
        info_ld = [
            {
                "@context": "https://schema.org",
                "@type": "WebPage",
                "name": pdata["title"],
                "url": canon,
                "description": pdata["description"],
            }
        ]
        write_text(
            dist / slug / "index.html",
            render_shell(
                cfg=cfg,
                current_parts=parts,
                body_attr="info",
                title=pdata["title"],
                description=pdata["description"],
                canonical_url=canon,
                json_ld_blocks=info_ld,
                body_html=pdata["body"],
            ),
        )
        sitemap_urls.append(canon)

    # 4. 404.html (strictly relative links for subpath hosting)
    not_found_body = """  <section class="hero">
    <h1>404 — Page Not Found</h1>
    <p>The requested GEO tool route does not exist. Return to the main workbench or open one of the 3 specialized tools below.</p>
    <div class="btn-group">
      <a class="btn btn-primary" href="./">Return to GEO Workbench</a>
      <a class="btn" href="tools/llms-txt-generator/">llms.txt Studio</a>
      <a class="btn" href="tools/ai-robots-txt-builder/">AI robots.txt Builder</a>
      <a class="btn" href="tools/schema-jsonld-generator/">Schema JSON-LD</a>
    </div>
  </section>"""
    write_text(
        dist / "404.html",
        render_shell(
            cfg=cfg,
            current_parts=[],
            body_attr="404",
            title=f"Page Not Found — {site['name']}",
            description="Page not found on DevPulse GEO Tools. Navigate back to our zero-upload llms.txt, robots.txt, and JSON-LD tools.",
            canonical_url=home_canonical,
            json_ld_blocks=[],
            body_html=not_found_body,
        ),
    )

    # 5. sitemap.xml, robots.txt, llms.txt
    sitemap_entries = "\n".join(f"  <url><loc>{html.escape(u)}</loc></url>" for u in sitemap_urls)
    write_text(
        dist / "sitemap.xml",
        '<?xml version="1.0" encoding="UTF-8"?>\n'
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
        f"{sitemap_entries}\n"
        "</urlset>\n",
    )

    robots_content = (
        f"# {site['name']} — AI Search & Crawler Policy\n"
        f"# LLMs index: {base_url}/llms.txt\n\n"
        "User-agent: *\n"
        "Allow: /\n\n"
        "User-agent: OAI-SearchBot\n"
        "Allow: /\n\n"
        "User-agent: ChatGPT-User\n"
        "Allow: /\n\n"
        "User-agent: PerplexityBot\n"
        "Allow: /\n\n"
        "User-agent: Claude-SearchBot\n"
        "Allow: /\n\n"
        f"Sitemap: {base_url}/sitemap.xml\n"
    )
    write_text(dist / "robots.txt", robots_content)

    llms_content = (
        f"# {site['name']}\n\n"
        f"> {site['tagline']}. 100% browser-side execution with strict default-src 'none'; connect-src 'none' CSP.\n\n"
        "## Interactive Tools\n\n"
        f"- [llms.txt & llms-full.txt Generator + Soft-404 Validator]({base_url}/tools/llms-txt-generator/): Build llmstxt.org Markdown manifests and detect HTML SPA Soft-404 fallbacks.\n"
        f"- [14 AI Crawlers robots.txt Builder & Diff]({base_url}/tools/ai-robots-txt-builder/): Configure OAI-SearchBot, ChatGPT-User, ClaudeBot, PerplexityBot, GPTBot, Google-Extended and 8 other AI bots with live diff.\n"
        f"- [Schema.org JSON-LD Generator & Validator]({base_url}/tools/schema-jsonld-generator/): Author and validate SoftwareApplication, FAQPage, and Organization JSON-LD.\n\n"
        "## Automation & Documentation\n\n"
        f"- [GEO Methodology Guide]({base_url}/about/): Technical guide to AI search readiness.\n"
        f"- [Zero-Upload Privacy & CSP]({base_url}/privacy/): Browser-enforced connect-src 'none' details.\n"
        f"- [AI Site Readiness Auditor MCP](https://apify.com/devpulse_labs/ai-site-seo-llms-audit-mcp): Automated batch auditing via Apify MCP.\n"
    )
    write_text(dist / "llms.txt", llms_content)

    # 6. build-manifest.json
    file_hashes: dict[str, str] = {}
    for file_path in sorted(dist.rglob("*")):
        if file_path.is_file():
            rel = str(file_path.relative_to(dist)).replace("\\", "/")
            file_hashes[rel] = hashlib.sha256(file_path.read_bytes()).hexdigest()

    html_count = len(list(dist.rglob("*.html")))
    build_manifest = {
        "name": site["name"],
        "base_url": base_url,
        "built_at": datetime.now(timezone.utc).isoformat(),
        "page_count": html_count,
        "file_count": len(file_hashes),
        "files": file_hashes,
    }
    write_text(dist / "build-manifest.json", json.dumps(build_manifest, indent=2) + "\n")
    return build_manifest


def sync_dist_to_root(project_root: Path = PROJECT_ROOT) -> list[str]:
    dist = project_root / "dist"
    synced: list[str] = []
    for fname in SYNC_ROOT_FILES:
        src = dist / fname
        if src.is_file():
            shutil.copy2(src, project_root / fname)
            synced.append(fname)
    for dname in SYNC_ROOT_DIRS:
        src_dir = dist / dname
        dst_dir = project_root / dname
        if dst_dir.exists():
            shutil.rmtree(dst_dir)
        if src_dir.is_dir():
            shutil.copytree(src_dir, dst_dir)
            synced.append(dname)
    return synced


def main() -> int:
    info = build_site(PROJECT_ROOT)
    synced = sync_dist_to_root(PROJECT_ROOT)
    print(f"Built {info['page_count']} HTML pages ({info['file_count']} files); synced {len(synced)} entries to root.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
