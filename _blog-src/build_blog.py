#!/usr/bin/env python3
"""Builds the Mama Got Junk blog (Spec 6) into a checkout of mamagotjunk-temp-site.

usage: build_blog.py <repo_dir> <publish_count>

- Reuses the live page template (head styles, nav, footer, chat widget block)
  from pricing.html so the blog matches the rest of the site.
- Adds a "Blog" link to the More menu and the footer on every existing page
  (idempotent).
- Writes blog/index.html, one folder per published article, blog/blog.css,
  sitemap.xml and robots.txt. Only the first <publish_count> articles (by
  date) are written, so each weekly release is one more article.
"""
import html, json, math, os, re, sys
from datetime import date
from PIL import Image

REPO, N = sys.argv[1], int(sys.argv[2])
SRC = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'articles')
SITE = 'https://mamagotjunk.com'
ORG = {"@type": "Organization", "name": "Mama Got Junk LLC", "url": SITE + "/",
       "logo": {"@type": "ImageObject", "url": SITE + "/mama-got-junk-logo.webp"}}

def esc(s): return html.escape(s, quote=True)

# ---------------------------------------------------------------- articles
def load(path):
    raw = open(path, encoding='utf-8').read()
    head, body = raw.split('\n---\n', 1)
    meta = {}
    for line in head.strip().splitlines():
        k, v = line.split(':', 1); meta[k.strip()] = v.strip()
    meta['body'] = body
    meta['date'] = date.fromisoformat(meta['date'])
    return meta

posts = sorted((load(os.path.join(SRC, f)) for f in os.listdir(SRC) if f.endswith('.md')), key=lambda p: p['date'])
published = posts[:N]

def inline(t):
    t = esc(t)
    t = re.sub(r'\*\*(.+?)\*\*', r'<strong>\1</strong>', t)
    t = re.sub(r'\[([^\]]+)\]\(([^)\s]+)\)', lambda m: f'<a class="link" href="{m.group(2)}">{m.group(1)}</a>', t)
    return t.replace('&quot;', '"').replace('&#x27;', "'")

def img_size(name):
    with Image.open(os.path.join(REPO, name)) as im: return im.size

def cta_inline():
    return ('<aside class="cta-inline" aria-label="Free quote"><p>Got photos? Mama confirms your price before anything leaves your home.</p>'
            '<a class="button" href="/quote.html">Start Your Free Quote</a></aside>')

def render_body(md):
    out, lines, i = [], md.strip('\n').split('\n'), 0
    def take_list(j, ordered):
        items = []
        pat = r'^\d+\.\s+' if ordered else r'^-\s+'
        while j < len(lines) and re.match(pat, lines[j]):
            items.append(re.sub(pat, '', lines[j])); j += 1
        return items, j
    while i < len(lines):
        ln = lines[i]
        if not ln.strip(): i += 1; continue
        if ln.strip() == ':::cta': out.append(cta_inline()); i += 1; continue
        m = re.match(r'^:::(note|tip|checklist)$', ln.strip())
        if m:
            kind, j = m.group(1), i + 1
            inner = []
            while lines[j].strip() != ':::': inner.append(lines[j]); j += 1
            if kind == 'checklist':
                items = [re.sub(r'^-\s+', '', x) for x in inner if x.strip()]
                out.append('<ul class="checklist">' + ''.join(f'<li>{inline(x)}</li>' for x in items) + '</ul>')
            else:
                label = 'Pricing note' if kind == 'note' else "Mama's tip"
                out.append(f'<aside class="{kind}" aria-label="{label}"><p>' + inline(' '.join(x.strip() for x in inner if x.strip())) + '</p></aside>')
            i = j + 1; continue
        if ln.startswith('### '): out.append(f'<h3>{inline(ln[4:])}</h3>'); i += 1; continue
        if ln.startswith('## '): out.append(f'<h2>{inline(ln[3:])}</h2>'); i += 1; continue
        if ln.startswith('| '):
            rows = []
            while i < len(lines) and lines[i].startswith('| '):
                rows.append([c.strip() for c in lines[i].strip().strip('|').split('|')]); i += 1
            th = ''.join(f'<th scope="col">{inline(c)}</th>' for c in rows[0])
            tb = ''.join('<tr>' + f'<th scope="row">{inline(r[0])}</th>' + ''.join(f'<td>{inline(c)}</td>' for c in r[1:]) + '</tr>' for r in rows[1:])
            out.append(f'<div class="table-wrap"><table><thead><tr>{th}</tr></thead><tbody>{tb}</tbody></table></div>'); continue
        if re.match(r'^-\s+', ln):
            items, i = take_list(i, False); out.append('<ul>' + ''.join(f'<li>{inline(x)}</li>' for x in items) + '</ul>'); continue
        if re.match(r'^\d+\.\s+', ln):
            items, i = take_list(i, True); out.append('<ol>' + ''.join(f'<li>{inline(x)}</li>' for x in items) + '</ol>'); continue
        m = re.match(r'^!\[([^\]]*)\]\(([^)\s]+)(?:\s+"([^"]*)")?\)$', ln)
        if m:
            alt, src, cap = m.groups(); w, h = img_size(src)
            fig = f'<figure class="post-figure"><img src="/{src}" width="{w}" height="{h}" alt="{esc(alt)}" loading="lazy" decoding="async">'
            if cap: fig += f'<figcaption>{inline(cap)}</figcaption>'
            out.append(fig + '</figure>'); i += 1; continue
        para = [ln]; i += 1
        while i < len(lines) and lines[i].strip() and not re.match(r'^(#|-\s|\d+\.\s|\||:::|!\[)', lines[i]):
            para.append(lines[i]); i += 1
        out.append(f'<p>{inline(" ".join(para))}</p>')
    return '\n'.join(out)

