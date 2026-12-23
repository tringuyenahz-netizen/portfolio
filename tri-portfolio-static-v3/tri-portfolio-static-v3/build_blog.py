#!/usr/bin/env python3
"""Tự động quét thư mục posts/*.html, đọc tiêu đề/caption/tag/ngày và cập nhật blog.html.

Cách dùng:
    python build_blog.py          # Quét posts/*.html và cập nhật danh sách trong blog.html
    python build_blog.py --wrap   # Tự bọc khung giao diện HUD cho các file HTML thuần chưa có khung

Mẹo: File bắt đầu bằng dấu gạch dưới (_) như _template.html sẽ được bỏ qua.
"""

from __future__ import annotations

import argparse
import html
import re
import sys
from dataclasses import dataclass
from datetime import datetime
from html.parser import HTMLParser
from pathlib import Path
from typing import Optional
from urllib.parse import quote

# Tránh lỗi UnicodeEncodeError trên console Windows (cp1252 / cp1258)
if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")
if hasattr(sys.stderr, "reconfigure"):
    sys.stderr.reconfigure(encoding="utf-8", errors="replace")

ROOT_DIR = Path(__file__).resolve().parent
POSTS_DIR = ROOT_DIR / "posts"
BLOG_HTML = ROOT_DIR / "blog.html"

START_MARKER = "<!-- BLOG_POSTS:START -->"
END_MARKER = "<!-- BLOG_POSTS:END -->"

SITE_SUFFIX_RE = re.compile(r"\s*[—–\-|]\s*TR[ÍI]\s*//\s*DEV\s*$", re.IGNORECASE)
WHITESPACE_RE = re.compile(r"\s+")
ISO_DATE_RE = re.compile(r"\b(\d{4})[.\-/](\d{1,2})[.\-/](\d{1,2})\b")
DMY_DATE_RE = re.compile(r"\b(\d{1,2})[.\-/](\d{1,2})[.\-/](\d{4})\b")
SKIP_TAGS = {"script", "style", "noscript", "svg", "template"}


@dataclass
class PostMeta:
    filename: str
    title: str
    excerpt: str
    tag: str
    date_display: str
    date_sort: tuple[int, int, int]


def clean_text(text: str) -> str:
    return WHITESPACE_RE.sub(" ", text).strip()


def strip_site_suffix(title: str) -> str:
    return SITE_SUFFIX_RE.sub("", clean_text(title)).strip()


def truncate_text(text: str, max_len: int = 180) -> str:
    text = clean_text(text)
    if len(text) <= max_len:
        return text
    cut = text[: max_len - 1].rsplit(" ", 1)[0].rstrip(" ,.;:")
    return (cut or text[: max_len - 1]) + "…"


def parse_date_string(raw: str) -> Optional[tuple[int, int, int]]:
    if not raw:
        return None
    m = ISO_DATE_RE.search(raw)
    if m:
        y, mo, d = int(m.group(1)), int(m.group(2)), int(m.group(3))
        if 1 <= mo <= 12 and 1 <= d <= 31:
            return (y, mo, d)
    m = DMY_DATE_RE.search(raw)
    if m:
        d, mo, y = int(m.group(1)), int(m.group(2)), int(m.group(3))
        if 1 <= mo <= 12 and 1 <= d <= 31:
            return (y, mo, d)
    return None


def format_date(date_tuple: tuple[int, int, int]) -> str:
    return f"{date_tuple[0]:04d}.{date_tuple[1]:02d}.{date_tuple[2]:02d}"


