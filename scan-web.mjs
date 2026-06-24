#!/usr/bin/env node

/**
 * scan-web.mjs — Layer B: WebFetch careers scanner
 *
 * Covers companies not reachable via Greenhouse/Ashby/Lever APIs.
 * Fetches each company's careers_url, extracts visible text, and
 * matches against the title_filter from portals.yml.
 *
 * Usage:
 *   node scan-web.mjs              # scan all non-API companies
 *   node scan-web.mjs --dry-run    # preview without writing files
 *   node scan-web.mjs --limit 30   # scan first N companies only
 *   node scan-web.mjs --company "La Marzocco"
 */

import { readFileSync, writeFileSync, appendFileSync, existsSync } from 'fs';
import yaml from 'js-yaml';
const parseYaml = yaml.load;

const PORTALS_PATH      = 'portals.yml';
const SCAN_HISTORY_PATH = 'data/scan-history.tsv';
const PIPELINE_PATH     = 'data/pipeline.md';
const APPLICATIONS_PATH = 'data/applications.md';

const CONCURRENCY     = 5;   // lower than API scan — polite to servers
const FETCH_TIMEOUT   = 12_000;
const DEFAULT_LIMIT   = 200; // cover all tracked non-API companies (was 60 — silently cut off sectors 4+)
const UA              = 'Mozilla/5.0 (compatible; career-ops-scanner/1.0)';

// ── API detection (mirrors scan.mjs) ──