def words(md): return len(re.findall(r"[A-Za-z0-9']+", re.sub(r'\(([^)]*)\)', '', md)))
def nice(d): return d.strftime('%b ') + str(d.day) + d.strftime(', %Y')

# ---------------------------------------------------------------- nav/footer on existing pages
NAV_PAT = re.compile(r'(<a href="/faq\.html"[^>]*>FAQ</a>)(?!<a href="/blog/")(<a href="/careers(?:\.html)?"[^>]*>Careers</a>)')
FOOT_PAT = re.compile(r'(<a href="/gallery\.html"[^>]*>Gallery</a>)(?!<a href="/blog/")(<a href="/careers(?:\.html)?"[^>]*>Careers</a>)')
changed = []
for f in sorted(os.listdir(REPO)) + ['feedback/index.html']:
    p = os.path.join(REPO, f)
    if not f.endswith('.html') or not os.path.isfile(p): continue
    s = open(p, encoding='utf-8').read()
    s2, n1 = NAV_PAT.subn(r'\1<a href="/blog/">Blog</a>\2', s)
    s2, n2 = FOOT_PAT.subn(r'\1<a href="/blog/">Blog</a>\2', s2)
    if s2 != s:
        open(p, 'w', encoding='utf-8').write(s2); changed.append((f, n1, n2))

# ---------------------------------------------------------------- template from pricing.html
tpl = open(os.path.join(REPO, 'pricing.html'), encoding='utf-8').read()
style = tpl[tpl.index('<style>'):tpl.index('</style>') + len('</style>')]
# Any stylesheet/script tags placed between the viewport meta and <title> on the
# template page (e.g. the mobile CTA include from Spec 5) are carried over too.
pre_title = re.search(r'<meta name="viewport"[^>]*>(.*?)<title>', tpl, re.S).group(1)
pre_title = ''.join(re.findall(r'<link rel="stylesheet"[^>]*>|<script src="[^"]*"[^>]*></script>', pre_title))
assets = re.search(r'</style>(<link rel="stylesheet" href="/logo-placement\.css[^>]*>.*?</script>)</head>', tpl, re.S).group(1)
assets = assets.split('</head>')[0]
body_open = tpl[tpl.index('<body>'):tpl.index('<main>')]
body_open = body_open.replace(' aria-current="page"', '')
body_open = body_open.replace('<a href="/blog/">Blog</a>', '<a href="/blog/" aria-current="page">Blog</a>')
foot = tpl[tpl.index('</main>') + len('</main>'):]

