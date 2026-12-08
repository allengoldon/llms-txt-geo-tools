(function () {
  "use strict";

  var Core = window.GeoCore;
  if (!Core) return;

  // ---------------------------------------------------------------------------
  // DOM & Blob Helpers (Zero network / Zero unsafe innerHTML)
  // ---------------------------------------------------------------------------
  function el(tag, attrs, children) {
    var node = document.createElement(tag);
    if (attrs) {
      Object.keys(attrs).forEach(function (key) {
        if (key === "className") {
          node.className = attrs[key];
        } else if (key === "textContent") {
          node.textContent = attrs[key];
        } else if (key.indexOf("on") === 0 && typeof attrs[key] === "function") {
          node.addEventListener(key.slice(2).toLowerCase(), attrs[key]);
        } else if (key === "checked" || key === "disabled" || key === "selected") {
          node[key] = Boolean(attrs[key]);
        } else if (attrs[key] !== null && attrs[key] !== undefined) {
          node.setAttribute(key, String(attrs[key]));
        }
      });
    }
    if (children !== undefined && children !== null) {
      var list = Array.isArray(children) ? children : [children];
      list.forEach(function (child) {
        if (child === null || child === undefined) return;
        if (typeof child === "string" || typeof child === "number") {
          node.appendChild(document.createTextNode(String(child)));
        } else {
          node.appendChild(child);
        }
      });
    }
    return node;
  }

  function clearNode(node) {
    while (node.firstChild) {
      node.removeChild(node.firstChild);
    }
  }

  function copyText(text, btn) {
    var orig = btn ? btn.textContent : "";
    function done() {
      if (!btn) return;
      btn.textContent = "Copied!";
      setTimeout(function () {
        btn.textContent = orig;
      }, 1400);
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done).catch(function () {
        fallbackCopy(text);
        done();
      });
    } else {
      fallbackCopy(text);
      done();
    }
  }

  function fallbackCopy(text) {
    var ta = document.createElement("textarea");
    ta.value = text;
    ta.className = "sr-only-copy";
    document.body.appendChild(ta);
    ta.select();
    try {
      document.execCommand("copy");
    } catch (_e) {
      // Ignore if blocked
    }
    document.body.removeChild(ta);
  }

  function downloadTextFile(filename, content, mimeType) {
    var blob = new Blob([content], { type: mimeType || "text/plain;charset=utf-8" });
    var url = URL.createObjectURL(blob);
    var a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(function () {
      URL.revokeObjectURL(url);
    }, 1000);
  }

  // ---------------------------------------------------------------------------
  // Theme Toggle (localStorage only, zero network)
  // ---------------------------------------------------------------------------
  function initThemeToggle() {
    var btn = document.getElementById("geo-theme-toggle");
    var saved = null;
    try {
      saved = localStorage.getItem("geo-tools-theme");
    } catch (_e) {
      saved = null;
    }
    if (saved === "dark" || saved === "light") {
      document.documentElement.setAttribute("data-theme", saved);
    }
    if (!btn) return;
    btn.addEventListener("click", function () {
      var cur = document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark";
      document.documentElement.setAttribute("data-theme", cur);
      try {
        localStorage.setItem("geo-tools-theme", cur);
      } catch (_e) {
        // Ignore storage restrictions
      }
    });
  }

  // ---------------------------------------------------------------------------
  // Tool 1: llms.txt & llms-full.txt Studio + Soft-404 Validator
  // ---------------------------------------------------------------------------
  var LLMS_PRESETS = {
    saas: {
      siteName: "Acme Cloud API",
      summary: "Real-time webhook routing and usage metering API for modern SaaS billing teams.",
      intro: "Canonical Markdown documentation for LLM answer engines and coding agents.",
      sections: [
        {
          heading: "Core Documentation",
          optional: false,
          links: [
            {
              title: "Quickstart Guide",
              url: "https://acme.example.com/docs/quickstart",
              description: "Install SDK, authenticate API keys, and send your first metered event in 3 minutes.",
              fullContent: "POST /v1/events with Bearer token. Idempotency-Key header is required for safe retries."
            },
            {
              title: "Pricing & Quotas",
              url: "https://acme.example.com/pricing",
              description: "Transparent tier limits, free sandbox allowances, and enterprise SLA details.",
              fullContent: "Free tier: 100k events/month. Pro tier: $49/month for 2M events."
            }
          ]
        },
        {
          heading: "API Reference",
          optional: false,
          links: [
            {
              title: "REST API Spec",
              url: "https://acme.example.com/docs/api-reference",
              description: "Endpoints, rate-limit headers, and webhook signature verification.",
              fullContent: "Verify X-Acme-Signature using HMAC-SHA256 over timestamp + raw request body."
            }
          ]
        },
        {
          heading: "Optional",
          optional: true,
          links: [
            {
              title: "Changelog Archive",
              url: "https://acme.example.com/changelog",
              description: "Historical release notes and deprecation timelines.",
              fullContent: "v2.4 added batch ingestion; v1 endpoints remain supported until Q4."
            }
          ]
        }
      ]
    },
    mcp: {
      siteName: "DevPulse MCP Server",
      summary: "Model Context Protocol server for automated site readiness, llms.txt, and technical SEO audits.",
      intro: "Designed for Claude Desktop, Cursor, and CI pipelines with zero-browser protocol checks.",
      sections: [
        {
          heading: "Setup & Tools",
          optional: false,
          links: [
            {
              title: "MCP Endpoint & Config",
              url: "https://example.com/mcp-config",
              description: "Hosted Streamable HTTP and local stdio JSON configuration snippets.",
              fullContent: "Tools exposed: audit_site_readiness, check_ai_crawler_policy, get_audit_report_markdown."
            },
            {
              title: "Scoring Rubric",
              url: "https://example.com/scoring",
              description: "How 0-100 AI readiness scores weight llms.txt, robots.txt, JSON-LD, and TLS.",
              fullContent: "Weights: llms.txt (30%), AI crawler robots.txt (30%), JSON-LD (20%), Sitemap & TLS (20%)."
            }
          ]
        }
      ]
    }
  };

  function cloneData(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function mountLlmsSuite(container) {
    if (!container) return;
    clearNode(container);

    var state = {
      config: cloneData(LLMS_PRESETS.saas),
      includeOptionalInFull: false,
      activeOutputTab: "llms",
      validatorMode: "generated",
      customValidateInput: ""
    };

    var outputPre = el("pre", { className: "code-output", id: "llms-output-preview" });
    var tokenBadge = el("span", { className: "pill" });
    var scoreBadge = el("span", { className: "pill" });
    var soft404Banner = el("div", { className: "alert-box alert-danger hidden" });
    var issuesList = el("ul", { className: "issue-list" });
    var sectionsHost = el("div", { className: "sections-host" });
    var customInputWrap = el("div", { className: "hidden" });
    var customTextarea = el("textarea", {
      className: "textarea mono",
      rows: "7",
      placeholder: "Paste raw response from https://yourdomain.com/llms.txt (or HTML returned by SPA Soft-404)..."
    });

    var siteNameInput = el("input", { type: "text", className: "input", value: state.config.siteName });
    var summaryInput = el("input", { type: "text", className: "input", value: state.config.summary });
    var introInput = el("textarea", { className: "textarea", rows: "2" }, state.config.intro);
    var includeOptCheckbox = el("input", { type: "checkbox", checked: state.includeOptionalInFull });

    function getOutputs() {
      var llmsTxt = Core.generateLlmsTxt(state.config);
      var fullObj = Core.generateLlmsFullTxt(state.config, { includeOptional: state.includeOptionalInFull });
      return { llmsTxt: llmsTxt, fullObj: fullObj };
    }

    function renderOutputsAndValidation() {
      var out = getOutputs();
      var activeText = state.activeOutputTab === "full" ? out.fullObj.text : out.llmsTxt;
      outputPre.textContent = activeText;

      var tokens = state.activeOutputTab === "full" ? out.fullObj.estimatedTokens : Core.estimateTokens(out.llmsTxt);
      tokenBadge.textContent = tokens + " est. tokens · " + activeText.length + " chars";

      var targetForValidation = state.validatorMode === "custom" ? state.customValidateInput : out.llmsTxt;
      var val = Core.validateLlmsTxt(targetForValidation);

      scoreBadge.textContent = "Spec Score: " + val.score + "/100 (" + (val.valid ? "PASS" : "FAIL") + ")";
      scoreBadge.className = "pill " + (val.valid ? "pill-success" : "pill-danger");

      clearNode(soft404Banner);
      if (val.soft404Detected) {
        soft404Banner.classList.remove("hidden");
        soft404Banner.appendChild(el("strong", { textContent: "Soft-404 / HTML Fallback Detected! " }));
        soft404Banner.appendChild(el("span", {
          textContent: "AI crawlers expect plain Markdown (# Title), not an HTML SPA shell. Exclude /llms.txt from rewrite rules, place static files in public/, or add .nojekyll on GitHub Pages."
        }));
      } else {
        soft404Banner.classList.add("hidden");
      }

      clearNode(issuesList);
      if (!val.issues.length) {
        issuesList.appendChild(el("li", { className: "issue-item issue-pass" }, [
          el("span", { className: "badge-lvl", textContent: "PASS" }),
          el("span", { textContent: "Valid llmstxt.org Markdown structure: H1 title, blockquote summary, H2 sections, valid HTTPS links, zero Soft-404 signals (" + val.stats.linkCount + " links, " + val.stats.estimatedTokens + " tokens)." })
        ]));
      } else {
        val.issues.forEach(function (iss) {
          var cls = iss.level === "error" ? "issue-error" : (iss.level === "warn" ? "issue-warn" : "issue-info");
          issuesList.appendChild(el("li", { className: "issue-item " + cls }, [
            el("span", { className: "badge-lvl", textContent: iss.level.toUpperCase() + " L" + iss.line }),
            el("span", { textContent: iss.message })
          ]));
        });
      }
    }

    function renderSectionsEditor() {
      clearNode(sectionsHost);
      state.config.sections.forEach(function (sec, sIdx) {
        var headInput = el("input", {
          type: "text",
          className: "input",
          value: sec.heading,
          placeholder: "Section heading (e.g. Docs)"
        });
        headInput.addEventListener("input", function () {
          sec.heading = headInput.value;
          renderOutputsAndValidation();
        });

        var optBox = el("input", { type: "checkbox", checked: Boolean(sec.optional) });
        optBox.addEventListener("change", function () {
          sec.optional = optBox.checked;
          if (sec.optional) sec.heading = "Optional";
          renderSectionsEditor();
          renderOutputsAndValidation();
        });

        var removeSecBtn = el("button", {
          type: "button",
          className: "btn btn-sm btn-danger-outline",
          textContent: "Remove Section",
          onClick: function () {
            state.config.sections.splice(sIdx, 1);
            renderSectionsEditor();
            renderOutputsAndValidation();
          }
        });

        var linksWrap = el("div", { className: "links-wrap" });
        (sec.links || []).forEach(function (lnk, lIdx) {
          var tIn = el("input", { type: "text", className: "input", value: lnk.title, placeholder: "Link title" });
          var uIn = el("input", { type: "url", className: "input", value: lnk.url, placeholder: "https://..." });
          var dIn = el("input", { type: "text", className: "input", value: lnk.description || "", placeholder: "Short description for LLM context" });
          var fIn = el("input", { type: "text", className: "input", value: lnk.fullContent || "", placeholder: "Optional extended snippet for llms-full.txt" });

          tIn.addEventListener("input", function () { lnk.title = tIn.value; renderOutputsAndValidation(); });
          uIn.addEventListener("input", function () { lnk.url = uIn.value; renderOutputsAndValidation(); });
          dIn.addEventListener("input", function () { lnk.description = dIn.value; renderOutputsAndValidation(); });
          fIn.addEventListener("input", function () { lnk.fullContent = fIn.value; renderOutputsAndValidation(); });

          var delLinkBtn = el("button", {
            type: "button",
            className: "btn btn-sm",
            textContent: "Delete Link",
            onClick: function () {
              sec.links.splice(lIdx, 1);
              renderSectionsEditor();
              renderOutputsAndValidation();
            }
          });

          linksWrap.appendChild(el("div", { className: "link-row" }, [
            el("div", { className: "grid-2" }, [
              el("label", { className: "field-label" }, ["Title", tIn]),
              el("label", { className: "field-label" }, ["Absolute URL", uIn])
            ]),
            el("div", { className: "grid-2" }, [
              el("label", { className: "field-label" }, ["Summary Description", dIn]),
              el("label", { className: "field-label" }, ["llms-full.txt Excerpt (optional)", fIn])
            ]),
            el("div", { className: "row-actions" }, [delLinkBtn])
          ]));
        });

        var addLinkBtn = el("button", {
          type: "button",
          className: "btn btn-sm",
          textContent: "+ Add Link",
          onClick: function () {
            sec.links.push({ title: "New Resource", url: "https://example.com/docs", description: "Concise summary", fullContent: "" });
            renderSectionsEditor();
            renderOutputsAndValidation();
          }
        });

        sectionsHost.appendChild(el("div", { className: "subcard" }, [
          el("div", { className: "subcard-head" }, [
            el("div", { className: "subcard-title-row" }, [
              headInput,
              el("label", { className: "check-inline" }, [optBox, "Mark as ## Optional"])
            ]),
            removeSecBtn
          ]),
          linksWrap,
          el("div", { className: "row-actions" }, [addLinkBtn])
        ]));
      });
    }

    siteNameInput.addEventListener("input", function () {
      state.config.siteName = siteNameInput.value;
      renderOutputsAndValidation();
    });
    summaryInput.addEventListener("input", function () {
      state.config.summary = summaryInput.value;
      renderOutputsAndValidation();
    });
    introInput.addEventListener("input", function () {
      state.config.intro = introInput.value;
      renderOutputsAndValidation();
    });
    includeOptCheckbox.addEventListener("change", function () {
      state.includeOptionalInFull = includeOptCheckbox.checked;
      renderOutputsAndValidation();
    });
    customTextarea.addEventListener("input", function () {
      state.customValidateInput = customTextarea.value;
      renderOutputsAndValidation();
    });

    var tabLlmsBtn = el("button", { type: "button", className: "btn btn-sm btn-primary", textContent: "llms.txt" });
    var tabFullBtn = el("button", { type: "button", className: "btn btn-sm", textContent: "llms-full.txt" });
    tabLlmsBtn.addEventListener("click", function () {
      state.activeOutputTab = "llms";
      tabLlmsBtn.className = "btn btn-sm btn-primary";
      tabFullBtn.className = "btn btn-sm";
      renderOutputsAndValidation();
    });
    tabFullBtn.addEventListener("click", function () {
      state.activeOutputTab = "full";
      tabFullBtn.className = "btn btn-sm btn-primary";
      tabLlmsBtn.className = "btn btn-sm";
      renderOutputsAndValidation();
    });

    var valGenBtn = el("button", { type: "button", className: "btn btn-sm btn-primary", textContent: "Validate Generated" });
    var valCustomBtn = el("button", { type: "button", className: "btn btn-sm", textContent: "Paste Raw /llms.txt to Inspect" });
    var simSoft404Btn = el("button", {
      type: "button",
      className: "btn btn-sm",
      textContent: "Simulate SPA Soft-404 Trap",
      onClick: function () {
        state.validatorMode = "custom";
        valCustomBtn.className = "btn btn-sm btn-primary";
        valGenBtn.className = "btn btn-sm";
        customInputWrap.classList.remove("hidden");
        state.customValidateInput = "<!DOCTYPE html><html><head><title>App</title></head><body><div id=\"root\"></div><script src=\"/assets/index.js\"></script></body></html>";
        customTextarea.value = state.customValidateInput;
        renderOutputsAndValidation();
      }
    });

    valGenBtn.addEventListener("click", function () {
      state.validatorMode = "generated";
      valGenBtn.className = "btn btn-sm btn-primary";
      valCustomBtn.className = "btn btn-sm";
      customInputWrap.classList.add("hidden");
      renderOutputsAndValidation();
    });
    valCustomBtn.addEventListener("click", function () {
      state.validatorMode = "custom";
      valCustomBtn.className = "btn btn-sm btn-primary";
      valGenBtn.className = "btn btn-sm";
      customInputWrap.classList.remove("hidden");
      if (!state.customValidateInput) {
        state.customValidateInput = getOutputs().llmsTxt;
        customTextarea.value = state.customValidateInput;
      }
      renderOutputsAndValidation();
    });

    customInputWrap.appendChild(customTextarea);

    var copyBtn = el("button", {
      type: "button",
      className: "btn btn-sm",
      textContent: "Copy Output",
      onClick: function () { copyText(outputPre.textContent, copyBtn); }
    });
    var dlLlmsBtn = el("button", {
      type: "button",
      className: "btn btn-sm",
      textContent: "Download llms.txt",
      onClick: function () { downloadTextFile("llms.txt", getOutputs().llmsTxt, "text/markdown;charset=utf-8"); }
    });
    var dlFullBtn = el("button", {
      type: "button",
      className: "btn btn-sm",
      textContent: "Download llms-full.txt",
      onClick: function () { downloadTextFile("llms-full.txt", getOutputs().fullObj.text, "text/markdown;charset=utf-8"); }
    });

    var loadSaasBtn = el("button", {
      type: "button",
      className: "btn btn-sm",
      textContent: "Preset: SaaS / API",
      onClick: function () {
        state.config = cloneData(LLMS_PRESETS.saas);
        siteNameInput.value = state.config.siteName;
        summaryInput.value = state.config.summary;
        introInput.value = state.config.intro;
        renderSectionsEditor();
        renderOutputsAndValidation();
      }
    });
    var loadMcpBtn = el("button", {
      type: "button",
      className: "btn btn-sm",
      textContent: "Preset: MCP Server",
      onClick: function () {
        state.config = cloneData(LLMS_PRESETS.mcp);
        siteNameInput.value = state.config.siteName;
        summaryInput.value = state.config.summary;
        introInput.value = state.config.intro;
        renderSectionsEditor();
        renderOutputsAndValidation();
      }
    });
    var addSecBtn = el("button", {
      type: "button",
      className: "btn btn-sm btn-primary",
      textContent: "+ Add H2 Section",
      onClick: function () {
        state.config.sections.push({
          heading: "Guides",
          optional: false,
          links: [{ title: "Integration Guide", url: "https://example.com/guides", description: "How to connect and verify.", fullContent: "" }]
        });
        renderSectionsEditor();
        renderOutputsAndValidation();
      }
    });

    var layout = el("div", { className: "tool-layout" }, [
      el("div", { className: "tool-pane" }, [
        el("div", { className: "toolbar-row" }, [
          el("h2", { className: "pane-title", textContent: "1. Configure llmstxt.org Manifest" }),
          el("div", { className: "btn-group" }, [loadSaasBtn, loadMcpBtn])
        ]),
        el("div", { className: "grid-2" }, [
          el("label", { className: "field-label" }, ["H1 Site / Product Name", siteNameInput]),
          el("label", { className: "field-label" }, ["Blockquote Summary (> ...)", summaryInput])
        ]),
        el("label", { className: "field-label" }, ["Optional Intro Paragraph", introInput]),
        el("div", { className: "toolbar-row" }, [
          el("label", { className: "check-inline" }, [includeOptCheckbox, "Include ## Optional links inside llms-full.txt"]),
          addSecBtn
        ]),
        sectionsHost
      ]),
      el("div", { className: "tool-pane" }, [
        el("div", { className: "toolbar-row" }, [
          el("div", { className: "btn-group" }, [tabLlmsBtn, tabFullBtn]),
          tokenBadge
        ]),
        outputPre,
        el("div", { className: "btn-group" }, [copyBtn, dlLlmsBtn, dlFullBtn]),
        el("div", { className: "validator-box" }, [
          el("div", { className: "toolbar-row" }, [
            el("h3", { className: "pane-subtitle", textContent: "Spec & Soft-404 Validator" }),
            scoreBadge
          ]),
          el("div", { className: "btn-group" }, [valGenBtn, valCustomBtn, simSoft404Btn]),
          customInputWrap,
          soft404Banner,
          issuesList
        ])
      ])
    ]);

    container.appendChild(layout);
    renderSectionsEditor();
    renderOutputsAndValidation();
  }

  // ---------------------------------------------------------------------------
  // Tool 2: 14 AI Crawlers robots.txt Policy Builder & Diff Comparator
  // ---------------------------------------------------------------------------
  var SAMPLE_LEGACY_ROBOTS = [
    "User-agent: *",
    "Allow: /",
    "Disallow: /admin/",
    "",
    "User-agent: GPTBot",
    "Allow: /",
    "",
    "User-agent: PerplexityBot",
    "Disallow: /"
  ].join("\n");

  function mountRobotsSuite(container) {
    if (!container) return;
    clearNode(container);

    var state = {
      siteUrl: "https://example.com",
      sitemapUrl: "https://example.com/sitemap.xml",
      llmsTxtUrl: "https://example.com/llms.txt",
      wildcardMode: "allow",
      wildcardDisallowsText: "/admin/, /private/",
      botRules: Core.buildPresetBotRules("geo_optimal"),
      beforeRobotsText: SAMPLE_LEGACY_ROBOTS
    };

    var siteIn = el("input", { type: "url", className: "input", value: state.siteUrl });
    var sitemapIn = el("input", { type: "url", className: "input", value: state.sitemapUrl });
    var llmsIn = el("input", { type: "url", className: "input", value: state.llmsTxtUrl });
    var wildDisIn = el("input", { type: "text", className: "input", value: state.wildcardDisallowsText });
    var wildSelect = el("select", { className: "input" }, [
      el("option", { value: "allow", textContent: "Allow: / (with exclusions)", selected: true }),
      el("option", { value: "disallow_all", textContent: "Disallow: / (block unlisted)" }),
      el("option", { value: "none", textContent: "Omit User-agent: *" })
    ]);

    var botTableBody = el("tbody");
    var robotsPre = el("pre", { className: "code-output" });
    var beforeTextarea = el("textarea", {
      className: "textarea mono",
      rows: "7",
      placeholder: "Paste your current live robots.txt here to compute line diff & 14-bot impact..."
    }, state.beforeRobotsText);
    var diffHost = el("div", { className: "diff-view" });
    var diffStatsBadge = el("span", { className: "pill" });
    var impactBody = el("tbody");
    var warningsHost = el("ul", { className: "issue-list" });

    function getCurrentConfig() {
      return {
        siteUrl: state.siteUrl,
        sitemapUrl: state.sitemapUrl,
        llmsTxtUrl: state.llmsTxtUrl,
        wildcardMode: state.wildcardMode,
        wildcardDisallows: state.wildcardDisallowsText.split(",").map(function (s) { return s.trim(); }).filter(Boolean),
        botRules: state.botRules
      };
    }

    function renderOutputsAndDiff() {
      var generated = Core.generateRobotsTxt(getCurrentConfig());
      robotsPre.textContent = generated;

      var cmp = Core.compareRobotsTxt(state.beforeRobotsText, generated);
      diffStatsBadge.textContent = "+" + cmp.summary.added + " / -" + cmp.summary.removed + " lines · " + cmp.summary.botsChanged + " bots changed";

      clearNode(diffHost);
      cmp.diffLines.forEach(function (d) {
        var prefix = d.type === "add" ? "+ " : (d.type === "remove" ? "- " : "  ");
        var cls = d.type === "add" ? "diff-line diff-add" : (d.type === "remove" ? "diff-line diff-rem" : "diff-line");
        diffHost.appendChild(el("div", { className: cls, textContent: prefix + d.text }));
      });

      clearNode(impactBody);
      cmp.botChanges.forEach(function (b) {
        var changeLabel = b.changed ? (b.beforeStatus + " → " + b.afterStatus) : b.afterStatus + " (no change)";
        impactBody.appendChild(el("tr", { className: b.changed ? "row-changed" : "" }, [
          el("td", { textContent: b.id }),
          el("td", { textContent: b.vendor }),
          el("td", { textContent: b.roleLabel }),
          el("td", { textContent: b.beforeStatus }),
          el("td", { textContent: b.afterStatus }),
          el("td", { textContent: changeLabel })
        ]));
      });

      clearNode(warningsHost);
      if (!cmp.warnings.length) {
        warningsHost.appendChild(el("li", { className: "issue-item issue-pass" }, [
          el("span", { className: "badge-lvl", textContent: "OK" }),
          el("span", { textContent: "All AI search & user-fetch bots are reachable and Sitemap directive is present." })
        ]));
      } else {
        cmp.warnings.forEach(function (w) {
          warningsHost.appendChild(el("li", { className: "issue-item issue-warn" }, [
            el("span", { className: "badge-lvl", textContent: "NOTE" }),
            el("span", { textContent: w })
          ]));
        });
      }
    }

    function renderBotsTable() {
      clearNode(botTableBody);
      Core.AI_CRAWLERS.forEach(function (bot) {
        var rule = state.botRules[bot.id];
        var modeSel = el("select", { className: "input input-sm" }, [
          el("option", { value: "allow", textContent: "Allow", selected: rule.mode === "allow" }),
          el("option", { value: "disallow", textContent: "Disallow /", selected: rule.mode === "disallow" }),
          el("option", { value: "custom", textContent: "Custom Paths", selected: rule.mode === "custom" }),
          el("option", { value: "ignore", textContent: "Omit Rule", selected: rule.mode === "ignore" })
        ]);
        var pathsIn = el("input", {
          type: "text",
          className: "input input-sm",
          value: rule.mode === "custom" ? (rule.allowPaths || []).join(", ") : "",
          placeholder: "Allow paths e.g. /docs/, /llms.txt",
          disabled: rule.mode !== "custom"
        });
        var disIn = el("input", {
          type: "text",
          className: "input input-sm",
          value: rule.mode === "custom" ? (rule.disallowPaths || []).join(", ") : "",
          placeholder: "Disallow paths e.g. /app/",
          disabled: rule.mode !== "custom"
        });

        modeSel.addEventListener("change", function () {
          rule.mode = modeSel.value;
          if (rule.mode === "allow" && (!rule.allowPaths || !rule.allowPaths.length)) {
            rule.allowPaths = ["/"];
            rule.disallowPaths = [];
          } else if (rule.mode === "disallow") {
            rule.allowPaths = [];
            rule.disallowPaths = ["/"];
          } else if (rule.mode === "custom" && !rule.allowPaths.length && !rule.disallowPaths.length) {
            rule.allowPaths = ["/docs/", "/llms.txt"];
            rule.disallowPaths = ["/app/"];
          }
          renderBotsTable();
          renderOutputsAndDiff();
        });
        pathsIn.addEventListener("input", function () {
          rule.allowPaths = pathsIn.value.split(",").map(function (s) { return s.trim(); }).filter(Boolean);
          renderOutputsAndDiff();
        });
        disIn.addEventListener("input", function () {
          rule.disallowPaths = disIn.value.split(",").map(function (s) { return s.trim(); }).filter(Boolean);
          renderOutputsAndDiff();
        });

        var roleCls = bot.role === "training" ? "pill pill-warn" : "pill pill-success";
        botTableBody.appendChild(el("tr", null, [
          el("td", null, [
            el("strong", { textContent: bot.id }),
            el("div", { className: "muted-small", textContent: bot.vendor + " · " + bot.description })
          ]),
          el("td", null, [el("span", { className: roleCls, textContent: bot.roleLabel })]),
          el("td", null, [modeSel]),
          el("td", null, [el("div", { className: "stack-sm" }, [pathsIn, disIn])])
        ]));
      });
    }

    function applyPreset(name) {
      state.botRules = Core.buildPresetBotRules(name);
      renderBotsTable();
      renderOutputsAndDiff();
    }

    siteIn.addEventListener("input", function () {
      state.siteUrl = siteIn.value;
      var clean = state.siteUrl.replace(/\/+$/, "");
      if (clean) {
        state.sitemapUrl = clean + "/sitemap.xml";
        state.llmsTxtUrl = clean + "/llms.txt";
        sitemapIn.value = state.sitemapUrl;
        llmsIn.value = state.llmsTxtUrl;
      }
      renderOutputsAndDiff();
    });
    sitemapIn.addEventListener("input", function () { state.sitemapUrl = sitemapIn.value; renderOutputsAndDiff(); });
    llmsIn.addEventListener("input", function () { state.llmsTxtUrl = llmsIn.value; renderOutputsAndDiff(); });
    wildSelect.addEventListener("change", function () { state.wildcardMode = wildSelect.value; renderOutputsAndDiff(); });
    wildDisIn.addEventListener("input", function () { state.wildcardDisallowsText = wildDisIn.value; renderOutputsAndDiff(); });
    beforeTextarea.addEventListener("input", function () { state.beforeRobotsText = beforeTextarea.value; renderOutputsAndDiff(); });

    var copyRobotsBtn = el("button", {
      type: "button",
      className: "btn btn-sm",
      textContent: "Copy robots.txt",
      onClick: function () { copyText(robotsPre.textContent, copyRobotsBtn); }
    });
    var dlRobotsBtn = el("button", {
      type: "button",
      className: "btn btn-sm btn-primary",
      textContent: "Download robots.txt",
      onClick: function () { downloadTextFile("robots.txt", robotsPre.textContent, "text/plain;charset=utf-8"); }
    });

    var layout = el("div", { className: "tool-layout" }, [
      el("div", { className: "tool-pane" }, [
        el("h2", { className: "pane-title", textContent: "1. Strategy Presets & 14 AI Crawlers" }),
        el("div", { className: "btn-group" }, [
          el("button", { type: "button", className: "btn btn-sm btn-primary", textContent: "GEO Optimal (Search Yes / Training No)", onClick: function () { applyPreset("geo_optimal"); } }),
          el("button", { type: "button", className: "btn btn-sm", textContent: "Allow All 14 AI Bots", onClick: function () { applyPreset("allow_all_ai"); } }),
          el("button", { type: "button", className: "btn btn-sm", textContent: "Block All 14 AI Bots", onClick: function () { applyPreset("block_all_ai"); } }),
          el("button", { type: "button", className: "btn btn-sm", textContent: "Docs-Only AI Search", onClick: function () { applyPreset("docs_only_search"); } })
        ]),
        el("div", { className: "grid-2" }, [
          el("label", { className: "field-label" }, ["Canonical Site URL", siteIn]),
          el("label", { className: "field-label" }, ["Sitemap URL", sitemapIn])
        ]),
        el("div", { className: "grid-2" }, [
          el("label", { className: "field-label" }, ["llms.txt Reference URL", llmsIn]),
          el("label", { className: "field-label" }, ["Wildcard (User-agent: *)", wildSelect])
        ]),
        el("label", { className: "field-label" }, ["Wildcard Disallow Paths (comma-separated)", wildDisIn]),
        el("div", { className: "table-wrap" }, [
          el("table", { className: "data-table" }, [
            el("thead", null, [
              el("tr", null, [
                el("th", { textContent: "AI Crawler (14)" }),
                el("th", { textContent: "Role" }),
                el("th", { textContent: "Policy" }),
                el("th", { textContent: "Custom Paths" })
              ])
            ]),
            botTableBody
          ])
        ])
      ]),
      el("div", { className: "tool-pane" }, [
        el("div", { className: "toolbar-row" }, [
          el("h2", { className: "pane-title", textContent: "2. Generated robots.txt & Live Diff" }),
          el("div", { className: "btn-group" }, [copyRobotsBtn, dlRobotsBtn])
        ]),
        robotsPre,
        warningsHost,
        el("div", { className: "validator-box" }, [
          el("div", { className: "toolbar-row" }, [
            el("h3", { className: "pane-subtitle", textContent: "Before vs After Diff Comparator" }),
            diffStatsBadge
          ]),
          el("label", { className: "field-label" }, ["Existing robots.txt (Baseline)", beforeTextarea]),
          diffHost,
          el("h4", { className: "pane-subtitle", textContent: "14-Bot Effective Policy Comparison" }),
          el("div", { className: "table-wrap" }, [
            el("table", { className: "data-table compact" }, [
              el("thead", null, [
                el("tr", null, [
                  el("th", { textContent: "Bot" }),
                  el("th", { textContent: "Vendor" }),
                  el("th", { textContent: "Category" }),
                  el("th", { textContent: "Before" }),
                  el("th", { textContent: "After" }),
                  el("th", { textContent: "Delta" })
                ])
              ]),
              impactBody
            ])
          ])
        ])
      ])
    ]);

    container.appendChild(layout);
    renderBotsTable();
    renderOutputsAndDiff();
  }

  // ---------------------------------------------------------------------------
  // Tool 3: Schema.org JSON-LD Generator & Validator
  // ---------------------------------------------------------------------------
  var SCHEMA_DEFAULT = {
    mode: "Graph",
    software: {
      name: "DevPulse GEO Readiness Suite",
      applicationCategory: "DeveloperApplication",
      operatingSystem: "Web, macOS, Windows, Linux",
      url: "https://allengoldon.github.io/llms-txt-geo-tools/",
      price: "0",
      priceCurrency: "USD",
      softwareVersion: "1.0.0",
      description: "Client-side llms.txt generator, 14-bot robots.txt comparator, and Schema.org JSON-LD validator.",
      featureList: "llms.txt & llms-full.txt generator, Soft-404 detector, 14 AI crawler robots.txt diff, JSON-LD validator"
    },
    organization: {
      name: "DevPulse Labs",
      url: "https://github.com/allengoldon",
      logo: "https://allengoldon.github.io/llms-txt-geo-tools/assets/icon.svg",
      email: "support@example.com",
      description: "Developer tools and technical SEO automation studio.",
      sameAs: "https://github.com/allengoldon\nhttps://apify.com/devpulse_labs"
    },
    faq: {
      items: [
        {
          question: "What is llms.txt and why does it matter for AI search?",
          answer: "llms.txt is a standardized Markdown index at /llms.txt proposed by llmstxt.org that gives LLM crawlers concise links and summaries without parsing heavy HTML navigation."
        },
        {
          question: "Should I allow OAI-SearchBot while blocking GPTBot?",
          answer: "Yes, if you want visibility and citations in ChatGPT Search without allowing bulk model pre-training crawls."
        }
      ]
    }
  };

  function mountSchemaSuite(container) {
    if (!container) return;
    clearNode(container);

    var state = {
      config: cloneData(SCHEMA_DEFAULT),
      outputFormat: "script",
      validatorMode: "generated",
      customJsonInput: ""
    };

    var modeSelect = el("select", { className: "input" }, [
      el("option", { value: "Graph", textContent: "Combined @graph (Org + Software + FAQPage)", selected: true }),
      el("option", { value: "SoftwareApplication", textContent: "SoftwareApplication" }),
      el("option", { value: "FAQPage", textContent: "FAQPage" }),
      el("option", { value: "Organization", textContent: "Organization" })
    ]);

    var swName = el("input", { type: "text", className: "input", value: state.config.software.name });
    var swCat = el("input", { type: "text", className: "input", value: state.config.software.applicationCategory });
    var swOs = el("input", { type: "text", className: "input", value: state.config.software.operatingSystem });
    var swUrl = el("input", { type: "url", className: "input", value: state.config.software.url });
    var swPrice = el("input", { type: "text", className: "input", value: state.config.software.price });
    var swCurrency = el("input", { type: "text", className: "input", value: state.config.software.priceCurrency });
    var swVer = el("input", { type: "text", className: "input", value: state.config.software.softwareVersion });
    var swDesc = el("textarea", { className: "textarea", rows: "2" }, state.config.software.description);
    var swFeats = el("input", { type: "text", className: "input", value: state.config.software.featureList });

    var orgName = el("input", { type: "text", className: "input", value: state.config.organization.name });
    var orgUrl = el("input", { type: "url", className: "input", value: state.config.organization.url });
    var orgLogo = el("input", { type: "url", className: "input", value: state.config.organization.logo });
    var orgSameAs = el("textarea", { className: "textarea", rows: "2" }, state.config.organization.sameAs);

    var faqHost = el("div", { className: "stack-sm" });
    var outputPre = el("pre", { className: "code-output" });
    var scoreBadge = el("span", { className: "pill" });
    var typesBadge = el("span", { className: "pill" });
    var checksList = el("ul", { className: "issue-list" });
    var customWrap = el("div", { className: "hidden" });
    var customTextarea = el("textarea", {
      className: "textarea mono",
      rows: "7",
      placeholder: "Paste JSON-LD or <script type=\"application/ld+json\">...</script> snippet to validate..."
    });

    function renderFaqEditor() {
      clearNode(faqHost);
      state.config.faq.items.forEach(function (item, idx) {
        var qIn = el("input", { type: "text", className: "input", value: item.question, placeholder: "Question" });
        var aIn = el("textarea", { className: "textarea", rows: "2", placeholder: "Accepted Answer" }, item.answer);
        qIn.addEventListener("input", function () { item.question = qIn.value; renderOutputAndValidation(); });
        aIn.addEventListener("input", function () { item.answer = aIn.value; renderOutputAndValidation(); });

        var delBtn = el("button", {
          type: "button",
          className: "btn btn-sm",
          textContent: "Remove Q&A",
          onClick: function () {
            state.config.faq.items.splice(idx, 1);
            renderFaqEditor();
            renderOutputAndValidation();
          }
        });

        faqHost.appendChild(el("div", { className: "link-row" }, [
          el("label", { className: "field-label" }, ["Question " + (idx + 1), qIn]),
          el("label", { className: "field-label" }, ["Accepted Answer", aIn]),
          el("div", { className: "row-actions" }, [delBtn])
        ]));
      });
    }

    function renderOutputAndValidation() {
      var res = Core.generateJsonLd(state.config);
      outputPre.textContent = state.outputFormat === "script" ? res.scriptTag : res.jsonString;

      var target = state.validatorMode === "custom" ? state.customJsonInput : res.jsonString;
      var val = Core.validateJsonLd(target);

      scoreBadge.textContent = "Validation: " + val.score + "/100 (" + (val.valid ? "VALID" : "INVALID") + ")";
      scoreBadge.className = "pill " + (val.valid ? "pill-success" : "pill-danger");
      typesBadge.textContent = val.detectedTypes.length ? val.detectedTypes.join(", ") : "No @type";

      clearNode(checksList);
      val.checks.forEach(function (chk) {
        var cls = chk.level === "error" ? "issue-error" : (chk.level === "warn" ? "issue-warn" : "issue-pass");
        checksList.appendChild(el("li", { className: "issue-item " + cls }, [
          el("span", { className: "badge-lvl", textContent: chk.level.toUpperCase() }),
          el("span", { textContent: "[" + chk.field + "] " + chk.message })
        ]));
      });
    }

    [
      [swName, function (v) { state.config.software.name = v; }],
      [swCat, function (v) { state.config.software.applicationCategory = v; }],
      [swOs, function (v) { state.config.software.operatingSystem = v; }],
      [swUrl, function (v) { state.config.software.url = v; }],
      [swPrice, function (v) { state.config.software.price = v; }],
      [swCurrency, function (v) { state.config.software.priceCurrency = v; }],
      [swVer, function (v) { state.config.software.softwareVersion = v; }],
      [swDesc, function (v) { state.config.software.description = v; }],
      [swFeats, function (v) { state.config.software.featureList = v; }],
      [orgName, function (v) { state.config.organization.name = v; }],
      [orgUrl, function (v) { state.config.organization.url = v; }],
      [orgLogo, function (v) { state.config.organization.logo = v; }],
      [orgSameAs, function (v) { state.config.organization.sameAs = v; }]
    ].forEach(function (pair) {
      pair[0].addEventListener("input", function () {
        pair[1](pair[0].value);
        renderOutputAndValidation();
      });
    });

    modeSelect.addEventListener("change", function () {
      state.config.mode = modeSelect.value;
      renderOutputAndValidation();
    });

    customTextarea.addEventListener("input", function () {
      state.customJsonInput = customTextarea.value;
      renderOutputAndValidation();
    });

    var fmtScriptBtn = el("button", { type: "button", className: "btn btn-sm btn-primary", textContent: "<script> Embed" });
    var fmtRawBtn = el("button", { type: "button", className: "btn btn-sm", textContent: "Raw JSON-LD" });
    fmtScriptBtn.addEventListener("click", function () {
      state.outputFormat = "script";
      fmtScriptBtn.className = "btn btn-sm btn-primary";
      fmtRawBtn.className = "btn btn-sm";
      renderOutputAndValidation();
    });
    fmtRawBtn.addEventListener("click", function () {
      state.outputFormat = "raw";
      fmtRawBtn.className = "btn btn-sm btn-primary";
      fmtScriptBtn.className = "btn btn-sm";
      renderOutputAndValidation();
    });

    var valGenBtn = el("button", { type: "button", className: "btn btn-sm btn-primary", textContent: "Validate Generated" });
    var valPasteBtn = el("button", { type: "button", className: "btn btn-sm", textContent: "Paste Custom JSON-LD" });
    valGenBtn.addEventListener("click", function () {
      state.validatorMode = "generated";
      valGenBtn.className = "btn btn-sm btn-primary";
      valPasteBtn.className = "btn btn-sm";
      customWrap.classList.add("hidden");
      renderOutputAndValidation();
    });
    valPasteBtn.addEventListener("click", function () {
      state.validatorMode = "custom";
      valPasteBtn.className = "btn btn-sm btn-primary";
      valGenBtn.className = "btn btn-sm";
      customWrap.classList.remove("hidden");
      if (!state.customJsonInput) {
        state.customJsonInput = Core.generateJsonLd(state.config).jsonString;
        customTextarea.value = state.customJsonInput;
      }
      renderOutputAndValidation();
    });

    customWrap.appendChild(customTextarea);

    var copyBtn = el("button", {
      type: "button",
      className: "btn btn-sm",
      textContent: "Copy Output",
      onClick: function () { copyText(outputPre.textContent, copyBtn); }
    });
    var dlBtn = el("button", {
      type: "button",
      className: "btn btn-sm btn-primary",
      textContent: "Download schema.jsonld",
      onClick: function () {
        downloadTextFile("schema.jsonld", Core.generateJsonLd(state.config).jsonString, "application/ld+json;charset=utf-8");
      }
    });
    var addFaqBtn = el("button", {
      type: "button",
      className: "btn btn-sm btn-primary",
      textContent: "+ Add FAQ Item",
      onClick: function () {
        state.config.faq.items.push({ question: "New Question?", answer: "Clear, factual answer for AI citations." });
        renderFaqEditor();
        renderOutputAndValidation();
      }
    });

    var layout = el("div", { className: "tool-layout" }, [
      el("div", { className: "tool-pane" }, [
        el("h2", { className: "pane-title", textContent: "1. Schema.org Entity Builder" }),
        el("label", { className: "field-label" }, ["Schema Output Mode", modeSelect]),
        el("div", { className: "subcard" }, [
          el("h3", { className: "pane-subtitle", textContent: "SoftwareApplication" }),
          el("div", { className: "grid-2" }, [
            el("label", { className: "field-label" }, ["App Name", swName]),
            el("label", { className: "field-label" }, ["Application Category", swCat])
          ]),
          el("div", { className: "grid-2" }, [
            el("label", { className: "field-label" }, ["Operating System", swOs]),
            el("label", { className: "field-label" }, ["App URL", swUrl])
          ]),
          el("div", { className: "grid-3" }, [
            el("label", { className: "field-label" }, ["Price", swPrice]),
            el("label", { className: "field-label" }, ["Currency (ISO)", swCurrency]),
            el("label", { className: "field-label" }, ["Version", swVer])
          ]),
          el("label", { className: "field-label" }, ["Description", swDesc]),
          el("label", { className: "field-label" }, ["Features (comma-separated)", swFeats])
        ]),
        el("div", { className: "subcard" }, [
          el("h3", { className: "pane-subtitle", textContent: "Organization" }),
          el("div", { className: "grid-2" }, [
            el("label", { className: "field-label" }, ["Organization Name", orgName]),
            el("label", { className: "field-label" }, ["Organization URL", orgUrl])
          ]),
          el("label", { className: "field-label" }, ["Logo URL", orgLogo]),
          el("label", { className: "field-label" }, ["sameAs Profile URLs (one per line)", orgSameAs])
        ]),
        el("div", { className: "subcard" }, [
          el("div", { className: "toolbar-row" }, [
            el("h3", { className: "pane-subtitle", textContent: "FAQPage Questions" }),
            addFaqBtn
          ]),
          faqHost
        ])
      ]),
      el("div", { className: "tool-pane" }, [
        el("div", { className: "toolbar-row" }, [
          el("div", { className: "btn-group" }, [fmtScriptBtn, fmtRawBtn]),
          el("div", { className: "btn-group" }, [copyBtn, dlBtn])
        ]),
        outputPre,
        el("div", { className: "validator-box" }, [
          el("div", { className: "toolbar-row" }, [
            el("h3", { className: "pane-subtitle", textContent: "Real-Time JSON-LD Validator" }),
            el("div", { className: "btn-group" }, [typesBadge, scoreBadge])
          ]),
          el("div", { className: "btn-group" }, [valGenBtn, valPasteBtn]),
          customWrap,
          checksList
        ])
      ])
    ]);

    container.appendChild(layout);
    renderFaqEditor();
    renderOutputAndValidation();
  }

  // ---------------------------------------------------------------------------
  // Hub Switcher & Boot
  // ---------------------------------------------------------------------------
  function mountSuiteById(suiteId, mountEl) {
    if (suiteId === "llms") mountLlmsSuite(mountEl);
    else if (suiteId === "robots") mountRobotsSuite(mountEl);
    else if (suiteId === "schema") mountSchemaSuite(mountEl);
  }

  function init() {
    initThemeToggle();
    var pageType = document.body ? document.body.getAttribute("data-tool-page") : "";

    var hubMount = document.getElementById("geo-hub-mount");
    var tabs = document.querySelectorAll("[data-geo-tab]");
    if (hubMount && tabs.length) {
      tabs.forEach(function (tabBtn) {
        tabBtn.addEventListener("click", function () {
          var targetId = tabBtn.getAttribute("data-geo-tab");
          tabs.forEach(function (other) {
            other.classList.toggle("active", other === tabBtn);
            other.setAttribute("aria-selected", other === tabBtn ? "true" : "false");
          });
          mountSuiteById(targetId, hubMount);
        });
      });
      mountSuiteById("llms", hubMount);
    }

    if (pageType === "llms" || pageType === "robots" || pageType === "schema") {
      var dedicatedMount = document.getElementById("geo-tool-mount");
      if (dedicatedMount) {
        mountSuiteById(pageType, dedicatedMount);
      }
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