function hasApi(company) {
  if (company.api) return true;
  const url = company.careers_url || '';
  if (/jobs\.ashbyhq\.com\//.test(url)) return true;
  if (/jobs\.lever\.co\//.test(url)) return true;
  if (/job-boards(?:\.eu)?\.greenhouse\.io\//.test(url)) return true;
  return false;
}

// ── ATS platform detection ──
// Many careers pages are SPAs. If we can detect the underlying ATS, hit its API directly.

function detectAts(company) {
  const url = (company.careers_url || '').toLowerCase();
  const query = (company.scan_query || '').toLowerCase();
  const notes = (company.notes || '').toLowerCase();
  const hint  = url + ' ' + query + ' ' + notes;

  // Personio — common for DACH companies
  // Canonical URL pattern: https://{slug}.jobs.personio.de or https://{slug}.jobs.personio.com
  const personioMatch = url.match(/([a-z0-9-]+)\.jobs\.personio\.(de|com)/);
  if (personioMatch) {
    const host = `https://${personioMatch[1]}.jobs.personio.${personioMatch[2]}`;
    return {
      type: 'personio',
      url: `${host}/xml`,   // structured feed (preferred)
      htmlUrl: `${host}/`,  // server-rendered board (fallback when /xml is disabled)
      slug: personioMatch[1],
    };
  }

  // TeamTailor — common for Scandinavian / EU scale-ups
  const ttMatch = url.match(/([a-z0-9-]+)\.teamtailor\.com/);
  if (ttMatch) {
    return {
      type: 'teamtailor',
      url: `https://api.teamtailor.com/v1/jobs?include=department&fields[jobs]=title,human-status,remote-status,internal&page[size]=50`,
      slug: ttMatch[1],
      host: `${ttMatch[1]}.teamtailor.com`,
    };
  }

  // Recruitee — common in EU
  const recruiteeMatch = url.match(/([a-z0-9-]+)\.recruitee\.com/);
  if (recruiteeMatch) {
    return {
      type: 'recruitee',
      url: `https://${recruiteeMatch[1]}.recruitee.com/api/offers/`,
      slug: recruiteeMatch[1],
    };
  }

  // BambooHR
  const bambooMatch = url.match(/([a-z0-9-]+)\.bamboohr\.com/);
  if (bambooMatch) {
    return {
      type: 'bamboohr',
      url: `https://${bambooMatch[1]}.bamboohr.com/jobs/embed2.php`,
      slug: bambooMatch[1],
    };
  }

  // Workday — parse tenant + site from URL, hit Workday CXS Jobs API (POST)
  const workdayMatch = url.match(/([a-z0-9]+)\.(wd\d+)\.myworkdayjobs\.com\/([^/?#]+)/);
  if (workdayMatch) {
    const [, tenant, wd, site] = workdayMatch;
    const host = `https://${tenant}.${wd}.myworkdayjobs.com`;
    return {
      type: 'workday',
      url: `${host}/wday/cxs/${tenant}/${site}/jobs`,
      host,
      site,
      slug: tenant,
    };
  }

  return null; // Fall back to HTML fetch
}

// ── Title filter (same logic as scan.mjs) ──

function buildTitleFilter(titleFilter) {
  const positive = (titleFilter?.positive || []).map(k => k.toLowerCase());
  const negative = (titleFilter?.negative || []).map(k => k.toLowerCase());
  return (title) => {
    const lower = title.toLowerCase();
    const hit = positive.length === 0 || positive.some(k => lower.includes(k));
    const blocked = negative.some(k => lower.includes(k));
    return hit && !blocked;
  };
}

// ── HTML → plain text (strip tags, decode entities) ──

function htmlToText(html) {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    // Preserve structure: convert block-level boundaries to newlines BEFORE
    // stripping tags. Without this, every job title collapses onto one giant
    // line and extractTitles (which splits on newlines/bullets) finds nothing.
    .replace(/<(?:br|hr)\s*\/?>/gi, '\n')
    .replace(/<\/(?:li|a|h[1-6]|p|div|tr|td|th|article|section|span|button)\s*>/gi, '\n')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&nbsp;/g, ' ')
    .replace(/&#(\d+);/g, (_, d) => String.fromCharCode(+d))
    .replace(/&[a-z]+;/g, ' ')
    .replace(/[^\S\n]{2,}/g, ' ')   // collapse horizontal whitespace, keep newlines
    .replace(/[ \t]*\n[ \t]*(?:\n[ \t]*)*/g, '\n')  // collapse blank lines
    .trim();
}

// ── Entity decode (for XML feed titles) ──

function decodeEntities(s) {
  return s
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;|&#0?39;/g, "'")
    .replace(/&nbsp;/g, ' ')
    .replace(/&#(\d+);/g, (_, d) => String.fromCharCode(+d));
}

// ── Personio XML feed parser ──
// Personio exposes /xml with one <position> per opening, each holding a <name>.

function parsePersonioXml(xml, titleFilter) {
  const out = new Set();
  let blocks = [...xml.matchAll(/<position\b[\s\S]*?<\/position>/gi)].map(m => m[0]);
  if (blocks.length === 0) blocks = [xml]; // schema variance — scan whole doc
  for (const block of blocks) {
    const m = block.match(/<name>\s*(?:<!\[CDATA\[)?\s*([\s\S]*?)\s*(?:\]\]>)?\s*<\/name>/i);
    if (!m) continue;
    const title = decodeEntities(m[1]).replace(/\s+/g, ' ').trim();
    if (title && titleFilter(title)) out.add(title);
  }
  return [...out];
}

// ── Extract candidate job titles from page text ──
// Looks for short, capitalised phrases near known keywords.

function extractTitles(text, titleFilter) {
  const found = new Set();

  // Split on punctuation and line boundaries
  const segments = text.split(/[|\n\r•·–\t]{1,}/);

  for (const seg of segments) {
    const s = seg.trim();
    // Candidate: short phrase (2-8 words), not pure noise
    if (s.length < 4 || s.length > 120) continue;
    if (titleFilter(s)) {
      // Clean up: remove leading/trailing noise chars
      const clean = s.replace(/^[-•·\s]+|[-•·\s]+$/g, '').trim();
      if (clean.length > 3) found.add(clean);
    }
  }

  return [...found];
}

// ── Fetch helpers ──

async function fetchJson(url) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), FETCH_TIMEOUT);
  try {
    const res = await fetch(url, {
      signal: ctrl.signal,
      headers: {
        'User-Agent': 'Mozilla/5.0 (compatible; career-ops-scanner/1.0)',
        'Accept': 'application/json, text/html, */*',
      },
      redirect: 'follow',
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } finally {
    clearTimeout(timer);
  }
}

async function fetchPage(url) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), FETCH_TIMEOUT);
  try {
    const res = await fetch(url, {
      signal: ctrl.signal,
      headers: {
        'User-Agent': UA,
        'Accept': 'text/html,application/xhtml+xml,*/*',
        'Accept-Language': 'en,de;q=0.9,nl;q=0.8',
      },
      redirect: 'follow',
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const contentType = res.headers.get('content-type') || '';
    if (!contentType.includes('html') && !contentType.includes('text')) {
      throw new Error(`Non-HTML response (${contentType})`);
    }
    return await res.text();
  } finally {
    clearTimeout(timer);
  }
}

// Raw text fetch — no content-type guard (Personio /xml is application/xml).
async function fetchText(url) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), FETCH_TIMEOUT);
  try {
    const res = await fetch(url, {
      signal: ctrl.signal,
      headers: {
        'User-Agent': UA,
        'Accept': 'application/xml,text/xml,text/html,*/*',
        'Accept-Language': 'en,de;q=0.9,nl;q=0.8',
      },
      redirect: 'follow',
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.text();
  } finally {
    clearTimeout(timer);
  }
}

// ── Personio: structured XML feed, fall back to server-rendered HTML board ──

async function fetchPersonio(ats, titleFilter) {
  try {
    const xml = await fetchText(ats.url);
    if (/<position\b/i.test(xml)) return parsePersonioXml(xml, titleFilter);
  } catch { /* /xml disabled (e.g. schoeffel-pro) — fall back to HTML */ }
  const html = await fetchPage(ats.htmlUrl);
  return extractTitles(htmlToText(html), titleFilter);
}

// ── Workday: CXS Jobs API requires POST; narrow by searchText, paginate lightly ──

async function fetchWorkday(ats, titleFilter) {
  const found = new Set();
  for (const searchText of ['Product', 'Produkt']) {
    let offset = 0, total = Infinity;
    while (offset < Math.min(total, 100)) {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), FETCH_TIMEOUT);
      let json;
      try {
        const res = await fetch(ats.url, {
          method: 'POST',
          signal: ctrl.signal,
          headers: {
            'User-Agent': UA,
            'Content-Type': 'application/json',
            'Accept': 'application/json',
          },
          body: JSON.stringify({ appliedFacets: {}, limit: 20, offset, searchText }),
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        json = await res.json();
      } catch (err) {
        // Surface a real failure only if even the first request died.
        if (offset === 0 && searchText === 'Product') throw err;
        break;
      } finally {
        clearTimeout(timer);
      }
      total = json.total ?? 0;
      const posts = json.jobPostings || [];
      if (posts.length === 0) break;
      for (const p of posts) {
        const title = (p.title || '').trim();
        if (title && titleFilter(title)) found.add(title);
      }
      offset += 20;
    }
  }
  return [...found];
}

// ── Dedup ──

function loadSeenKeys() {
  const urls = new Set();
  const keys = new Set();
  const addKey = (company, title) => {
    const c = (company || '').trim().toLowerCase();
    const t = (title || '').trim().toLowerCase();
    if (c && t && c !== 'company') keys.add(`${c}::${t}`);
  };

  // scan-history.tsv — columns: url, first_seen, portal, title, company, status.
  // Layer B offers from one company share a careers_url, so URL-only dedup is
  // insufficient — also key on company::title so the same role isn't re-added
  // on every scan.
  if (existsSync(SCAN_HISTORY_PATH)) {
    for (const line of readFileSync(SCAN_HISTORY_PATH, 'utf-8').split('\n').slice(1)) {
      const cols = line.split('\t');
      if (cols[0]) urls.add(cols[0]);
      addKey(cols[4], cols[3]);
    }
  }
  // pipeline.md — checkbox lines: "- [ ] url | company | title | …"
  if (existsSync(PIPELINE_PATH)) {
    const text = readFileSync(PIPELINE_PATH, 'utf-8');
    for (const m of text.matchAll(/- \[[ x]\] (https?:\/\/\S+)/g)) urls.add(m[1]);
    for (const line of text.split('\n')) {
      const m = line.match(/^- \[[ x]\]\s*\S+\s*\|\s*([^|]+?)\s*\|\s*([^|]+?)\s*(?:\||$)/);
      if (m) addKey(m[1], m[2]);
    }
  }
  // applications.md — table rows: | # | date | company | role | …
  if (existsSync(APPLICATIONS_PATH)) {
    const text = readFileSync(APPLICATIONS_PATH, 'utf-8');
    for (const m of text.matchAll(/\|[^|]+\|[^|]+\|\s*([^|]+)\s*\|\s*([^|]+)\s*\|/g)) {
      addKey(m[1], m[2]);
    }
  }
  return { urls, keys };
}

// ── Pipeline writer (same format as scan.mjs) ──

function appendToPipeline(offers) {
  if (offers.length === 0) return;
  let text = readFileSync(PIPELINE_PATH, 'utf-8');
  const marker = '## Pendientes';
  const idx = text.indexOf(marker);
  const block = '\n' + offers.map(o =>
    `- [ ] ${o.url} | ${o.company} | ${o.title} | layer-b`
  ).join('\n') + '\n';

  if (idx === -1) {
    const procIdx = text.indexOf('## Procesadas');
    const at = procIdx === -1 ? text.length : procIdx;
    text = text.slice(0, at) + `\n${marker}\n${block}\n` + text.slice(at);
  } else {
    const after = idx + marker.length;
    const next = text.indexOf('\n## ', after);
    const at = next === -1 ? text.length : next;
    text = text.slice(0, at) + block + text.slice(at);
  }
  writeFileSync(PIPELINE_PATH, text, 'utf-8');
}

function appendToHistory(offers, date) {
  if (!existsSync(SCAN_HISTORY_PATH)) {
    writeFileSync(SCAN_HISTORY_PATH, 'url\tfirst_seen\tportal\ttitle\tcompany\tstatus\n', 'utf-8');
  }
  const lines = offers.map(o =>
    `${o.url}\t${date}\twebfetch\t${o.title}\t${o.company}\tadded`
  ).join('\n') + '\n';
  appendFileSync(SCAN_HISTORY_PATH, lines, 'utf-8');
}

// ── Parallel fetch ──

async function parallel(tasks, limit) {
  let i = 0;
  const results = [];
  async function next() {
    while (i < tasks.length) {
      const t = tasks[i++];
      results.push(await t());
    }
  }
  await Promise.all(Array.from({ length: Math.min(limit, tasks.length) }, () => next()));
  return results;
}

// ── Main ──

async function main() {
  const args = process.argv.slice(2);
  const dryRun      = args.includes('--dry-run');
  const limitIdx    = args.indexOf('--limit');
  const limit       = limitIdx !== -1 ? parseInt(args[limitIdx + 1]) : DEFAULT_LIMIT;
  const companyIdx  = args.indexOf('--company');
  const filterCo    = companyIdx !== -1 ? args[companyIdx + 1]?.toLowerCase() : null;

  const config   = parseYaml(readFileSync(PORTALS_PATH, 'utf-8'));
  const allCos   = (config.tracked_companies || []).filter(c => c.enabled !== false);
  const filter   = buildTitleFilter(config.title_filter);

  // Companies explicitly flagged as having no machine-readable feed
  // (recruit via LinkedIn / email / no careers page) — acknowledged, not scanned.
  const noFeed = allCos.filter(c => c.no_feed);

  // Only process companies without a detectable API and with a real feed
  let targets = allCos
    .filter(c => !hasApi(c))
    .filter(c => c.careers_url)
    .filter(c => !c.no_feed)
    .filter(c => !filterCo || c.name.toLowerCase().includes(filterCo));

  if (targets.length > limit) {
    targets = targets.slice(0, limit);
    console.log(`ℹ️  Limited to first ${limit} companies (use --limit N to change)`);
  }

  console.log(`\n🌐 Layer B scan — ${targets.length} companies via WebFetch`);
  if (dryRun) console.log('(dry run — no files will be written)');
  console.log('');

  const { urls: seenUrls, keys: seenKeys } = loadSeenKeys();
  const date = new Date().toISOString().slice(0, 10);

  let scanned = 0, found = 0, errors = 0;
  const newOffers = [];
  const errorList = [];

  const tasks = targets.map(company => async () => {
    const ats = detectAts(company);
    try {
      let titles = [];

      if (ats?.type === 'personio') {
        titles = await fetchPersonio(ats, filter);
      } else if (ats?.type === 'recruitee') {
        const json = await fetchJson(ats.url);
        const offers = json.offers || [];
        titles = offers
          .map(o => o.title || '')
          .filter(t => filter(t));
      } else if (ats?.type === 'bamboohr') {
        const html = await fetchPage(ats.url);
        const text = htmlToText(html);
        titles = extractTitles(text, filter);
      } else if (ats?.type === 'workday') {
        titles = await fetchWorkday(ats, filter);
      } else {
        // Generic HTML fetch
        const html = await fetchPage(company.careers_url);
        const text = htmlToText(html);
        titles = extractTitles(text, filter);
      }

      scanned++;

      for (const title of titles) {
        const key = `${company.name.toLowerCase()}::${title.toLowerCase()}`;
        if (seenKeys.has(key)) continue;
        seenKeys.add(key);
        found++;

        const offer = {
          company: company.name,
          title,
          url: company.careers_url || ats?.htmlUrl || ats?.url,
          location: '',
          source: `webfetch-${ats?.type || 'html'}`,
        };
        newOffers.push(offer);
      }

      if (titles.length > 0) {
        const tag = ats ? ` [${ats.type}]` : '';
        console.log(`  ✓ ${company.name}${tag} → ${titles.length} match(es): ${titles.slice(0, 3).join(', ')}${titles.length > 3 ? '…' : ''}`);
      }
    } catch (err) {
      errors++;
      errorList.push({ company: company.name, error: err.message, ats: ats?.type });
    }
  });

  await parallel(tasks, CONCURRENCY);

  if (!dryRun && newOffers.length > 0) {
    appendToPipeline(newOffers);
    appendToHistory(newOffers, date);
  }

  console.log(`\n${'━'.repeat(45)}`);
  console.log(`Layer B Scan — ${date}`);
  console.log(`${'━'.repeat(45)}`);
  console.log(`Companies fetched:   ${scanned}`);
  console.log(`Title matches found: ${found}`);
  console.log(`Errors:              ${errors}`);
  console.log(`New offers added:    ${newOffers.length}`);
  if (noFeed.length > 0) {
    console.log(`Manual-watch (no feed): ${noFeed.length} (${noFeed.map(c => c.name).join(', ')})`);
  }

  if (errorList.length > 0) {
    console.log(`\nErrors:`);
    for (const e of errorList) console.log(`  ✗ ${e.company}: ${e.error}`);
  }

  if (newOffers.length > 0) {
    console.log(`\nNew offers:`);
    for (const o of newOffers) console.log(`  + ${o.company} | ${o.title}`);
    if (!dryRun) console.log(`\nResults saved to ${PIPELINE_PATH}`);
  }

  console.log(`\n→ Run /career-ops pipeline to evaluate new offers.`);
}

main().catch(err => {
  console.error('Fatal:', err.message);
  process.exit(1);
});