class PostHTMLParser(HTMLParser):
    """Trình đọc metadata gọn nhẹ từ bất kỳ file .html nào (không cần thư viện ngoài)."""

    def __init__(self) -> None:
        super().__init__(convert_charrefs=True)
        self.meta_tags: dict[str, str] = {}
        self.title_parts: list[str] = []
        self.h1_parts: list[str] = []
        self.excerpt_parts: list[str] = []
        self.badge_parts: list[str] = []
        self.time_datetime: str = ""
        self.time_parts: list[str] = []
        self.date_label_candidates: list[str] = []
        self.paragraphs: list[str] = []

        self._skip_depth = 0
        self._in_title = False
        self._in_h1 = False
        self._in_body = False
        self._in_article = False
        self._in_main = False
        self._in_header = False
        self._in_nav = False
        self._in_footer = False
        self._in_time = False

        self._excerpt_depth = 0
        self._badge_depth = 0
        self._meta_box_depth = 0
        self._label_in_meta_depth = 0
        self._p_buf: Optional[list[str]] = None
        self._p_is_preferred = False
        self._preferred_paragraphs: list[str] = []
        self._label_buf: list[str] = []
        self.has_hud_layout = False
        self.has_body_tag = False
        self.article_inner_skip = False

    def _classes(self, attrs_dict: dict[str, str]) -> set[str]:
        return set(attrs_dict.get("class", "").lower().split())

    def handle_starttag(self, tag: str, attrs: list[tuple[str, Optional[str]]]) -> None:
        tag = tag.lower()
        attrs_dict = {k.lower(): (v or "") for k, v in attrs}
        classes = self._classes(attrs_dict)

        if "hud-topbar" in classes or "hud-article-card" in classes:
            self.has_hud_layout = True

        if tag in SKIP_TAGS:
            self._skip_depth += 1
            return

        if tag == "meta":
            name = attrs_dict.get("name", "").strip().lower()
            prop = attrs_dict.get("property", "").strip().lower()
            content = clean_text(attrs_dict.get("content", ""))
            if content:
                if name and name not in self.meta_tags:
                    self.meta_tags[name] = content
                if prop and prop not in self.meta_tags:
                    self.meta_tags[prop] = content
            return

        if tag == "body":
            self.has_body_tag = True
            self._in_body = True
        elif tag == "header":
            self._in_header = True
        elif tag == "nav":
            self._in_nav = True
        elif tag == "footer":
            self._in_footer = True
        elif tag == "main":
            self._in_main = True
        elif tag == "article":
            self._in_article = True
        elif tag == "title" and not self.title_parts:
            self._in_title = True
        elif tag == "h1" and not self.h1_parts and self._skip_depth == 0:
            self._in_h1 = True
        elif tag == "time" and not self.time_datetime and self._skip_depth == 0:
            self._in_time = True
            dt = attrs_dict.get("datetime", "").strip()
            if dt:
                self.time_datetime = dt

        if self._skip_depth == 0:
            if self._excerpt_depth > 0:
                self._excerpt_depth += 1
            elif classes & {"hud-article-excerpt", "post-excerpt", "excerpt", "caption"}:
                if not self.excerpt_parts:
                    self._excerpt_depth = 1

            if self._badge_depth > 0:
                self._badge_depth += 1
            elif classes & {"hud-badge", "post-tag", "tag"} and not self.badge_parts:
                self._badge_depth = 1

            if self._meta_box_depth > 0:
                self._meta_box_depth += 1
            elif classes & {"hud-article-meta", "post-meta"}:
                self._meta_box_depth = 1

            if self._label_in_meta_depth > 0:
                self._label_in_meta_depth += 1
            elif self._meta_box_depth > 0 and "hud-label" in classes:
                self._label_in_meta_depth = 1
                self._label_buf = []

            if tag == "p" and not (self._in_header or self._in_nav or self._in_footer):
                if not (classes & {"hud-label", "hud-article-excerpt", "post-excerpt", "excerpt", "caption"}):
                    self._p_buf = []
                    self._p_is_preferred = self._in_article or self._in_main

    def handle_endtag(self, tag: str) -> None:
        tag = tag.lower()
        if tag in SKIP_TAGS:
            self._skip_depth = max(0, self._skip_depth - 1)
            return

        if tag == "body":
            self._in_body = False
        elif tag == "header":
            self._in_header = False
        elif tag == "nav":
            self._in_nav = False
        elif tag == "footer":
            self._in_footer = False
        elif tag == "main":
            self._in_main = False
        elif tag == "article":
            self._in_article = False
        elif tag == "title":
            self._in_title = False
        elif tag == "h1":
            self._in_h1 = False
        elif tag == "time":
            self._in_time = False

        if self._excerpt_depth > 0:
            self._excerpt_depth -= 1
        if self._badge_depth > 0:
            self._badge_depth -= 1
        if self._label_in_meta_depth > 0:
            self._label_in_meta_depth -= 1
            if self._label_in_meta_depth == 0:
                text = clean_text("".join(self._label_buf))
                if text:
                    self.date_label_candidates.append(text)
        if self._meta_box_depth > 0:
            self._meta_box_depth -= 1

        if tag == "p" and self._p_buf is not None:
            text = clean_text("".join(self._p_buf))
            if len(text) >= 10:
                self.paragraphs.append(text)
                if self._p_is_preferred:
                    self._preferred_paragraphs.append(text)
            self._p_buf = None
            self._p_is_preferred = False

    def handle_data(self, data: str) -> None:
        if self._skip_depth > 0:
            return
        if self._in_title:
            self.title_parts.append(data)
        if self._in_h1:
            self.h1_parts.append(data)
        if self._excerpt_depth > 0:
            self.excerpt_parts.append(data)
        if self._badge_depth > 0:
            self.badge_parts.append(data)
        if self._in_time:
            self.time_parts.append(data)
        if self._label_in_meta_depth > 0:
            self._label_buf.append(data)
        if self._p_buf is not None:
            self._p_buf.append(data)

    def first_paragraph(self) -> str:
        if self._preferred_paragraphs:
            return self._preferred_paragraphs[0]
        if self.paragraphs:
            return self.paragraphs[0]
        return ""


