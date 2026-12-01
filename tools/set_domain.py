"""Add the tags that need the site's full web address, plus sitemap.xml and robots.txt.

Run once when the domain is known, and again if it changes or a page is added:
    python tools/set_domain.py https://your-domain.com
"""
import pathlib
import re
import sys

if len(sys.argv) != 2 or not re.fullmatch(r"https://[A-Za-z0-9.\-]+(/[A-Za-z0-9._~\-/]*)?", sys.argv[1]):
    sys.exit("Usage: python tools/set_domain.py https://your-domain.com")

base = sys.argv[1].rstrip("/")
root = pathlib.Path(__file__).resolve().parent.parent
START, END = "  <!-- domain tags -->\n", "  <!-- /domain tags -->\n"
urls = []

for page in sorted(root.glob("*.html")):
    text = page.read_text(encoding="utf-8")
    text = re.sub(re.escape(START) + ".*?" + re.escape(END), "", text, flags=re.S)
    url = base + "/" + ("" if page.name == "index.html" else page.name)
    tags = (
        START
        + f'  <link rel="canonical" href="{url}">\n'
        + f'  <meta property="og:url" content="{url}">\n'
        + f'  <meta property="og:image" content="{base}/images/share.jpg">\n'
        + '  <meta property="og:image:width" content="1200">\n'
        + '  <meta property="og:image:height" content="630">\n'
        + '  <meta name="twitter:card" content="summary_large_image">\n'
        + END
    )
    page.write_text(text.replace("</head>", tags + "</head>", 1), encoding="utf-8", newline="\n")
    urls.append(url)

entries = "".join(f"  <url><loc>{u}</loc></url>\n" for u in urls)
(root / "sitemap.xml").write_text(
    '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + entries + "</urlset>\n",
    encoding="utf-8", newline="\n")
(root / "robots.txt").write_text(f"User-agent: *\nAllow: /\n\nSitemap: {base}/sitemap.xml\n", encoding="utf-8", newline="\n")
print(f"Updated {len(urls)} pages for {base}")
