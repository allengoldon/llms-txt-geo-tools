(function (globalScope) {
  "use strict";

  // ---------------------------------------------------------------------------
  // 14 Major AI Crawlers Registry
  // ---------------------------------------------------------------------------
  var AI_CRAWLERS = [
    {
      id: "OAI-SearchBot",
      vendor: "OpenAI",
      role: "search",
      roleLabel: "AI Search Indexing",
      description: "Indexes web pages for ChatGPT Search citations and link cards (does not train models)."
    },
    {
      id: "ChatGPT-User",
      vendor: "OpenAI",
      role: "user_fetch",
      roleLabel: "User-Triggered Fetch",
      description: "Fetches live pages on behalf of ChatGPT users clicking or asking about specific URLs."
    },
    {
      id: "GPTBot",
      vendor: "OpenAI",
      role: "training",
      roleLabel: "Model Training",
      description: "Crawls public web content for OpenAI foundation model training corpora."
    },
    {
      id: "ClaudeBot",
      vendor: "Anthropic",
      role: "training",
      roleLabel: "Model Training",
      description: "Anthropic web crawler used to collect training data for Claude models."
    },
    {
      id: "Claude-SearchBot",
      vendor: "Anthropic",
      role: "search",
      roleLabel: "AI Search Indexing",
      description: "Indexes sites for Claude web search relevance and source discovery."
    },
    {
      id: "Claude-User",
      vendor: "Anthropic",
      role: "user_fetch",
      roleLabel: "User-Triggered Fetch",
      description: "Fetches pages in real time when a Claude user requests analysis of a URL."
    },
    {
      id: "PerplexityBot",
      vendor: "Perplexity AI",
      role: "search",
      roleLabel: "AI Search Indexing",
      description: "Discovers and indexes web pages for Perplexity answer engine citations."
    },
    {
      id: "Perplexity-User",
      vendor: "Perplexity AI",
      role: "user_fetch",
      roleLabel: "User-Triggered Fetch",
      description: "On-demand fetch triggered when a Perplexity user inspects or cites a URL."
    },
    {
      id: "Google-Extended",
      vendor: "Google",
      role: "training",
      roleLabel: "Model Training / Grounding",
      description: "Controls whether site content can be used for Gemini & Vertex AI grounding/training."
    },
    {
      id: "Applebot-Extended",
      vendor: "Apple",
      role: "training",
      roleLabel: "Model Training",
      description: "Controls opt-out from Apple Intelligence foundation model training."
    },
    {
      id: "Meta-ExternalAgent",
      vendor: "Meta",
      role: "training",
      roleLabel: "Model Training & Assistant",
      description: "Crawls web pages for Meta AI model training and assistant retrieval."
    },
    {
      id: "Amazonbot",
      vendor: "Amazon",
      role: "training",
      roleLabel: "AI & Alexa Indexing",
      description: "Amazon web crawler powering Alexa answers, Rufus, and Amazon AI services."
    },
    {
      id: "Bytespider",
      vendor: "ByteDance",
      role: "training",
      roleLabel: "Model Training",
      description: "ByteDance high-volume crawler collecting web text for LLM training."
    },
    {
      id: "CCBot",
      vendor: "Common Crawl",
      role: "training",
      roleLabel: "Open Training Corpus",
      description: "Builds public web snapshots widely ingested into open-weights LLM pretraining sets."
    }
  ];

  function trimStr(val) {
    return typeof val === "string" ? val.trim() : "";
  }

  function isHttpUrl(url) {
    return /^https?:\/\/[^\s/$.?#].[^\s]*$/i.test(trimStr(url));
  }

  function splitLines(text) {
    return String(text || "").replace(/\r\n/g, "\n").replace(/\r/g, "\n").split("\n");
  }

  function estimateTokens(text) {
    var s = String(text || "");
    if (!s.length) return 0;
    return Math.ceil(s.length / 4);
  }

  // ---------------------------------------------------------------------------
  // Module 1: llms.txt & llms-full.txt Generator + Spec & Soft-404 Validator
  // ---------------------------------------------------------------------------
  function generateLlmsTxt(config) {
    var cfg = config || {};
    var siteName = trimStr(cfg.siteName) || "Your Product or Brand";
    var summary = trimStr(cfg.summary);
    var intro = trimStr(cfg.intro);
    var sections = Array.isArray(cfg.sections) ? cfg.sections : [];

    var lines = ["# " + siteName];
    if (summary) {
      lines.push("");
      var summaryLines = splitLines(summary).map(function (l) {
        var clean = l.replace(/^>\s*/, "").trim();
        return clean ? "> " + clean : ">";
      });
      lines.push(summaryLines.join("\n"));
    }
    if (intro) {
      lines.push("");
      lines.push(intro);
    }

    for (var i = 0; i < sections.length; i++) {
      var sec = sections[i] || {};
      var heading = sec.optional ? "Optional" : (trimStr(sec.heading) || "Documentation");
      var links = Array.isArray(sec.links) ? sec.links : [];
      if (!links.length) continue;

      lines.push("");
      lines.push("## " + heading);
      lines.push("");
      for (var j = 0; j < links.length; j++) {
        var link = links[j] || {};
        var title = trimStr(link.title) || "Resource";
        var url = trimStr(link.url) || "https://example.com/";
        var desc = trimStr(link.description);
        if (desc) {
          lines.push("- [" + title + "](" + url + "): " + desc);
        } else {
          lines.push("- [" + title + "](" + url + ")");
        }
      }
    }

    return lines.join("\n") + "\n";
  }

  function generateLlmsFullTxt(config, options) {
    var cfg = config || {};
    var opts = options || {};
    var includeOptional = Boolean(opts.includeOptional);
    var siteName = trimStr(cfg.siteName) || "Your Product or Brand";
    var summary = trimStr(cfg.summary);
    var intro = trimStr(cfg.intro);
    var sections = Array.isArray(cfg.sections) ? cfg.sections : [];

    var out = ["# " + siteName + " — Full Context (llms-full.txt)"];
    if (summary) {
      out.push("");
      out.push("> " + summary.replace(/^>\s*/, ""));
    }
    if (intro) {
      out.push("");
      out.push(intro);
    }

    var includedLinks = 0;
    var skippedOptional = 0;

    for (var i = 0; i < sections.length; i++) {
      var sec = sections[i] || {};
      var isOptional = Boolean(sec.optional) || trimStr(sec.heading).toLowerCase() === "optional";
      var links = Array.isArray(sec.links) ? sec.links : [];
      if (isOptional && !includeOptional) {
        skippedOptional += links.length;
        continue;
      }
      if (!links.length) continue;

      var heading = isOptional ? "Optional" : (trimStr(sec.heading) || "Documentation");
      out.push("");
      out.push("## " + heading);

      for (var j = 0; j < links.length; j++) {
        var link = links[j] || {};
        var title = trimStr(link.title) || "Resource";
        var url = trimStr(link.url) || "https://example.com/";
        var desc = trimStr(link.description);
        var fullContent = trimStr(link.fullContent);
        includedLinks++;

        out.push("");
        out.push("### " + title);
        out.push("");
        out.push("Source: " + url);
        if (desc) {
          out.push("");
          out.push(desc);
        }
        if (fullContent) {
          out.push("");
          out.push(fullContent);
        } else if (desc) {
          out.push("");
          out.push("Key details: " + desc);
        }
      }
    }

    var text = out.join("\n") + "\n";
    return {
      text: text,
      charCount: text.length,
      lineCount: splitLines(text).length - 1,
      estimatedTokens: estimateTokens(text),
      includedLinks: includedLinks,
      skippedOptionalLinks: skippedOptional
    };
  }

  function validateLlmsTxt(rawText) {
    var text = String(rawText || "");
    var issues = [];
    var soft404Detected = false;

    function addIssue(level, code, line, message) {
      issues.push({ level: level, code: code, line: line, message: message });
    }

    if (!trimStr(text)) {
      addIssue("error", "EMPTY_CONTENT", 1, "llms.txt content is empty.");
      return {
        valid: false,
        score: 0,
        soft404Detected: false,
        issues: issues,
        stats: {
          h1: "",
          h2Count: 0,
          linkCount: 0,
          optionalLinkCount: 0,
          charCount: 0,
          estimatedTokens: 0
        }
      };
    }

    if (text.charCodeAt(0) === 0xfeff) {
      addIssue("warn", "UTF8_BOM", 1, "UTF-8 BOM detected at start of file; strip BOM so strict Markdown parsers read '# Title' cleanly.");
      text = text.slice(1);
    }

    var lower = text.toLowerCase();

    // Soft-404 / HTML SPA fallback detection
    var htmlSignals = [
      "<!doctype html",
      "<html",
      "<head>",
      "<body",
      "<script",
      "<div id=\"root\"",
      "<div id=\"app\"",
      "__next_data__",
      "window.__nuxt__"
    ];
    for (var h = 0; h < htmlSignals.length; h++) {
      if (lower.indexOf(htmlSignals[h]) !== -1) {
        soft404Detected = true;
        addIssue(
          "error",
          "SOFT_404_HTML_SHELL",
          1,
          "HTML/SPA shell detected ('" + htmlSignals[h] + "'). Your server is likely returning index.html with HTTP 200 (Soft-404) instead of plain text Markdown for /llms.txt."
        );
        break;
      }
    }

    var soft404Phrases = [
      "404 not found",
      "page not found",
      "this page could not be found",
      "cannot get /llms.txt",
      "cloudflare ray id",
      "enable javascript to run this app"
    ];
    for (var s = 0; s < soft404Phrases.length; s++) {
      if (lower.indexOf(soft404Phrases[s]) !== -1) {
        soft404Detected = true;
        addIssue(
          "error",
          "SOFT_404_ERROR_TEXT",
          1,
          "Soft-404 error text detected ('" + soft404Phrases[s] + "'). Ensure /llms.txt is excluded from SPA rewrite rules."
        );
        break;
      }
    }

    var lines = splitLines(text);
    var h1Title = "";
    var h1Count = 0;
    var hasBlockquote = false;
    var h2Count = 0;
    var currentSection = "";
    var inOptionalSection = false;
    var linkCount = 0;
    var optionalLinkCount = 0;
    var seenUrls = {};
    var linkRegex = /^-\s+\[([^\]]+)\]\(([^)\s]+)\)(?::\s*(.*))?$/;

    for (var i = 0; i < lines.length; i++) {
      var lineNo = i + 1;
      var line = lines[i];
      var trimmed = line.trim();
      if (!trimmed) continue;

      if (/^#\s+/.test(trimmed)) {
        h1Count++;
        if (h1Count === 1) {
          h1Title = trimmed.replace(/^#\s+/, "").trim();
          if (i > 2) {
            addIssue("warn", "H1_NOT_AT_TOP", lineNo, "H1 title should appear on the first line of llms.txt.");
          }
        } else {
          addIssue("warn", "MULTIPLE_H1", lineNo, "Multiple H1 headings found; llmstxt.org expects a single top-level H1.");
        }
        continue;
      }

      if (/^>\s*/.test(trimmed)) {
        if (!hasBlockquote && h2Count === 0) {
          hasBlockquote = true;
        }
        continue;
      }

      if (/^##\s+/.test(trimmed)) {
        h2Count++;
        currentSection = trimmed.replace(/^##\s+/, "").trim();
        inOptionalSection = currentSection.toLowerCase() === "optional";
        continue;
      }

      if (/^###+\s+/.test(trimmed)) {
        addIssue("warn", "DEEP_HEADING_IN_LLMS_TXT", lineNo, "Heading level H3+ found in llms.txt; llmstxt.org spec uses H1 + H2 sections only.");
        continue;
      }

      if (/^[-*]\s+/.test(trimmed)) {
        if (!currentSection) {
          addIssue("warn", "LIST_BEFORE_H2", lineNo, "Link list item appears before any H2 section heading.");
        }
        var match = trimmed.match(linkRegex);
        if (!match) {
          addIssue("error", "INVALID_LINK_SYNTAX", lineNo, "List item does not match '- [Title](https://...): description' format.");
          continue;
        }
        var linkUrl = trimStr(match[2]);
        var linkDesc = trimStr(match[3]);
        linkCount++;
        if (inOptionalSection) optionalLinkCount++;

        if (!isHttpUrl(linkUrl)) {
          if (linkUrl.charAt(0) === "/") {
            addIssue("warn", "RELATIVE_URL", lineNo, "Relative URL '" + linkUrl + "' found; absolute https:// URLs are recommended for external LLM fetchers.");
          } else {
            addIssue("error", "INVALID_URL", lineNo, "URL '" + linkUrl + "' is not a valid http(s) URL.");
          }
        }
        if (seenUrls[linkUrl]) {
          addIssue("warn", "DUPLICATE_URL", lineNo, "Duplicate URL '" + linkUrl + "' already listed on line " + seenUrls[linkUrl] + ".");
        } else {
          seenUrls[linkUrl] = lineNo;
        }
        if (!linkDesc) {
          addIssue("info", "MISSING_LINK_DESCRIPTION", lineNo, "Consider adding ': concise description' after the link for higher AI retrieval precision.");
        }
      }
    }

    if (h1Count === 0 && !soft404Detected) {
      addIssue("error", "MISSING_H1", 1, "Missing required H1 title ('# Site Name') per llmstxt.org spec.");
    }
    if (!hasBlockquote && !soft404Detected) {
      addIssue("warn", "MISSING_BLOCKQUOTE", 1, "Missing summary blockquote ('> Short summary') right below the H1 title.");
    }
    if (h2Count === 0 && !soft404Detected) {
      addIssue("warn", "MISSING_H2_SECTIONS", 1, "No H2 ('## Section') groups found.");
    }
    if (linkCount === 0 && !soft404Detected) {
      addIssue("error", "NO_LINKS", 1, "No valid Markdown resource links found in llms.txt.");
    }

    var tokens = estimateTokens(text);
    if (tokens > 4000) {
      addIssue("warn", "TOKEN_BUDGET_HIGH", 1, "Estimated " + tokens + " tokens; keep llms.txt concise (<4,000 tokens) and put full docs in llms-full.txt.");
    }

    var score = 100;
    for (var k = 0; k < issues.length; k++) {
      if (issues[k].level === "error") score -= 25;
      else if (issues[k].level === "warn") score -= 8;
      else if (issues[k].level === "info") score -= 2;
    }
    if (soft404Detected) score = Math.min(score, 10);
    if (score < 0) score = 0;

    var hasErrors = issues.some(function (item) { return item.level === "error"; });
    return {
      valid: !hasErrors && !soft404Detected,
      score: score,
      soft404Detected: soft404Detected,
      issues: issues,
      stats: {
        h1: h1Title,
        h2Count: h2Count,
        linkCount: linkCount,
        optionalLinkCount: optionalLinkCount,
        charCount: text.length,
        estimatedTokens: tokens
      }
    };
  }

  // ---------------------------------------------------------------------------
  // Module 2: 14 AI Crawlers robots.txt Policy Builder & Diff Comparator
  // ---------------------------------------------------------------------------
  function buildPresetBotRules(presetName) {
    var rules = {};
    for (var i = 0; i < AI_CRAWLERS.length; i++) {
      var bot = AI_CRAWLERS[i];
      if (presetName === "allow_all_ai") {
        rules[bot.id] = { mode: "allow", allowPaths: ["/"], disallowPaths: [], crawlDelay: null };
      } else if (presetName === "block_all_ai") {
        rules[bot.id] = { mode: "disallow", allowPaths: [], disallowPaths: ["/"], crawlDelay: null };
      } else if (presetName === "docs_only_search") {
        if (bot.role === "search" || bot.role === "user_fetch") {
          rules[bot.id] = {
            mode: "custom",
            allowPaths: ["/llms.txt", "/llms-full.txt", "/docs/", "/blog/"],
            disallowPaths: ["/app/", "/api/", "/admin/"],
            crawlDelay: null
          };
        } else {
          rules[bot.id] = { mode: "disallow", allowPaths: [], disallowPaths: ["/"], crawlDelay: null };
        }
      } else {
        // Default: "geo_optimal" -> allow AI search & user fetch, block bulk model training
        if (bot.role === "search" || bot.role === "user_fetch") {
          rules[bot.id] = { mode: "allow", allowPaths: ["/"], disallowPaths: [], crawlDelay: null };
        } else {
          rules[bot.id] = { mode: "disallow", allowPaths: [], disallowPaths: ["/"], crawlDelay: null };
        }
      }
    }
    return rules;
  }

  function cleanPathList(arr) {
    if (!Array.isArray(arr)) return [];
    var out = [];
    for (var i = 0; i < arr.length; i++) {
      var p = trimStr(arr[i]);
      if (p) out.push(p);
    }
    return out;
  }

  function generateRobotsTxt(config) {
    var cfg = config || {};
    var siteUrl = trimStr(cfg.siteUrl).replace(/\/+$/, "");
    var sitemapUrl = trimStr(cfg.sitemapUrl) || (siteUrl ? siteUrl + "/sitemap.xml" : "");
    var llmsTxtUrl = trimStr(cfg.llmsTxtUrl) || (siteUrl ? siteUrl + "/llms.txt" : "");
    var wildcardMode = cfg.wildcardMode || "allow";
    var wildcardDisallows = cleanPathList(cfg.wildcardDisallows || ["/admin/", "/private/"]);
    var botRules = cfg.botRules || buildPresetBotRules("geo_optimal");

    var lines = [
      "# robots.txt generated for AI Search (GEO) & Crawler Governance"
    ];
    if (llmsTxtUrl) {
      lines.push("# LLMs index: " + llmsTxtUrl);
    }
    lines.push("");

    if (wildcardMode !== "none") {
      lines.push("User-agent: *");
      if (wildcardMode === "disallow_all") {
        lines.push("Disallow: /");
      } else {
        lines.push("Allow: /");
        for (var w = 0; w < wildcardDisallows.length; w++) {
          lines.push("Disallow: " + wildcardDisallows[w]);
        }
      }
      lines.push("");
    }

    var searchLines = [];
    var trainingLines = [];

    for (var i = 0; i < AI_CRAWLERS.length; i++) {
      var bot = AI_CRAWLERS[i];
      var rule = botRules[bot.id] || { mode: "allow", allowPaths: ["/"], disallowPaths: [] };
      if (rule.mode === "ignore") continue;

      var block = ["User-agent: " + bot.id];
      if (rule.mode === "allow") {
        var extraAllow = cleanPathList(rule.allowPaths);
        if (!extraAllow.length) extraAllow = ["/"];
        for (var a = 0; a < extraAllow.length; a++) {
          block.push("Allow: " + extraAllow[a]);
        }
        var extraDis = cleanPathList(rule.disallowPaths);
        for (var d = 0; d < extraDis.length; d++) {
          block.push("Disallow: " + extraDis[d]);
        }
      } else if (rule.mode === "disallow") {
        var disPaths = cleanPathList(rule.disallowPaths);
        if (!disPaths.length) disPaths = ["/"];
        for (var d2 = 0; d2 < disPaths.length; d2++) {
          block.push("Disallow: " + disPaths[d2]);
        }
      } else if (rule.mode === "custom") {
        var cAllow = cleanPathList(rule.allowPaths);
        var cDis = cleanPathList(rule.disallowPaths);
        for (var ca = 0; ca < cAllow.length; ca++) {
          block.push("Allow: " + cAllow[ca]);
        }
        for (var cd = 0; cd < cDis.length; cd++) {
          block.push("Disallow: " + cDis[cd]);
        }
        if (!cAllow.length && !cDis.length) {
          block.push("Allow: /");
        }
      }

      if (rule.crawlDelay !== null && rule.crawlDelay !== undefined && Number(rule.crawlDelay) > 0) {
        block.push("Crawl-delay: " + Number(rule.crawlDelay));
      }
      block.push("");

      if (bot.role === "training") {
        trainingLines = trainingLines.concat(block);
      } else {
        searchLines = searchLines.concat(block);
      }
    }

    if (searchLines.length) {
      lines.push("# --- AI Search Indexing & User-Triggered Fetch Crawlers ---");
      lines = lines.concat(searchLines);
    }
    if (trainingLines.length) {
      lines.push("# --- AI Foundation Model Training Crawlers ---");
      lines = lines.concat(trainingLines);
    }
    if (sitemapUrl) {
      lines.push("Sitemap: " + sitemapUrl);
    }

    return lines.join("\n").replace(/\n{3,}/g, "\n\n").trim() + "\n";
  }

  function parseRobotsTxt(rawText) {
    var lines = splitLines(rawText);
    var groups = [];
    var sitemaps = [];
    var currentAgents = [];
    var currentRules = { allow: [], disallow: [], crawlDelay: null };
    var sawDirectiveInGroup = false;

    function flushGroup() {
      if (currentAgents.length) {
        groups.push({
          agents: currentAgents.slice(),
          allow: currentRules.allow.slice(),
          disallow: currentRules.disallow.slice(),
          crawlDelay: currentRules.crawlDelay
        });
      }
      currentAgents = [];
      currentRules = { allow: [], disallow: [], crawlDelay: null };
      sawDirectiveInGroup = false;
    }

    for (var i = 0; i < lines.length; i++) {
      var noComment = lines[i].replace(/#.*$/, "").trim();
      if (!noComment) {
        if (currentAgents.length && sawDirectiveInGroup) {
          flushGroup();
        }
        continue;
      }
      var colonIdx = noComment.indexOf(":");
      if (colonIdx === -1) continue;
      var key = noComment.slice(0, colonIdx).trim().toLowerCase();
      var val = noComment.slice(colonIdx + 1).trim();

      if (key === "user-agent") {
        if (sawDirectiveInGroup) {
          flushGroup();
        }
        if (val) currentAgents.push(val);
      } else if (key === "allow") {
        sawDirectiveInGroup = true;
        if (val) currentRules.allow.push(val);
      } else if (key === "disallow") {
        sawDirectiveInGroup = true;
        if (val !== "") currentRules.disallow.push(val);
      } else if (key === "crawl-delay") {
        sawDirectiveInGroup = true;
        var num = Number(val);
        if (!isNaN(num)) currentRules.crawlDelay = num;
      } else if (key === "sitemap") {
        if (val) sitemaps.push(val);
      }
    }
    flushGroup();

    return { groups: groups, sitemaps: sitemaps };
  }

  function resolveAgentPolicy(parsed, botId) {
    var targetLower = botId.toLowerCase();
    var matchedGroup = null;
    var wildcardGroup = null;

    for (var i = 0; i < parsed.groups.length; i++) {
      var g = parsed.groups[i];
      for (var j = 0; j < g.agents.length; j++) {
        var agentLower = g.agents[j].toLowerCase();
        if (agentLower === targetLower) {
          matchedGroup = g;
        } else if (agentLower === "*") {
          wildcardGroup = g;
        }
      }
    }

    var effective = matchedGroup || wildcardGroup;
    var explicit = Boolean(matchedGroup);

    if (!effective) {
      return { status: "implicit_allow", explicit: false, allow: [], disallow: [] };
    }

    var hasRootDisallow = effective.disallow.indexOf("/") !== -1;
    var hasRootAllow = effective.allow.indexOf("/") !== -1;
    var hasPartialAllow = effective.allow.length > 0 && !hasRootAllow;
    var hasPartialDisallow = effective.disallow.length > 0 && !hasRootDisallow;

    var status;
    if (hasRootDisallow && !hasRootAllow && !hasPartialAllow) {
      status = explicit ? "blocked" : "implicit_blocked";
    } else if (hasRootDisallow && hasPartialAllow) {
      status = "partial";
    } else if (hasPartialDisallow) {
      status = "partial";
    } else if (explicit) {
      status = "allowed";
    } else {
      status = "implicit_allow";
    }

    return {
      status: status,
      explicit: explicit,
      allow: effective.allow,
      disallow: effective.disallow
    };
  }

  function evaluateBotPolicies(rawText) {
    var parsed = parseRobotsTxt(rawText);
    var policies = [];
    var warnings = [];
    var wildcardBlocked = false;

    for (var w = 0; w < parsed.groups.length; w++) {
      if (parsed.groups[w].agents.indexOf("*") !== -1 && parsed.groups[w].disallow.indexOf("/") !== -1) {
        wildcardBlocked = true;
      }
    }

    for (var i = 0; i < AI_CRAWLERS.length; i++) {
      var bot = AI_CRAWLERS[i];
      var res = resolveAgentPolicy(parsed, bot.id);
      policies.push({
        id: bot.id,
        vendor: bot.vendor,
        role: bot.role,
        roleLabel: bot.roleLabel,
        status: res.status,
        explicit: res.explicit,
        allow: res.allow,
        disallow: res.disallow
      });

      if ((bot.role === "search" || bot.role === "user_fetch") && (res.status === "blocked" || res.status === "implicit_blocked")) {
        warnings.push(bot.id + " (" + bot.roleLabel + ") is currently blocked; AI search engines may omit your citations.");
      }
    }

    if (wildcardBlocked) {
      warnings.unshift("Wildcard 'User-agent: *' contains 'Disallow: /'; any unlisted AI search bots inherit full block.");
    }
    if (!parsed.sitemaps.length) {
      warnings.push("No 'Sitemap:' directive detected; add Sitemap URL so search & AI bots discover canonical URLs faster.");
    }

    return {
      sitemaps: parsed.sitemaps,
      policies: policies,
      warnings: warnings
    };
  }

  function computeLineDiff(beforeLines, afterLines) {
    var n = beforeLines.length;
    var m = afterLines.length;
    var dp = [];
    for (var i = 0; i <= n; i++) {
      dp[i] = new Array(m + 1);
      for (var j = 0; j <= m; j++) dp[i][j] = 0;
    }

    for (var i2 = n - 1; i2 >= 0; i2--) {
      for (var j2 = m - 1; j2 >= 0; j2--) {
        if (beforeLines[i2] === afterLines[j2]) {
          dp[i2][j2] = 1 + dp[i2 + 1][j2 + 1];
        } else {
          dp[i2][j2] = dp[i2 + 1][j2] >= dp[i2][j2 + 1] ? dp[i2 + 1][j2] : dp[i2][j2 + 1];
        }
      }
    }

    var diff = [];
    var x = 0;
    var y = 0;
    while (x < n && y < m) {
      if (beforeLines[x] === afterLines[y]) {
        diff.push({ type: "same", text: beforeLines[x] });
        x++;
        y++;
      } else if (dp[x + 1][y] >= dp[x][y + 1]) {
        diff.push({ type: "remove", text: beforeLines[x] });
        x++;
      } else {
        diff.push({ type: "add", text: afterLines[y] });
        y++;
      }
    }
    while (x < n) {
      diff.push({ type: "remove", text: beforeLines[x++] });
    }
    while (y < m) {
      diff.push({ type: "add", text: afterLines[y++] });
    }
    return diff;
  }

  function compareRobotsTxt(beforeText, afterText) {
    var bLines = splitLines(trimStr(beforeText));
    var aLines = splitLines(trimStr(afterText));
    if (bLines.length === 1 && bLines[0] === "") bLines = [];
    if (aLines.length === 1 && aLines[0] === "") aLines = [];

    var diffLines = computeLineDiff(bLines, aLines);
    var added = 0;
    var removed = 0;
    var unchanged = 0;
    for (var i = 0; i < diffLines.length; i++) {
      if (diffLines[i].type === "add") added++;
      else if (diffLines[i].type === "remove") removed++;
      else unchanged++;
    }

    var beforeEval = evaluateBotPolicies(beforeText);
    var afterEval = evaluateBotPolicies(afterText);
    var botChanges = [];
    var botsChanged = 0;

    for (var k = 0; k < AI_CRAWLERS.length; k++) {
      var bPol = beforeEval.policies[k];
      var aPol = afterEval.policies[k];
      var changed = bPol.status !== aPol.status || bPol.explicit !== aPol.explicit;
      if (changed) botsChanged++;
      botChanges.push({
        id: bPol.id,
        vendor: bPol.vendor,
        role: bPol.role,
        roleLabel: bPol.roleLabel,
        beforeStatus: bPol.status,
        afterStatus: aPol.status,
        changed: changed
      });
    }

    return {
      diffLines: diffLines,
      botChanges: botChanges,
      warnings: afterEval.warnings,
      summary: {
        added: added,
        removed: removed,
        unchanged: unchanged,
        botsChanged: botsChanged
      }
    };
  }

  // ---------------------------------------------------------------------------
  // Module 3: Schema.org JSON-LD Generator & Validator
  // ---------------------------------------------------------------------------
  function buildSoftwareApplicationNode(sw, orgId) {
    var node = {
      "@type": "SoftwareApplication",
      "name": trimStr(sw.name) || "My Software App",
      "applicationCategory": trimStr(sw.applicationCategory) || "DeveloperApplication",
      "operatingSystem": trimStr(sw.operatingSystem) || "Web, macOS, Windows, Linux"
    };
    if (trimStr(sw.url)) node.url = trimStr(sw.url);
    if (trimStr(sw.description)) node.description = trimStr(sw.description);
    if (trimStr(sw.softwareVersion)) node.softwareVersion = trimStr(sw.softwareVersion);

    var priceVal = trimStr(String(sw.price !== undefined ? sw.price : "0"));
    var currencyVal = (trimStr(sw.priceCurrency) || "USD").toUpperCase();
    node.offers = {
      "@type": "Offer",
      "price": priceVal || "0",
      "priceCurrency": currencyVal
    };

    if (Array.isArray(sw.featureList) && sw.featureList.length) {
      var feats = sw.featureList.map(trimStr).filter(Boolean);
      if (feats.length) node.featureList = feats;
    } else if (typeof sw.featureList === "string" && trimStr(sw.featureList)) {
      var splitFeats = sw.featureList.split(",").map(trimStr).filter(Boolean);
      if (splitFeats.length) node.featureList = splitFeats;
    }

    if (orgId) {
      node.publisher = { "@id": orgId };
    }
    return node;
  }

  function buildFaqPageNode(faq) {
    var items = Array.isArray(faq.items) ? faq.items : [];
    var mainEntity = [];
    for (var i = 0; i < items.length; i++) {
      var q = trimStr(items[i].question);
      var a = trimStr(items[i].answer);
      if (!q && !a) continue;
      mainEntity.push({
        "@type": "Question",
        "name": q || "Question " + (i + 1),
        "acceptedAnswer": {
          "@type": "Answer",
          "text": a || ""
        }
      });
    }
    return {
      "@type": "FAQPage",
      "mainEntity": mainEntity
    };
  }

  function buildOrganizationNode(org, withId) {
    var node = {
      "@type": "Organization",
      "name": trimStr(org.name) || "DevPulse Labs",
      "url": trimStr(org.url) || "https://example.com/"
    };
    if (withId && trimStr(org.url)) {
      node["@id"] = trimStr(org.url).replace(/\/+$/, "") + "/#organization";
    }
    if (trimStr(org.description)) node.description = trimStr(org.description);
    if (trimStr(org.logo)) node.logo = trimStr(org.logo);
    if (trimStr(org.email)) {
      node.contactPoint = {
        "@type": "ContactPoint",
        "contactType": "customer support",
        "email": trimStr(org.email)
      };
    }

    var sameAsList = [];
    if (Array.isArray(org.sameAs)) {
      sameAsList = org.sameAs.map(trimStr).filter(Boolean);
    } else if (typeof org.sameAs === "string" && trimStr(org.sameAs)) {
      sameAsList = splitLines(org.sameAs).map(trimStr).filter(Boolean);
    }
    if (sameAsList.length) node.sameAs = sameAsList;
    return node;
  }

  function generateJsonLd(config) {
    var cfg = config || {};
    var mode = cfg.mode || "SoftwareApplication";
    var orgCfg = cfg.organization || {};
    var swCfg = cfg.software || {};
    var faqCfg = cfg.faq || {};
    var obj;

    if (mode === "Graph") {
      var orgNode = buildOrganizationNode(orgCfg, true);
      var swNode = buildSoftwareApplicationNode(swCfg, orgNode["@id"]);
      var faqNode = buildFaqPageNode(faqCfg);
      obj = {
        "@context": "https://schema.org",
        "@graph": [orgNode, swNode, faqNode]
      };
    } else if (mode === "FAQPage") {
      obj = Object.assign({ "@context": "https://schema.org" }, buildFaqPageNode(faqCfg));
    } else if (mode === "Organization") {
      obj = Object.assign({ "@context": "https://schema.org" }, buildOrganizationNode(orgCfg, false));
    } else {
      obj = Object.assign({ "@context": "https://schema.org" }, buildSoftwareApplicationNode(swCfg, ""));
    }

    var jsonString = JSON.stringify(obj, null, 2);
    var scriptTag = '<script type="application/ld+json">\n' + jsonString + "\n</script>";
    return {
      object: obj,
      jsonString: jsonString,
      scriptTag: scriptTag
    };
  }

  function extractJsonFromScriptInput(rawInput) {
    var raw = trimStr(rawInput);
    var match = raw.match(/<script[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/i);
    if (match && match[1]) {
      return trimStr(match[1]);
    }
    return raw;
  }

  function validateSchemaNode(node, prefix, checks, detectedTypes) {
    if (!node || typeof node !== "object" || Array.isArray(node)) {
      checks.push({ level: "error", field: prefix, message: "Schema node must be a JSON object." });
      return;
    }

    var rawType = node["@type"];
    var types = Array.isArray(rawType) ? rawType : (rawType ? [rawType] : []);
    if (!types.length) {
      checks.push({ level: "error", field: prefix + ".@type", message: "Missing '@type' property." });
      return;
    }

    for (var t = 0; t < types.length; t++) {
      var typeName = String(types[t]);
      if (detectedTypes.indexOf(typeName) === -1) detectedTypes.push(typeName);

      if (typeName === "SoftwareApplication") {
        if (!trimStr(node.name)) {
          checks.push({ level: "error", field: prefix + ".name", message: "SoftwareApplication requires 'name'." });
        } else {
          checks.push({ level: "pass", field: prefix + ".name", message: "SoftwareApplication.name is present." });
        }
        if (!trimStr(node.applicationCategory)) {
          checks.push({ level: "warn", field: prefix + ".applicationCategory", message: "Recommended 'applicationCategory' (e.g. DeveloperApplication) is missing." });
        }
        if (!trimStr(node.operatingSystem)) {
          checks.push({ level: "warn", field: prefix + ".operatingSystem", message: "Recommended 'operatingSystem' (e.g. Web, macOS) is missing." });
        }
        if (node.url && !isHttpUrl(node.url)) {
          checks.push({ level: "error", field: prefix + ".url", message: "SoftwareApplication.url must be a valid http(s) URL." });
        }
        if (!node.offers || typeof node.offers !== "object") {
          checks.push({ level: "warn", field: prefix + ".offers", message: "Recommended 'offers' (price & priceCurrency) is missing for rich snippets." });
        } else {
          var offersArr = Array.isArray(node.offers) ? node.offers : [node.offers];
          var firstOffer = offersArr[0] || {};
          if (firstOffer.price === undefined || trimStr(String(firstOffer.price)) === "") {
            checks.push({ level: "error", field: prefix + ".offers.price", message: "Offer is missing numeric 'price' (use '0' for free tools)." });
          } else if (isNaN(Number(firstOffer.price))) {
            checks.push({ level: "error", field: prefix + ".offers.price", message: "Offer.price '" + firstOffer.price + "' must be numeric." });
          }
          if (!/^[A-Z]{3}$/.test(trimStr(firstOffer.priceCurrency))) {
            checks.push({ level: "error", field: prefix + ".offers.priceCurrency", message: "Offer.priceCurrency must be a 3-letter ISO-4217 code (e.g. USD, EUR)." });
          } else {
            checks.push({ level: "pass", field: prefix + ".offers", message: "Valid Offer pricing (" + firstOffer.price + " " + firstOffer.priceCurrency + ")." });
          }
        }
      } else if (typeName === "FAQPage") {
        if (!Array.isArray(node.mainEntity) || !node.mainEntity.length) {
          checks.push({ level: "error", field: prefix + ".mainEntity", message: "FAQPage requires a non-empty 'mainEntity' array of Question items." });
        } else {
          var validQa = 0;
          for (var q = 0; q < node.mainEntity.length; q++) {
            var item = node.mainEntity[q] || {};
            var qPath = prefix + ".mainEntity[" + q + "]";
            if (item["@type"] !== "Question") {
              checks.push({ level: "error", field: qPath + ".@type", message: "FAQ item must have '@type': 'Question'." });
            }
            if (!trimStr(item.name)) {
              checks.push({ level: "error", field: qPath + ".name", message: "Question item is missing 'name' text." });
            }
            var ans = item.acceptedAnswer;
            if (!ans || typeof ans !== "object" || ans["@type"] !== "Answer" || !trimStr(ans.text)) {
              checks.push({ level: "error", field: qPath + ".acceptedAnswer", message: "Question requires acceptedAnswer with '@type': 'Answer' and non-empty 'text'." });
            } else {
              validQa++;
            }
          }
          if (validQa > 0) {
            checks.push({ level: "pass", field: prefix + ".mainEntity", message: "FAQPage contains " + validQa + " valid Question/Answer pair(s)." });
          }
        }
      } else if (typeName === "Organization") {
        if (!trimStr(node.name)) {
          checks.push({ level: "error", field: prefix + ".name", message: "Organization requires 'name'." });
        } else {
          checks.push({ level: "pass", field: prefix + ".name", message: "Organization.name is present." });
        }
        if (!trimStr(node.url) || !isHttpUrl(node.url)) {
          checks.push({ level: "error", field: prefix + ".url", message: "Organization requires a valid http(s) 'url'." });
        } else {
          checks.push({ level: "pass", field: prefix + ".url", message: "Organization.url is valid." });
        }
        if (node.logo && !isHttpUrl(node.logo)) {
          checks.push({ level: "warn", field: prefix + ".logo", message: "Organization.logo should be a full https:// image URL." });
        }
        if (Array.isArray(node.sameAs)) {
          for (var s = 0; s < node.sameAs.length; s++) {
            if (!isHttpUrl(node.sameAs[s])) {
              checks.push({ level: "warn", field: prefix + ".sameAs[" + s + "]", message: "sameAs entry '" + node.sameAs[s] + "' is not a valid http(s) URL." });
            }
          }
        } else if (!node.sameAs) {
          checks.push({ level: "warn", field: prefix + ".sameAs", message: "Adding 'sameAs' profile links (GitHub, LinkedIn, X) strengthens entity verification." });
        }
      } else {
        checks.push({ level: "pass", field: prefix + ".@type", message: "Detected Schema.org type '" + typeName + "'." });
      }
    }
  }

  function validateJsonLd(rawInput) {
    var jsonText = extractJsonFromScriptInput(rawInput);
    var checks = [];
    var detectedTypes = [];

    if (!jsonText) {
      return {
        valid: false,
        score: 0,
        detectedTypes: [],
        checks: [{ level: "error", field: "root", message: "JSON-LD input is empty." }],
        normalizedJson: ""
      };
    }

    var parsed;
    try {
      parsed = JSON.parse(jsonText);
    } catch (err) {
      return {
        valid: false,
        score: 0,
        detectedTypes: [],
        checks: [{ level: "error", field: "syntax", message: "Invalid JSON syntax: " + err.message }],
        normalizedJson: ""
      };
    }

    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return {
        valid: false,
        score: 10,
        detectedTypes: [],
        checks: [{ level: "error", field: "root", message: "Top-level JSON-LD document must be a JSON object." }],
        normalizedJson: ""
      };
    }

    var ctx = trimStr(String(parsed["@context"] || ""));
    if (!ctx) {
      checks.push({ level: "error", field: "@context", message: "Missing '@context'. Set \"@context\": \"https://schema.org\"." });
    } else if (/^https:\/\/schema\.org\/?$/i.test(ctx)) {
      checks.push({ level: "pass", field: "@context", message: "Uses canonical HTTPS '@context': https://schema.org." });
    } else if (/^http:\/\/schema\.org\/?$/i.test(ctx)) {
      checks.push({ level: "warn", field: "@context", message: "Upgrade '@context' from http://schema.org to https://schema.org." });
    } else {
      checks.push({ level: "warn", field: "@context", message: "Unusual '@context' value '" + ctx + "'." });
    }

    if (Array.isArray(parsed["@graph"])) {
      if (!parsed["@graph"].length) {
        checks.push({ level: "error", field: "@graph", message: "'@graph' array cannot be empty." });
      } else {
        for (var g = 0; g < parsed["@graph"].length; g++) {
          validateSchemaNode(parsed["@graph"][g], "@graph[" + g + "]", checks, detectedTypes);
        }
      }
    } else {
      validateSchemaNode(parsed, "root", checks, detectedTypes);
    }

    var score = 100;
    var hasErrors = false;
    for (var i = 0; i < checks.length; i++) {
      if (checks[i].level === "error") {
        hasErrors = true;
        score -= 25;
      } else if (checks[i].level === "warn") {
        score -= 8;
      }
    }
    if (score < 0) score = 0;

    return {
      valid: !hasErrors,
      score: score,
      detectedTypes: detectedTypes,
      checks: checks,
      normalizedJson: JSON.stringify(parsed, null, 2)
    };
  }

  var api = {
    AI_CRAWLERS: AI_CRAWLERS,
    estimateTokens: estimateTokens,
    generateLlmsTxt: generateLlmsTxt,
    generateLlmsFullTxt: generateLlmsFullTxt,
    validateLlmsTxt: validateLlmsTxt,
    buildPresetBotRules: buildPresetBotRules,
    generateRobotsTxt: generateRobotsTxt,
    parseRobotsTxt: parseRobotsTxt,
    evaluateBotPolicies: evaluateBotPolicies,
    compareRobotsTxt: compareRobotsTxt,
    generateJsonLd: generateJsonLd,
    validateJsonLd: validateJsonLd
  };

  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  }
  globalScope.GeoCore = api;
})(typeof window !== "undefined" ? window : globalThis);
