# Publishing Xhale

`npm run release` refills this folder from the source. Run it after any change to the extension.

## 1. Put the site up

It comes first, because the store asks for the privacy policy link.

1. In Netlify, add a new site and drop in the `site` folder.
2. Under **Domain management**, add `xhale.antoniosantos.me`. The domain already uses Netlify's DNS, so there should be nothing else to set.
3. Check that https://xhale.antoniosantos.me/privacy/ opens.

## 2. Send it to the Chrome Web Store

In the [developer dashboard](https://chrome.google.com/webstore/devconsole):

| Field | File |
| --- | --- |
| Package | `xhale.zip` |
| Title and summary | Come from the zip. Copies in `store/title.txt` and `store/summary.txt` |
| Description | `store/description.txt` |
| Store icon | `store/icon-128.png` |
| Screenshots, in order | `store/screenshot-1` to `screenshot-5` |
| Small promo tile | `store/promo-small.png` |
| Marquee promo tile | `store/promo-marquee.png` |
| Category, links, privacy answers | `store/form-answers.md` |
| Promo video, optional | Upload `../trailer/xhale.mp4` to YouTube with `store/youtube.txt`, then paste the link |

## 3. Send it to Firefox

At [addons.mozilla.org](https://addons.mozilla.org/developers/addon/submit/), choose to list it on the site and upload `xhale-firefox.zip`. The text and images are the same. The answers it wants are at the end of `store/form-answers.md`.

## 4. Once Firefox approves it

Xhale is already on the [Chrome Web Store](https://chromewebstore.google.com/detail/xhale-clean-feed-focus-mo/adbknamagfjaljkffjnmpjdbepfckhbh), and the site links to it. For Firefox, paste its link into `data-firefox=""` at the top of `site/index.html` and put the site up again. Firefox visitors then get "Add to Firefox" instead of "Coming soon to Firefox". The page's descriptions and the last question also say Chrome only for now.

Then, so people can find the site: add it to [Google Search Console](https://search.google.com/search-console), send it `sitemap.xml`, and link to it from antoniosantos.me.