def page(title, desc, canonical, og_type, og_image, jsonld, main, extra_head=''):
    head = ('<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">' + pre_title +
            f'<title>{esc(title)}</title><meta name="description" content="{esc(desc)}"><link rel="canonical" href="{canonical}">'
            '<meta name="robots" content="index,follow,max-image-preview:large">'
            f'<meta property="og:title" content="{esc(title)}"><meta property="og:description" content="{esc(desc)}">'
            f'<meta property="og:type" content="{og_type}"><meta property="og:url" content="{canonical}"><meta property="og:image" content="{og_image}">'
            '<meta property="og:site_name" content="Mama Got Junk"><meta name="twitter:card" content="summary_large_image">'
            f'<meta name="theme-color" content="#ed2f8e">{extra_head}'
            + ''.join(f'<script type="application/ld+json">{json.dumps(j, ensure_ascii=False, separators=(",", ":"))}</script>' for j in jsonld)
            + style + assets + '<link rel="stylesheet" href="/blog/blog.css?v=20261204"></head>')
    return head + body_open + '<main>' + main + '</main>' + foot

def crumbs(items):
    return {"@context": "https://schema.org", "@type": "BreadcrumbList", "itemListElement": [
        {"@type": "ListItem", "position": n + 1, "name": name, "item": url} for n, (name, url) in enumerate(items)]}

def card(p, heading='h2'):
    w, h = img_size(p['hero'])
    return (f'<article class="post-card"><a class="post-card-img" href="/blog/{p["slug"]}/" tabindex="-1" aria-hidden="true">'
            f'<img src="/{p["hero"]}" width="{w}" height="{h}" alt="" loading="lazy" decoding="async"></a>'
            f'<div class="post-card-body"><time datetime="{p["date"].isoformat()}">{nice(p["date"])}</time>'
            f'<{heading}><a href="/blog/{p["slug"]}/">{esc(p["h1"])}</a></{heading}><p>{esc(p["excerpt"])}</p>'
            f'<a class="link" href="/blog/{p["slug"]}/" aria-label="Read: {esc(p["h1"])}">Read the guide</a></div></article>')

# ---------------------------------------------------------------- write blog
blog_dir = os.path.join(REPO, 'blog')
os.makedirs(blog_dir, exist_ok=True)
for d in os.listdir(blog_dir):  # remove article folders not in this release
    if os.path.isdir(os.path.join(blog_dir, d)) and d not in {p['slug'] for p in published}:
        import shutil; shutil.rmtree(os.path.join(blog_dir, d))

for p in published:
    url = f'{SITE}/blog/{p["slug"]}/'
    w, h = img_size(p['hero'])
    mins = max(1, math.ceil(words(p['body']) / 200))
    body_html = render_body(p['body'])
    related = [q for q in sorted(published, key=lambda q: q['date'], reverse=True) if q is not p][:3]
    rel_html = ('<section class="related" aria-labelledby="related-h"><div class="wrap"><h2 id="related-h">More from the blog</h2>'
                '<div class="post-grid">' + ''.join(card(q, 'h3') for q in related) + '</div></div></section>') if related else ''
    main = (f'<article class="post"><header class="page-hero post-header"><div class="wrap">'
            f'<nav class="crumbs" aria-label="Breadcrumb"><a href="/">Home</a> <span aria-hidden="true">/</span> <a href="/blog/">Blog</a></nav>'
            f'<h1>{esc(p["h1"])}</h1>'
            f'<p class="byline"><time datetime="{p["date"].isoformat()}">{nice(p["date"])}</time> · {mins} min read · By the Mama Got Junk crew</p>'
            f'</div></header>'
            f'<div class="wrap post-wrap"><figure class="post-hero"><img src="/{p["hero"]}" width="{w}" height="{h}" alt="{esc(p["hero_alt"])}" fetchpriority="high" decoding="async"></figure>'
            f'<div class="post-body">{body_html}'
            f'<section class="article-end" aria-labelledby="end-h"><h2 id="end-h">Start your free quote</h2><p>{inline(p["end_text"])} {inline(p["end_link"])}</p>'
            f'<a class="button" href="/quote.html">Start Your Free Quote</a></section>'
            f'</div></div></article>{rel_html}')
    posting = {"@context": "https://schema.org", "@type": "BlogPosting", "headline": p['h1'], "description": p['description'],
               "image": [f'{SITE}/{p["hero"]}'], "datePublished": p['date'].isoformat(), "dateModified": p['date'].isoformat(),
               "author": ORG, "publisher": ORG, "mainEntityOfPage": {"@type": "WebPage", "@id": url}, "url": url,
               "inLanguage": "en-US", "wordCount": words(p['body'])}
    doc = page(p['title_tag'], p['description'], url, 'article', f'{SITE}/{p["hero"]}',
               [posting, crumbs([("Home", SITE + "/"), ("Blog", SITE + "/blog/"), (p['h1'], url)])], main,
               extra_head=f'<meta property="article:published_time" content="{p["date"].isoformat()}">')
    os.makedirs(os.path.join(blog_dir, p['slug']), exist_ok=True)
    open(os.path.join(blog_dir, p['slug'], 'index.html'), 'w', encoding='utf-8').write(doc)

