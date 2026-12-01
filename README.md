# Sand N Paper

Static website. No build step: open `index.html`, or run `python -m http.server` in this folder and visit http://localhost:8000.

- `*.html`: one file per page. The header and footer are repeated in each, so change them in every page.
- `css/style.css`: all styles. Colours and fonts are set at the top.
- `js/main.js`: menu, filters, image viewer, plan and exterior slider.
- `images/`: compressed images and the hero video.

## Added in this version

- `js/house.js`: the scroll-driven house on the home page. It loads Three.js 0.160.0 from jsDelivr. Without WebGL, or with reduced motion, visitors see four plain steps.
- `faq.html`: if an answer changes, change it in the structured data in the page head too. Four questions also appear on `index.html`.
- `house-design-*.html`: city pages.
- WhatsApp: the number is in the `wa.me` link near the footer of every page.
- `tools/set_domain.py`: run once with the final address, for example `python tools/set_domain.py https://your-domain.com`. It adds the link preview and canonical tags, `sitemap.xml` and `robots.txt`.
