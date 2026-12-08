(function () {
  "use strict";

  var Core = typeof GeoCore !== "undefined" ? GeoCore : require("../src/js/geo-core.js");
  var passed = 0;

  function assert(cond, msg) {
    if (!cond) {
      throw new Error("ASSERTION_FAILED: " + msg);
    }
  }

  function assertEqual(actual, expected, msg) {
    if (actual !== expected) {
      throw new Error("ASSERTION_FAILED: " + msg + " (expected=" + JSON.stringify(expected) + ", actual=" + JSON.stringify(actual) + ")");
    }
  }

  // Test 1: llms.txt & llms-full.txt generation + Optional section handling
  (function testLlmsGeneration() {
    var cfg = {
      siteName: "TestDocs",
      summary: "Concise developer docs for testing.",
      intro: "Canonical reference.",
      sections: [
        {
          heading: "Core",
          optional: false,
          links: [
            { title: "Start", url: "https://docs.example.com/start", description: "Start here", fullContent: "Step 1: install." }
          ]
        },
        {
          heading: "Archive",
          optional: true,
          links: [
            { title: "Legacy", url: "https://docs.example.com/legacy", description: "Old API", fullContent: "Deprecated." }
          ]
        }
      ]
    };

    var llms = Core.generateLlmsTxt(cfg);
    assert(llms.indexOf("# TestDocs\n") === 0, "llms.txt should start with H1");
    assert(llms.indexOf("> Concise developer docs for testing.") !== -1, "llms.txt should include blockquote");
    assert(llms.indexOf("## Optional") !== -1, "optional section should normalize to ## Optional");
    assert(llms.indexOf("- [Start](https://docs.example.com/start): Start here") !== -1, "llms.txt link line format");

    var fullWithoutOpt = Core.generateLlmsFullTxt(cfg, { includeOptional: false });
    assertEqual(fullWithoutOpt.includedLinks, 1, "llms-full without optional includes 1 link");
    assertEqual(fullWithoutOpt.skippedOptionalLinks, 1, "llms-full without optional skips 1 link");
    assert(fullWithoutOpt.text.indexOf("Step 1: install.") !== -1, "fullContent should be embedded");
    assert(fullWithoutOpt.text.indexOf("Deprecated.") === -1, "Optional content excluded by default");

    var fullWithOpt = Core.generateLlmsFullTxt(cfg, { includeOptional: true });
    assertEqual(fullWithOpt.includedLinks, 2, "llms-full with optional includes 2 links");
    assert(fullWithOpt.text.indexOf("Deprecated.") !== -1, "Optional content included when enabled");
    passed++;
  })();

  // Test 2: llms.txt validator + Soft-404 SPA HTML detection
  (function testLlmsValidatorAndSoft404() {
    var validDoc = [
      "# Acme API",
      "",
      "> Fast API platform.",
      "",
      "## Docs",
      "",
      "- [Quickstart](https://acme.example.com/docs): Setup in 2 minutes"
    ].join("\n");
    var okRes = Core.validateLlmsTxt(validDoc);
    assertEqual(okRes.valid, true, "Valid llms.txt passes");
    assertEqual(okRes.soft404Detected, false, "Valid llms.txt has no soft-404");
    assert(okRes.score >= 95, "Valid llms.txt score >= 95");

    var spaFallback = "<!DOCTYPE html><html><head><title>Acme</title></head><body><div id=\"root\"></div><script src=\"/main.js\"></script></body></html>";
    var spaRes = Core.validateLlmsTxt(spaFallback);
    assertEqual(spaRes.valid, false, "SPA HTML fallback must fail");
    assertEqual(spaRes.soft404Detected, true, "SPA HTML fallback must trigger soft404Detected");
    assert(spaRes.issues.some(function (i) { return i.code === "SOFT_404_HTML_SHELL"; }), "Must emit SOFT_404_HTML_SHELL");

    var text404 = "Error 404 Not Found: Cannot GET /llms.txt";
    var text404Res = Core.validateLlmsTxt(text404);
    assertEqual(text404Res.soft404Detected, true, "Plaintext 404 triggers soft404Detected");

    var badGrammar = "## Docs\n- broken link line\n";
    var badRes = Core.validateLlmsTxt(badGrammar);
    assertEqual(badRes.valid, false, "Missing H1 and broken link fails");
    assert(badRes.issues.some(function (i) { return i.code === "MISSING_H1"; }), "Must report MISSING_H1");
    assert(badRes.issues.some(function (i) { return i.code === "INVALID_LINK_SYNTAX"; }), "Must report INVALID_LINK_SYNTAX");
    passed++;
  })();

  // Test 3: 14 AI Crawlers Registry + Presets + Policy Evaluation
  (function test14AiCrawlersAndPresets() {
    assertEqual(Core.AI_CRAWLERS.length, 14, "Registry must contain exactly 14 AI crawlers");
    var requiredBots = ["OAI-SearchBot", "ChatGPT-User", "ClaudeBot", "PerplexityBot", "GPTBot", "Google-Extended"];
    var ids = Core.AI_CRAWLERS.map(function (b) { return b.id; });
    requiredBots.forEach(function (bot) {
      assert(ids.indexOf(bot) !== -1, "Required crawler present: " + bot);
    });

    var geoTxt = Core.generateRobotsTxt({
      siteUrl: "https://example.com",
      botRules: Core.buildPresetBotRules("geo_optimal")
    });
    assert(geoTxt.indexOf("User-agent: OAI-SearchBot\nAllow: /") !== -1, "OAI-SearchBot allowed in geo_optimal");
    assert(geoTxt.indexOf("User-agent: GPTBot\nDisallow: /") !== -1, "GPTBot disallowed in geo_optimal");
    assert(geoTxt.indexOf("Sitemap: https://example.com/sitemap.xml") !== -1, "Sitemap appended");

    var evalRes = Core.evaluateBotPolicies(geoTxt);
    var map = {};
    evalRes.policies.forEach(function (p) { map[p.id] = p; });
    assertEqual(map["OAI-SearchBot"].status, "allowed", "OAI-SearchBot status allowed");
    assertEqual(map["ChatGPT-User"].status, "allowed", "ChatGPT-User status allowed");
    assertEqual(map["PerplexityBot"].status, "allowed", "PerplexityBot status allowed");
    assertEqual(map["GPTBot"].status, "blocked", "GPTBot status blocked");
    assertEqual(map["ClaudeBot"].status, "blocked", "ClaudeBot status blocked");
    assertEqual(map["Google-Extended"].status, "blocked", "Google-Extended status blocked");
    passed++;
  })();

  // Test 4: robots.txt Diff Comparator & Wildcard Override Detection
  (function testRobotsDiffComparator() {
    var legacy = "User-agent: *\nDisallow: /\n\nUser-agent: PerplexityBot\nDisallow: /\n";
    var nextTxt = Core.generateRobotsTxt({
      siteUrl: "https://example.com",
      wildcardMode: "allow",
      wildcardDisallows: ["/admin/"],
      botRules: Core.buildPresetBotRules("geo_optimal")
    });

    var cmp = Core.compareRobotsTxt(legacy, nextTxt);
    assert(cmp.summary.added > 0, "Diff should record added lines");
    assert(cmp.summary.removed > 0, "Diff should record removed lines");
    assert(cmp.summary.botsChanged >= 6, "At least search bots changed from implicit_blocked/blocked to allowed");

    var legacyEval = Core.evaluateBotPolicies(legacy);
    assert(legacyEval.warnings.some(function (w) { return w.indexOf("User-agent: *") !== -1; }), "Legacy wildcard Disallow / should warn");
    passed++;
  })();

  // Test 5: Schema.org JSON-LD Generator & Validator
  (function testSchemaJsonLd() {
    var graphOut = Core.generateJsonLd({
      mode: "Graph",
      software: {
        name: "GEO Tool",
        applicationCategory: "DeveloperApplication",
        operatingSystem: "Web",
        url: "https://example.com/tool",
        price: "0",
        priceCurrency: "USD"
      },
      organization: {
        name: "DevPulse Labs",
        url: "https://example.com",
        sameAs: "https://github.com/allengoldon"
      },
      faq: {
        items: [{ question: "Is it free?", answer: "Yes, 100% free." }]
      }
    });

    assertEqual(graphOut.object["@context"], "https://schema.org", "Context must be https://schema.org");
    assertEqual(graphOut.object["@graph"].length, 3, "Graph must include 3 entities");
    assert(graphOut.scriptTag.indexOf('<script type="application/ld+json">') === 0, "Script wrapper generated");

    var valFromScript = Core.validateJsonLd(graphOut.scriptTag);
    assertEqual(valFromScript.valid, true, "Generated @graph script tag must validate cleanly");
    assertEqual(valFromScript.score, 100, "Clean @graph should score 100");
    assert(valFromScript.detectedTypes.indexOf("SoftwareApplication") !== -1, "Detects SoftwareApplication");
    assert(valFromScript.detectedTypes.indexOf("FAQPage") !== -1, "Detects FAQPage");
    assert(valFromScript.detectedTypes.indexOf("Organization") !== -1, "Detects Organization");

    var badJson = Core.validateJsonLd("{broken json");
    assertEqual(badJson.valid, false, "Malformed JSON fails");
    assertEqual(badJson.score, 0, "Malformed JSON scores 0");

    var badFaq = Core.validateJsonLd(JSON.stringify({
      "@context": "https://schema.org",
      "@type": "FAQPage",
      "mainEntity": []
    }));
    assertEqual(badFaq.valid, false, "Empty FAQPage mainEntity fails");
    passed++;
  })();

  print("ALL_JS_TESTS_PASSED=" + passed);
})();