def extract_body_inner(raw_html: str) -> str:
    """Lấy phần ruột bên trong <article>, <main> hoặc <body> để bọc khung HUD khi dùng --wrap."""
    for pat in (
        r"<article\b[^>]*>([\s\S]*?)</article>",
        r"<main\b[^>]*>([\s\S]*?)</main>",
        r"<body\b[^>]*>([\s\S]*?)</body>",
    ):
        m = re.search(pat, raw_html, flags=re.IGNORECASE)
        if m:
            inner = m.group(1).strip()
            break
    else:
        inner = raw_html.strip()

    # Bỏ header/nav/footer cũ (nếu có) và thẻ <h1>/<time> đầu tiên vì khung HUD đã hiển thị riêng
    inner = re.sub(r"<(header|nav|footer)\b[^>]*>[\s\S]*?</\1>", "", inner, flags=re.IGNORECASE)
    inner = re.sub(r"<h1\b[^>]*>[\s\S]*?</h1>", "", inner, count=1, flags=re.IGNORECASE)
    inner = re.sub(r"^\s*<time\b[^>]*>[\s\S]*?</time>\s*", "", inner, count=1, flags=re.IGNORECASE)
    return inner.strip()


def wrap_with_hud(meta: PostMeta, raw_html: str) -> str:
    body_inner = extract_body_inner(raw_html)
    esc_title = html.escape(meta.title)
    esc_excerpt = html.escape(meta.excerpt)
    esc_tag = html.escape(meta.tag)
    esc_date = html.escape(meta.date_display)
    excerpt_html = (
        f'\n        <p class="hud-lead hud-article-excerpt">{esc_excerpt}</p>'
        if meta.excerpt
        else ""
    )

    return f"""<!DOCTYPE html>
<html lang="vi">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>{esc_title} — TRÍ // DEV</title>
  <meta name="description" content="{esc_excerpt}" />
  <meta name="post:tag" content="{esc_tag}" />
  <meta name="post:date" content="{esc_date}" />
  <meta property="og:title" content="{esc_title} — TRÍ // DEV" />
  <meta property="og:description" content="{esc_excerpt}" />
  <meta property="og:type" content="article" />
  <link rel="icon" href="../assets/img/favicon.svg" type="image/svg+xml" />
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link
    rel="stylesheet"
    href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800;900&family=JetBrains+Mono:wght@400;600;700;800&display=swap"
  />
  <link rel="stylesheet" href="../assets/css/tokens.css" />
  <link rel="stylesheet" href="../assets/css/hud.css" />
</head>
<body>
  <header class="hud-topbar">
    <a href="../index.html" class="hud-logo" aria-label="TRÍ // DEV — Trang chủ">
      <span class="hud-logo-mark hud-chamfer" aria-hidden="true">T</span>
      <span>TRÍ // DEV</span>
    </a>

    <nav class="hud-nav" aria-label="Điều hướng chính">
      <a href="../index.html" class="hud-nav-item">
        <span>←</span>
        <span>Trang chủ</span>
      </a>
      <a href="../blog.html" class="hud-nav-item" data-active="true" aria-current="true">
        <span>05</span>
        <span>Blog</span>
      </a>
    </nav>

    <div class="hud-topbar-right">
      <span class="hud-rec" aria-label="Trạng thái: đang hoạt động">
        <span class="hud-rec-dot" aria-hidden="true"></span>
        [REC]
      </span>
    </div>
  </header>

  <main class="hud-page hud-grid-bg">
    <div class="hud-page-inner hud-page-inner--article">
      <a href="../blog.html" class="hud-btn hud-btn-outline hud-btn-sm">← Tất cả bài viết</a>

      <article class="hud-contact-card hud-article-card">
        <div class="hud-article-meta">
          <span class="hud-badge">{esc_tag}</span>
          <span class="hud-label">{esc_date}</span>
        </div>
        <h1 class="hud-h2 hud-article-title">{esc_title}</h1>{excerpt_html}

        <div class="hud-prose">
          {body_inner}
        </div>
      </article>
    </div>
  </main>
</body>
</html>
"""


