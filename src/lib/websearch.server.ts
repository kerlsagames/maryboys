/**
 * Tiny web search helper so bet settlement isn't limited to a model's memory.
 * DuckDuckGo's HTML endpoint needs no key, so any sport the club bets on —
 * table tennis, esports, darts, obscure leagues — can be looked up for real.
 */

export type WebHit = { title: string; url: string; snippet: string };

const TIMEOUT_MS = 9000;

function stripTags(value: string) {
  return value
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#x27;|&#39;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/\s+/g, " ")
    .trim();
}

/** Search the web and return the top text snippets. Never throws. */
export async function searchWeb(query: string, limit = 6): Promise<WebHit[]> {
  const endpoints = [
    `https://html.duckduckgo.com/html/?q=${encodeURIComponent(query)}`,
    // Reader proxy in front of DuckDuckGo: returns clean markdown and works when the
    // raw endpoint answers with a bot check.
    `https://r.jina.ai/https://duckduckgo.com/html/?q=${encodeURIComponent(query)}`,
    `https://lite.duckduckgo.com/lite/?q=${encodeURIComponent(query)}`,
  ];

  for (const endpoint of endpoints) {
    try {
      // The reader proxy rejects browser-looking requests, search engines expect them.
      const viaProxy = endpoint.startsWith("https://r.jina.ai");
      const response = await fetch(endpoint, {
        headers: viaProxy
          ? { Accept: "text/plain" }
          : {
              "User-Agent":
                "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122 Safari/537.36",
              "Accept-Language": "en-AU,en;q=0.9",
            },
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
      if (!response.ok) {
        console.error("web search endpoint refused", endpoint, response.status);
        continue;
      }
      const html = await response.text();
      // The reader proxy hands back markdown, not HTML — pass it through as one hit.
      if (viaProxy) {
        const markdown = html
          .replace(/!\[[^\]]*\]\([^)]*\)/g, " ")
          .replace(/\(https:\/\/duckduckgo\.com\/l\/[^)]*\)/g, " ")
          .replace(/[ \t]+/g, " ")
          .replace(/\n{2,}/g, "\n")
          .trim();
        if (markdown.length > 120) return [{ title: query, url: endpoint, snippet: markdown.slice(0, 4000) }];
        continue;
      }

      // Rate-limit / bot pages carry no results — try the next engine instead.
      if (/anomaly-modal|unusual traffic|automated queries|captcha/i.test(html) && html.length < 40000) continue;

      const hits: WebHit[] = [];


      // Result blocks on the html endpoint.
      const linkPattern = /<a[^>]+class="[^"]*result__a[^"]*"[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/gi;
      const snippetPattern = /class="[^"]*result__snippet[^"]*"[^>]*>([\s\S]*?)<\/a>/gi;
      const snippets: string[] = [];
      let snippetMatch: RegExpExecArray | null;
      while ((snippetMatch = snippetPattern.exec(html))) snippets.push(stripTags(snippetMatch[1] ?? ""));

      let linkMatch: RegExpExecArray | null;
      let index = 0;
      while ((linkMatch = linkPattern.exec(html)) && hits.length < limit) {
        hits.push({
          title: stripTags(linkMatch[2] ?? ""),
          url: (linkMatch[1] ?? "").slice(0, 300),
          snippet: snippets[index] ?? "",
        });
        index += 1;
      }

      // Bing result blocks: split on the result class and read each chunk.
      if (!hits.length && /b_algo/.test(html)) {
        for (const chunk of html.split(/class="b_algo"/).slice(1)) {
          if (hits.length >= limit) break;
          const link = /<a[^>]+href="(https?:[^"]+)"[^>]*>([\s\S]*?)<\/a>/i.exec(chunk);
          if (!link) continue;
          const afterHeading = chunk.slice(chunk.indexOf("</h2>") + 5, 4000);
          hits.push({
            title: stripTags(link[2] ?? ""),
            url: (link[1] ?? "").slice(0, 300),
            snippet: stripTags(afterHeading).slice(0, 500),
          });
        }
      }

      // Lite endpoint: no result classes at all, so hand back the page text.
      if (!hits.length && endpoint.includes("lite.duckduckgo")) {
        const text = stripTags(html);
        const trimmed = text.slice(text.indexOf(query) + query.length);
        if (trimmed.length > 80) hits.push({ title: query, url: endpoint, snippet: trimmed.slice(0, 1500) });
      }


      if (hits.length) return hits;
    } catch (error) {
      console.error("web search failed", endpoint, error);
    }
  }
  return [];
}

/** Pull the readable text out of one result page. Never throws. */
export async function fetchPageText(url: string, limit = 3000): Promise<string> {
  try {
    const response = await fetch(url, {
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122 Safari/537.36",
        "Accept-Language": "en-AU,en;q=0.9",
      },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!response.ok) return await readViaProxy(url, limit);
    const html = await response.text();
    const body = html
      .replace(/<script[\s\S]*?<\/script>/gi, " ")
      .replace(/<style[\s\S]*?<\/style>/gi, " ");
    return stripTags(body).slice(0, limit);
  } catch {
    return await readViaProxy(url, limit);
  }
}

/** Last resort page read through the reader proxy, for sites that block us outright. */
async function readViaProxy(url: string, limit: number): Promise<string> {
  try {
    const response = await fetch(`https://r.jina.ai/${url}`, { signal: AbortSignal.timeout(TIMEOUT_MS) });
    if (!response.ok) return "";
    return (await response.text()).slice(0, limit);
  } catch {
    return "";
  }
}

/** Run several searches at once and flatten the snippets into one block of text. */
export async function searchContext(queries: string[], perQuery = 5, readPages = 0): Promise<string> {
  const rounds = await Promise.all(
    queries.filter(Boolean).slice(0, 3).map((query) => searchWeb(query, perQuery)),
  );

  const seen = new Set<string>();
  const lines: string[] = [];
  rounds.forEach((hits, round) => {
    const query = queries[round];
    if (!hits.length) return;
    lines.push(`Search: ${query}`);
    for (const hit of hits) {
      const key = `${hit.title}|${hit.snippet}`.slice(0, 160);
      if (seen.has(key)) continue;
      seen.add(key);
      lines.push(`- ${hit.title} — ${hit.snippet}`.slice(0, 600));
    }
    lines.push("");
  });
  // Snippets often stop short of the final score, so read the most promising pages.
  if (readPages > 0) {
    const candidates = rounds
      .flat()
      .filter((hit) => /score|result|match|live|stat|fixture|vs/i.test(`${hit.title} ${hit.url}`))
      .slice(0, readPages);
    const pages = await Promise.all(candidates.map((hit) => fetchPageText(hit.url, 2500)));
    pages.forEach((text, index) => {
      if (!text) return;
      lines.push(`Page: ${candidates[index]!.url}`, text, "");
    });
  }

  return lines.join("\n").trim();
}
