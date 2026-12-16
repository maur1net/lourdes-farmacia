# Lourdes Farmacia

**English** · [Español](README.es.md)

Website for a real, independent pharmacy in Aimogasta, La Rioja (Argentina), with a content panel so the owners can update opening hours, on-call shifts and the rest of the content without touching code.

**Live site:** [lourdesfarmacia.com.ar](https://lourdesfarmacia.com.ar)

> The phone number, email and pharmacist's name in this repository are sample data. Everything else matches the production site.

## Screenshots

| Home (desktop) | Assistant (mobile) |
|---|---|
| ![Home page on desktop](docs/screenshots/home-desktop.png) | ![Daisy assistant on mobile](docs/screenshots/assistant-mobile.png) |

| Hours and on-call shifts | Admin panel |
|---|---|
| ![Weekly hours and on-call shifts](docs/screenshots/hours.png) | ![Decap CMS admin panel](docs/screenshots/admin-panel.png) |

## Features

- **Admin panel with Decap CMS.** The pharmacy edits hours, on-call shifts, services, brands, health insurers (with logos) and Instagram posts at `/admin`. Each save is a commit to GitHub, and Netlify republishes the site. Access is invite-only through Netlify Identity.
- **Live open/closed indicator.** The hero, the footer and the chat button show whether the pharmacy is open and until when. It is computed in the browser from the weekly schedule and the on-call dates, and refreshes every minute.
- **Rule-based virtual assistant.** "Daisy" answers frequent questions (hours, health insurance, prescriptions, stock, directions) by keyword matching across 16 topics. Every answer ends with a next step, such as opening WhatsApp with the message already written or opening the map. No server and no API costs.
- **WhatsApp and Google Maps integration.** Click-to-chat links with prefilled messages, a floating WhatsApp button, an embedded map and "get directions" links.
- **Technical SEO.** `schema.org/Pharmacy` structured data (address, coordinates, hours, phone, social profiles) kept in sync with the content, plus `sitemap.xml`, `robots.txt`, canonical URL, Open Graph tags and a 301 redirect from the Netlify subdomain to the custom domain.
- **Health insurer search.** Filters as you type, ignoring accents and case. Each insurer shows its logo and falls back to its initials if the image is missing.
- **Brand identity.** The logo is animated with the "L" and the "F" joining. Its strokes were extracted as vectors from the client's brand-guidelines PDF.
- **Interface details.** Scroll-driven CSS animations with a fallback for older browsers, a draggable carousel with momentum, dark mode, and support for the system's reduced-motion setting.

## Stack

| Area | Tools |
|---|---|
| Frontend | HTML5, CSS3 (Grid, Flexbox, custom properties, scroll-driven animations), vanilla JavaScript (ES6+), SVG |
| Content | Decap CMS, Netlify Identity, Git Gateway, JSON |
| Hosting | Netlify (continuous deployment from GitHub), Netlify DNS, Let's Encrypt |
| SEO | schema.org JSON-LD, sitemap, robots.txt, Open Graph, Google Search Console |
| Tooling | Git, Python (Pillow and PyMuPDF for image and vector work) |

No frameworks, no build step and no npm dependencies in the site itself.

## Project structure

```
index.html          Page markup, SEO metadata and structured data
datos.json          All the pharmacy's content (edited by the admin panel)
css/estilos.css     All styles; colors and sizes live in :root variables
js/cargar.js        Loads datos.json, then starts the page
js/app.js           Builds the page: hours, open/closed state, contact, map, animations
js/chatbot.js       The rule-based assistant
admin/              Decap CMS panel (index.html + config.yml)
img/                Logos, photos and icons
netlify.toml        Publish settings, admin noindex header and domain redirect
```

## Running locally

The page loads `datos.json` with `fetch`, so it needs to be served over HTTP. Opening `index.html` by double-clicking it does not work.

```bash
python -m http.server 8010
```

Then open `http://localhost:8010`.

To try the admin panel without logging in, run the Decap local backend in a second terminal and open `http://localhost:8010/admin/`. Changes are written straight to your local `datos.json`.

```bash
npx decap-server
```

## Deployment

1. **Netlify.** Connect the GitHub repository. There is no build command and the publish directory is the repository root (see `netlify.toml`). Every push to `main` deploys the site.
2. **Admin panel.** In Netlify, enable Identity, set registration to invite-only, and enable Git Gateway. Invite the people who will edit the content.
3. **Domain and DNS.** Add the custom domain in Netlify and use Netlify DNS. Netlify returns four nameservers. The `.com.ar` domain is registered at NIC Argentina, where the domain's delegation is pointed to those nameservers.
4. **HTTPS.** Netlify issues and renews a Let's Encrypt certificate automatically once DNS resolves. The `www` subdomain and the Netlify subdomain redirect to the main domain.

## License

The source code is released under the [MIT License](LICENSE).

The MIT License covers the code only. The pharmacy's name, logo and photos belong to Lourdes Farmacia. The health insurer and brand logos are trademarks of their respective owners. The OSDE logo comes from Wikimedia Commons under CC BY-SA 4.0. None of these assets are covered by the MIT License.

## Author

Designed and built by Mauricio Herrera, with AI-assisted development using Claude Code.
