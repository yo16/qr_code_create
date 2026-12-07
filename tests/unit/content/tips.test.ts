import fs from "fs";
import path from "path";
import matter from "gray-matter";
import { getGuide, getGuideSlugList } from "@/lib/content/getGuide";

const MDX_FILE_PATH = path.join(
  process.cwd(),
  "src/content/guide/tips.mdx"
);

describe("tips.mdx ファイル存在確認", () => {
  it("src/content/guide/tips.mdx が存在すること", () => {
    expect(fs.existsSync(MDX_FILE_PATH)).toBe(true);
  });
});

describe("tips.mdx frontmatterバリデーション", () => {
  let frontmatter: Record<string, unknown>;
  let content: string;

  beforeAll(() => {
    const fileContents = fs.readFileSync(MDX_FILE_PATH, "utf-8");
    const parsed = matter(fileContents);
    frontmatter = parsed.data as Record<string, unknown>;
    content = parsed.content;
  });

  it("title が文字列で存在すること", () => {
    expect(typeof frontmatter.title).toBe("string");
    expect((frontmatter.title as string).length).toBeGreaterThan(0);
  });

  it("description が文字列で存在すること", () => {
    expect(typeof frontmatter.description).toBe("string");
    expect((frontmatter.description as string).length).toBeGreaterThan(0);
  });

  it("date が YYYY-MM-DD 形式であること", () => {
    expect(typeof frontmatter.date).toBe("string");
    expect(frontmatter.date as string).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });

  it("order が数値で 14 であること", () => {
    expect(typeof frontmatter.order).toBe("number");
    expect(frontmatter.order).toBe(14);
  });

  it("コンテンツにQRコードが読み取れない場合の説明が含まれること", () => {
    expect(content).toMatch(/読み取れない/);
  });

  it("コンテンツに印刷サイズの目安が含まれること", () => {
    expect(content).toMatch(/印刷サイズの目安/);
  });

  it("コンテンツにURLが長すぎる場合の対処が含まれること", () => {
    expect(content).toMatch(/URLが長すぎる/);
  });

  it("コンテンツに有効期限についての説明が含まれること", () => {
    expect(content).toMatch(/有効期限/);
  });

  it("コンテンツに文字化けが含まれないこと", () => {
    expect(content).not.toMatch(/\ufffd/);
  });
});

describe("getGuide 関数との統合: tips", () => {
  it("getGuide('tips') が null でない値を返すこと", () => {
    const result = getGuide("tips");
    expect(result).not.toBeNull();
  });

  it("返り値の slug が 'tips' であること", () => {
    const result = getGuide("tips");
    expect(result?.slug).toBe("tips");
  });

  it("返り値の order が 14 であること", () => {
    const result = getGuide("tips");
    expect(result?.order).toBe(14);
  });

  it("返り値の title が非空の文字列であること", () => {
    const result = getGuide("tips");
    expect(typeof result?.title).toBe("string");
    expect(result!.title.length).toBeGreaterThan(0);
  });

  it("返り値の content が非空であること", () => {
    const result = getGuide("tips");
    expect(typeof result?.content).toBe("string");
    expect(result!.content.length).toBeGreaterThan(0);
  });
});

describe("getGuideSlugList 関数: tips の存在確認", () => {
  it("slugリストに 'tips' が含まれること", () => {
    const result = getGuideSlugList();
    expect(result).toContain("tips");
  });
});