def read_post(path: Path) -> tuple[PostMeta, PostHTMLParser, str]:
    raw_html = path.read_text(encoding="utf-8-sig")
    parser = PostHTMLParser()
    parser.feed(raw_html)
    parser.close()

    # 1. Tiêu đề: ưu tiên <h1> -> og:title -> <title> -> tên file
    h1_text = clean_text("".join(parser.h1_parts))
    og_title = strip_site_suffix(parser.meta_tags.get("og:title", ""))
    doc_title = strip_site_suffix("".join(parser.title_parts))
    fallback_title = path.stem.replace("-", " ").replace("_", " ").strip().title()
    title = h1_text or og_title or doc_title or fallback_title

    # 2. Caption: ưu tiên meta description -> og:description -> .hud-article-excerpt/.caption -> <p> đầu tiên
    excerpt = (
        parser.meta_tags.get("description")
        or parser.meta_tags.get("og:description")
        or clean_text("".join(parser.excerpt_parts))
        or parser.first_paragraph()
    )
    excerpt = truncate_text(excerpt, max_len=180)

    # 3. Tag: ưu tiên meta post:tag -> .hud-badge -> keywords đầu tiên -> mặc định "BÀI VIẾT"
    keywords = parser.meta_tags.get("keywords", "").split(",")[0].strip()
    tag = (
        parser.meta_tags.get("post:tag")
        or clean_text("".join(parser.badge_parts))
        or keywords
        or "BÀI VIẾT"
    )
    tag = tag.upper()

    # 4. Ngày đăng: ưu tiên meta post:date -> article:published_time -> <time> -> .hud-article-meta .hud-label -> ngày sửa file
    date_tuple: Optional[tuple[int, int, int]] = None
    candidates = [
        parser.meta_tags.get("post:date", ""),
        parser.meta_tags.get("date", ""),
        parser.meta_tags.get("article:published_time", ""),
        parser.time_datetime,
        clean_text("".join(parser.time_parts)),
        *parser.date_label_candidates,
    ]
    for cand in candidates:
        parsed = parse_date_string(cand)
        if parsed:
            date_tuple = parsed
            break

    if not date_tuple:
        mtime = datetime.fromtimestamp(path.stat().st_mtime)
        date_tuple = (mtime.year, mtime.month, mtime.day)

    meta = PostMeta(
        filename=path.name,
        title=title,
        excerpt=excerpt,
        tag=tag,
        date_display=format_date(date_tuple),
        date_sort=date_tuple,
    )
    return meta, parser, raw_html


