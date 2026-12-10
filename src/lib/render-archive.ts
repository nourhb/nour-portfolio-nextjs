import { markup } from "@/content/markup";
import projectsData from "@/data/projects.json";
import type { PortfolioProject } from "@/lib/project-types";

// Server-rendered copy of the archive grid that src/lib/experience.js builds
// in the browser (renderArchive). Rendering it here puts project titles,
// covers and links into the SSR HTML, so the grid is visible on first paint
// instead of waiting for the JS bundle. The client script skips rebuilding
// a grid that already contains cards, so this output must stay byte-identical
// in structure to what renderArchive produces (plus an "in" class so the
// reveal animation does not hide SSR content before JS runs).

const COUNT_TOKEN = "__PROJECT_COUNT__";

const projects = projectsData as PortfolioProject[];

const ESCAPES: Record<string, string> = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;",
};

function esc(s: string): string {
  return s.replace(/[&<>"']/g, (c) => ESCAPES[c] ?? c);
}

function formatDate(value: string): string {
  const parts = value.split("-");
  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  return months[Number(parts[1]) - 1] + " " + Number(parts[2]) + ", " + parts[0];
}

type NormalizedProject = {
  id: string;
  n: string;
  c: string;
  t: string;
  l: string;
  d: string;
  s: string[];
  u: string;
  tone: string;
  imgs: string[];
  cover: string;
  date: string;
  featured: number;
};

function sortedProjects(): NormalizedProject[] {
  const list: NormalizedProject[] = projects.map((p) => ({
    id: p.id,
    n: p.n,
    c: p.c,
    t: p.t,
    l: p.l || "",
    d: p.d || "",
    s: Array.isArray(p.s) ? p.s : [],
    u: p.u || "",
    tone: p.tone || "#9b6cff",
    imgs: Array.isArray(p.imgs) ? p.imgs : [],
    cover: p.cover || (p.imgs && p.imgs[0]) || "",
    date: p.date || "2024-01-01",
    featured: Number(p.featured) || 0,
  }));
  list.sort((a, b) => {
    if (a.featured || b.featured) {
      if (a.featured && b.featured) return a.featured - b.featured;
      return a.featured ? -1 : 1;
    }
    return b.date.localeCompare(a.date);
  });
  return list;
}

function archiveGridHTML(prefix: string): string {
  const list = sortedProjects();
  const total = list.length;
  let html =
    '<div class="archive-group-label" id="' +
    prefix +
    '-featured-projects-label"><div><div class="kicker">Pinned selection</div><h2>Featured projects</h2></div><p>Signature work, chosen to lead the archive.</p></div>';
  let datedGroupAdded = false;
  list.forEach((p, i) => {
    if (!p.featured && !datedGroupAdded) {
      html +=
        '<div class="archive-group-label" id="' +
        prefix +
        '-dated-projects-label"><div><div class="kicker">Complete archive</div><h2>Newest to oldest</h2></div><p>Published dates from the original WordPress portfolio.</p></div>';
      datedGroupAdded = true;
    }
    const cover = p.cover || (p.imgs && p.imgs[0]);
    const pin = p.featured ? '<span class="archive-pin">Featured</span>' : "";
    const visual = cover
      ? '<img src="' +
        esc(cover) +
        '" alt="' +
        esc(p.n) +
        ' interface preview" loading="lazy">' +
        pin +
        '<span class="archive-open">' +
        (p.imgs && p.imgs.length > 1 ? p.imgs.length + " images" : "View project") +
        " ↗</span>"
      : '<div class="project-art"></div>' + pin + '<span class="archive-open">Project details ↗</span>';
    const source =
      '<div class="archive-links">' +
      (p.u
        ? '<a class="archive-link" href="' +
          esc(p.u) +
          '" target="_blank" rel="noopener"><span>View on GitHub</span><span>↗</span></a>'
        : "") +
      '<a class="archive-link" href="/work/' +
      encodeURIComponent(p.id) +
      '"><span>Project page</span><span>↗</span></a></div>';
    html +=
      '<article class="archive-card reveal in' +
      (cover || (p.imgs && p.imgs.length) ? " has-preview" : "") +
      (p.featured ? " pinned" : "") +
      '" data-category="' +
      esc(p.c) +
      '" data-search="' +
      esc((p.n + " " + p.t + " " + p.s.join(" ")).toLowerCase()) +
      '" data-project="' +
      String(i) +
      '" style="--card-tone:' +
      esc(p.tone) +
      '" tabindex="0" role="button" aria-label="Open ' +
      esc(p.n) +
      ' project details">' +
      '<div class="archive-visual">' +
      visual +
      '<span class="archive-num">' +
      String(i + 1).padStart(2, "0") +
      " / " +
      total +
      "</span></div>" +
      '<div class="archive-body"><div class="archive-type"><span>' +
      esc(p.t) +
      '</span><time datetime="' +
      esc(p.date) +
      '">' +
      formatDate(p.date) +
      "</time></div><h3>" +
      esc(p.n) +
      "</h3><p>" +
      esc(p.l || p.d) +
      '</p><div class="archive-tags">' +
      p.s.map((x) => '<span class="tag">' + esc(x) + "</span>").join("") +
      "</div>" +
      source +
      "</div></article>";
  });
  return html;
}

/** Full page markup with the real project count and both archive grids rendered. */
export function renderPortfolioMarkup(): string {
  const count = String(projects.length);
  let html = markup.split(COUNT_TOKEN).join(count);
  html = html.replace(
    '<div class="archive" id="home-project-grid"></div>',
    '<div class="archive" id="home-project-grid">' + archiveGridHTML("home") + "</div>"
  );
  html = html.replace(
    '<div class="archive" id="project-grid"></div>',
    '<div class="archive" id="project-grid">' + archiveGridHTML("projects") + "</div>"
  );
  return html;
}
