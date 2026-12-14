/**
 * @jest-environment node
 */
// qr_code_create-2sx: guide/effective-qr-usage.mdx の「効果的な活用シーン」4 小節に足した用途別ページへのリンクを検査する。
// 文の前後の言い回しには依存せず、リンクの文言とパスだけを見る。
import fs from "fs";
import path from "path";
import matter from "gray-matter";

const ROOT = process.cwd();
const ARTICLE = path.join(ROOT, "src/content/guide/effective-qr-usage.mdx");
const USE_CASES = path.join(ROOT, "src/content/use-cases");

const NL = String.fromCharCode(10);
const DASH = String.fromCharCode(0x2014);

const raw = fs.readFileSync(ARTICLE, "utf-8");
const { data, content } = matter(raw);

function sectionOf(heading: string): string {
  const start = content.indexOf(heading);
  if (start === -1) return "";
  const rest = content.slice(start + heading.length);
  const next = rest.search(/\n#{1,6} /);
  return next === -1 ? rest : rest.slice(0, next);
}

function linksOf(text: string): { label: string; href: string }[] {
  return Array.from(text.matchAll(/\[([^\]]+)\]\((\/[^)\s]*)\)/g), (m) => ({ label: m[1], href: m[2] }));
}

function titleOf(slug: string): string {
  return matter(fs.readFileSync(path.join(USE_CASES, `${slug}.mdx`), "utf-8")).data.title as string;
}

const ALL_SLUGS = ["business-card", "flyer", "poster", "signage", "product-package"] as const;

const SECTIONS = [
  { heading: "### 1. 名刺", slugs: ["business-card"] },
  { heading: "### 2. チラシ・フライヤー", slugs: ["flyer"] },
  { heading: "### 3. ポスター・看板", slugs: ["poster", "signage"] },
  { heading: "### 4. 製品パッケージ", slugs: ["product-package"] },
] as const;

describe.each(SECTIONS)("$heading の小節", ({ heading, slugs }) => {
  const section = sectionOf(heading);
  const hrefs = linksOf(section).map((l) => l.href);

  it("小節が 1 つだけ存在すること", () => {
    expect(section.length).toBeGreaterThan(0);
    expect(content.split(NL + heading + NL).length - 1).toBe(1);
  });

  it.each(slugs.map((s) => [s]))("/use-cases/%s へのリンクがちょうど 1 本あること", (slug) => {
    expect(hrefs.filter((h) => h === `/use-cases/${slug}`)).toHaveLength(1);
  });

  it("対応しない用途別ページへのリンクが入っていないこと（別の小節への混入がない）", () => {
    const others = ALL_SLUGS.filter((s) => !(slugs as readonly string[]).includes(s));
    for (const other of others) {
      expect(hrefs).not.toContain(`/use-cases/${other}`);
    }
  });

  it("用途別ページ以外の /use-cases リンクがないこと", () => {
    const useCaseHrefs = hrefs.filter((h) => h.startsWith("/use-cases/"));
    expect(useCaseHrefs.sort()).toEqual(slugs.map((s) => `/use-cases/${s}`).sort());
  });
});

describe("リンクの文言とリンク先", () => {
  const all = linksOf(content).filter((l) => l.href.startsWith("/use-cases/"));

  it("記事全体で用途別ページへのリンクが 5 本あること（検査が空振りしない）", () => {
    expect(all).toHaveLength(5);
  });

  it.each(ALL_SLUGS.map((s) => [s]))("%s のリンク文言がリンク先の frontmatter title と一致すること", (slug) => {
    const link = all.find((l) => l.href === `/use-cases/${slug}`);
    expect(fs.existsSync(path.join(USE_CASES, `${slug}.mdx`))).toBe(true);
    expect(link).toBeDefined();
    expect(link!.label).toBe(titleOf(slug));
  });

  it("ポスターへのリンクの文言に「ポスター用QRコード」が含まれること", () => {
    const link = all.find((l) => l.href === "/use-cases/poster");
    expect(link!.label).toContain("ポスター用QRコード");
  });
});

describe("frontmatter と本文の不変条件", () => {
  it("title が変更前の値のままであること", () => {
    expect(data.title).toBe("QRコードの効果的な使い方ガイド");
  });

  it("description が変更前の値のままであること", () => {
    expect(data.description).toBe(
      "事業者・イベント主催者向けに、QRコードを最大限活用するためのベストプラクティスを紹介します。"
    );
  });

  it("記事にダッシュ「—」がないこと", () => {
    expect(raw).not.toContain(DASH);
  });
});