def render_post_list(posts: list[PostMeta]) -> str:
    if not posts:
        return (
            '        <div class="hud-panel hud-empty-state hud-label">\n'
            '          NO SIGNAL // Chưa có bài viết nào trong thư mục posts/.\n'
            '        </div>'
        )

    blocks: list[str] = []
    for idx, post in enumerate(posts, start=1):
        href = f"posts/{quote(post.filename)}"
        esc_title = html.escape(post.title)
        esc_tag = html.escape(post.tag)
        esc_date = html.escape(post.date_display)
        excerpt_line = (
            f'\n            <p class="hud-post-excerpt">{html.escape(post.excerpt)}</p>'
            if post.excerpt
            else ""
        )
        blocks.append(
            f'        <a href="{href}" class="hud-post-row">\n'
            f'          <div class="hud-label">\n'
            f'            <span>LOG-{idx:02d}</span>\n'
            f'            <span class="hud-post-date">{esc_date}</span>\n'
            f'          </div>\n'
            f'          <div class="hud-post-body">\n'
            f'            <span class="hud-badge">{esc_tag}</span>\n'
            f'            <h2 class="hud-post-title">{esc_title}</h2>{excerpt_line}\n'
            f'          </div>\n'
            f'          <span class="hud-mono">Đọc ↗</span>\n'
            f'        </a>'
        )
    return "\n\n".join(blocks)


def update_blog_html(posts: list[PostMeta]) -> None:
    if not BLOG_HTML.exists():
        raise FileNotFoundError(f"Không tìm thấy {BLOG_HTML}")

    content = BLOG_HTML.read_text(encoding="utf-8-sig")
    if START_MARKER not in content or END_MARKER not in content:
        raise ValueError(
            f"Không tìm thấy dấu {START_MARKER} / {END_MARKER} trong blog.html"
        )

    pattern = re.compile(
        rf"({re.escape(START_MARKER)})[\s\S]*?({re.escape(END_MARKER)})"
    )
    rendered = render_post_list(posts)
    replacement = f"{START_MARKER}\n{rendered}\n        {END_MARKER}"
    new_content = pattern.sub(lambda _m: replacement, content, count=1)

    BLOG_HTML.write_text(new_content, encoding="utf-8", newline="\n")


def main() -> int:
    argp = argparse.ArgumentParser(
        description="Tự động quét posts/*.html và cập nhật danh sách bài viết trong blog.html"
    )
    argp.add_argument(
        "--wrap",
        action="store_true",
        help="Tự bọc khung giao diện HUD cho những file HTML thuần chưa có header HUD",
    )
    args = argp.parse_args()

    if not POSTS_DIR.exists():
        POSTS_DIR.mkdir(parents=True, exist_ok=True)

    html_files = sorted(
        p for p in POSTS_DIR.iterdir()
        if p.is_file() and p.suffix.lower() == ".html" and not p.name.startswith("_")
    )

    posts: list[PostMeta] = []
    unwrapped_files: list[str] = []
    wrapped_count = 0

    for path in html_files:
        try:
            meta, parser, raw_html = read_post(path)
        except Exception as exc:
            print(f"[LỖI] Không đọc được {path.name}: {exc}", file=sys.stderr)
            continue

        if not parser.has_hud_layout:
            if args.wrap:
                path.write_text(wrap_with_hud(meta, raw_html), encoding="utf-8", newline="\n")
                wrapped_count += 1
                print(f"[ĐÃ BỌC HUD] posts/{path.name}")
            else:
                unwrapped_files.append(path.name)

        posts.append(meta)

    # Sắp xếp mới nhất lên đầu
    posts.sort(key=lambda p: (p.date_sort, p.filename), reverse=True)

    update_blog_html(posts)

    print(f"[OK] Đã cập nhật blog.html với {len(posts)} bài viết:")
    for idx, p in enumerate(posts, start=1):
        print(f"  LOG-{idx:02d} | {p.date_display} | [{p.tag}] {p.title} -> posts/{p.filename}")

    if wrapped_count:
        print(f"[OK] Đã bọc giao diện HUD cho {wrapped_count} bài viết HTML thuần.")

    if unwrapped_files:
        print("\n[GỢI Ý] Các file sau chưa có khung giao diện HUD:")
        for name in unwrapped_files:
            print(f"  - posts/{name}")
        print(
            "  Bạn có thể chép posts/_template.html hoặc chạy:\n"
            "  python build_blog.py --wrap"
        )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
