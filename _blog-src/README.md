# Blog source (not published)

GitHub Pages (Jekyll) skips folders that start with `_`, so nothing here is served.

- `articles/*.md` — one file per post: a metadata header, `---`, then the body.
  Body supports `##`/`###` headings, paragraphs, `-` and `1.` lists, `| table |` rows,
  `[text](/link)`, `**bold**`, `![alt](image.jpg "caption")`, and blocks
  `:::cta`, `:::note … :::`, `:::tip … :::`, `:::checklist … :::`.
- `build_blog.py <repo_dir> <count>` regenerates `blog/`, `sitemap.xml` and `robots.txt`
  from the first `<count>` posts by date, reusing the page template from `pricing.html`,
  and adds the Blog link to site navigation if it is missing. Needs Python 3 + Pillow.

Weekly release: bump `<count>` by one, rebuild, review, commit.