newest = sorted(published, key=lambda q: q['date'], reverse=True)
idx_main = ('<header class="page-hero"><div class="wrap"><span class="eyebrow">Mama\'s blog</span><h1>THE MAMA GOT JUNK BLOG.</h1>'
            '<p class="lead">Straight answers to the questions Twin Cities customers ask us most: pricing, prep, cleanouts and cleanup. New posts every week.</p>'
            '<p class="hero-cta"><a class="button" href="/quote.html">Start Your Free Quote</a></p></div></header>'
            '<section class="blog-list" aria-label="Articles"><div class="wrap"><div class="post-grid">' + ''.join(card(q) for q in newest) + '</div></div></section>'
            '<section class="cta"><div class="wrap"><div><h2>READY TO RECLAIM YOUR SPACE?</h2><p>Upload a few photos, choose your load size and tell us when you need help.</p></div>'
            '<a class="button-dark" href="/quote.html">Start Your Free Quote</a></div></section>')
blog_ld = {"@context": "https://schema.org", "@type": "Blog", "name": "The Mama Got Junk Blog", "url": SITE + "/blog/", "publisher": ORG,
           "blogPost": [{"@type": "BlogPosting", "headline": q['h1'], "url": f'{SITE}/blog/{q["slug"]}/', "datePublished": q['date'].isoformat()} for q in newest]}
open(os.path.join(blog_dir, 'index.html'), 'w', encoding='utf-8').write(
    page('Junk Removal Tips & Guides | Mama Got Junk Blog',
         'Junk removal tips from Mama Got Junk: pricing, couch and mattress removal, garage and basement cleanouts and renovation cleanup across the Twin Cities.',
         SITE + '/blog/', 'website', f'{SITE}/{newest[0]["hero"]}', [blog_ld, crumbs([("Home", SITE + "/"), ("Blog", SITE + "/blog/")])], idx_main))

# ---------------------------------------------------------------- sitemap + robots
static = ['/', '/services', '/pricing', '/service-areas', '/gallery', '/testimonials', '/faq', '/quote', '/careers', '/privacy', '/terms']
urls = [f'  <url><loc>{SITE}{u}</loc></url>' for u in static]
urls.append(f'  <url><loc>{SITE}/blog/</loc><lastmod>{newest[0]["date"].isoformat()}</lastmod></url>')
urls += [f'  <url><loc>{SITE}/blog/{q["slug"]}/</loc><lastmod>{q["date"].isoformat()}</lastmod></url>' for q in published]
open(os.path.join(REPO, 'sitemap.xml'), 'w').write('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + '\n'.join(urls) + '\n</urlset>\n')
open(os.path.join(REPO, 'robots.txt'), 'w').write(f'User-agent: *\nAllow: /\n\nSitemap: {SITE}/sitemap.xml\n')

print('published:', [q['slug'] for q in published])
print('nav/footer updated:', changed)
