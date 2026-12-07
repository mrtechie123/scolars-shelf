# Gautham Enterprise – Pre-Owned College Books

A static, multi-view website built with HTML, CSS, JavaScript, and JSON—ready for GitHub Pages with zero build steps.

## Folder Structure
- `index.html` – Main application shell with dedicated views (`#home`, `#books`, `#book/<id>`, `#how`, `#sell`, `#join`)
- `css/styles.css` – Responsive styling, dark-mode support, and smooth hardware-accelerated transitions
- `js/app.js` – Hash router, search/filter/sort logic, book detail view, and interactive student reviews
- `data/books.json` – Book catalog, descriptions, and initial reviews
- `data/config.json` – Business name, tagline, WhatsApp number, and seller share percentage
- `images/.gitkeep` – Place your book cover images inside this `images/` folder

## Setup & Deployment on GitHub
1. Edit `data/config.json` and replace `whatsapp` with your WhatsApp number including country code (e.g., `919876543210`).
2. Update `data/books.json` to add or mark books as `"sold": true`.
3. Upload all extracted files and folders (`css/`, `js/`, `data/`, `images/`, `index.html`, `README.md`) to your GitHub repository.
4. Go to **Settings > Pages**, select `main` branch and `/ (root)` folder, and click **Save**.