// qr_code_create-5jg（GitHub Issue #3）: 節「QRコードの最小サイズはどれくらい？」を守る。
describe("tips.mdx の節: QRコードの最小サイズはどれくらい？", () => {
  const NEW_HEADING = "## QRコードの最小サイズはどれくらい？";
  const NEXT_HEADING = "## 印刷サイズの目安";
  const raw = matter(fs.readFileSync(MDX_FILE_PATH, "utf-8"));
  const body = raw.content;

  const splitLines = (c: string) => c.replace(/\r\n/g, "\n").split("\n");

  // 見出しが見つからないときは undefined を返す（空文字にして空振りで通らないようにする）
  function extractSection(content: string, heading: string): string | undefined {
    const ls = splitLines(content);
    const start = ls.findIndex((l) => l === heading);
    if (start < 0) return undefined;
    let end = ls.findIndex((l, i) => i > start && /^## /.test(l));
    if (end < 0) end = ls.length;
    return ls.slice(start + 1, end).join("\n");
  }

  const section = extractSection(body, NEW_HEADING);

  it("見出しがちょうど 1 つあること", () => {
    expect(splitLines(body).filter((l) => l === NEW_HEADING)).toHaveLength(1);
    expect(section).toBeDefined();
    expect(section!.trim().length).toBeGreaterThan(0);
  });

  it("見出しが「印刷サイズの目安」の直前の h2 であること", () => {
    const h2s = splitLines(body).filter((l) => /^## /.test(l));
    const i = h2s.indexOf(NEW_HEADING);
    expect(i).toBeGreaterThanOrEqual(0);
    expect(h2s[i + 1]).toBe(NEXT_HEADING);
  });

  it("最初の段落に「2cm x 2cm」が含まれること", () => {
    expect(section).toBeDefined();
    const first = section!.trim().split(/\n\s*\n/)[0];
    expect(first).toContain("2cm x 2cm");
  });

  it("節に「UTM」と「距離」があり、「印刷サイズの目安」への案内があること", () => {
    expect(section).toBeDefined();
    expect(section).toContain("UTM");
    expect(section).toContain("距離");
    expect(section).toContain("印刷サイズの目安");
  });

  it("節にダッシュがないこと", () => {
    expect(section).toBeDefined();
    expect(section).not.toMatch(/[—―–‒]/);
  });

  it("記事全体に /use-cases/poster へのリンクがないこと", () => {
    expect(body).not.toContain("/use-cases/poster");
  });

  it("title と description が変わっていないこと", () => {
    expect(raw.data.title).toBe("よくある質問と便利なTips");
    expect(raw.data.description).toBe(
      "QR Code Createの使い方でよくある質問と、QRコードをより効果的に活用するためのTipsをまとめました。"
    );
  });

  it("既存の表の名刺の行（2cm x 2cm以上、10cm程度）が残っていること", () => {
    const row = splitLines(body).find((l) => l.startsWith("| 名刺 |"));
    expect(row).toBeDefined();
    expect(row).toContain("2cm x 2cm以上");
    expect(row).toContain("10cm程度");
  });

  it("「対処方法」の項目（URL短縮サービス、2x または 4x）が残っていること", () => {
    const ls = splitLines(body);
    const start = ls.findIndex((l) => l === "### 対処方法");
    expect(start).toBeGreaterThanOrEqual(0);
    let end = ls.findIndex((l, i) => i > start && /^##+ /.test(l));
    if (end < 0) end = ls.length;
    const text = ls.slice(start + 1, end).join("\n");
    expect(text).toContain("URL短縮サービス");
    expect(text).toMatch(/2x/);
    expect(text).toMatch(/4x/);
  });

  it("「複数のQRコードを管理するコツ」の項目が残っていること", () => {
    const text = extractSection(body, "## 複数のQRコードを管理するコツ");
    expect(text).toBeDefined();
    for (const w of ["utm_campaign", "utm_source", "utm_content", "ファイル名"]) {
      expect(text).toContain(w);
    }
  });

  it("yomiyasu の基準ファイルに tips.mdx が載っていないこと", () => {
    const baseline = fs.readFileSync(
      path.join(process.cwd(), "tests/fixtures/yomiyasu-baseline.json"),
      "utf-8"
    );
    expect(baseline).not.toContain("guide/tips.mdx");
  });

  it("異常系: 見出しがない本文では節の抽出が undefined を返す", () => {
    expect(extractSection("## 別の見出し\n本文", NEW_HEADING)).toBeUndefined();
    expect(extractSection(body.replace(NEW_HEADING, "## 別"), NEW_HEADING)).toBeUndefined();
  });

  it("CRLF の本文でも同じ節を抽出できる", () => {
    expect(extractSection(body.replace(/\r?\n/g, "\r\n"), NEW_HEADING)).toBe(section);
  });
});

describe("order の一意性確認", () => {
  it("order: 14 が他のガイド記事と重複しないこと", () => {
    const slugs = getGuideSlugList();
    const orders = slugs
      .map((slug) => getGuide(slug))
      .filter((g) => g !== null)
      .map((g) => ({ slug: g.slug, order: g.order }));
    const order14Items = orders.filter((o) => o.order === 14);
    expect(order14Items.length).toBe(1);
    expect(order14Items[0].slug).toBe("tips");
  });
});
