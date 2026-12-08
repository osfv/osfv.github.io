# hi im iqad. iqad.me :)

## Security headers

[Cloudflare Pages](https://developers.cloudflare.com/pages/configuration/headers/)
reads [`_headers`](_headers) from the published directory. Include it alongside
`assets/`, the HTML and JavaScript files, and `site.css`. GitHub Pages and
`python serve.py` only apply the CSP and referrer policy embedded in the HTML.

Run `python scripts/check_headers.py https://PROJECT.pages.dev` with the Pages
deployment URL to check `/` and `/now`. Omit the URL to check iqad.me.

HSTS lasts one year on the responding host. Keep HTTPS working through any
hosting change, including a rollback.
