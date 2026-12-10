# RAVENPORT

**Where commerce finds its way.**

RAVENPORT is a global multi-category commercial marketplace connecting buyers, sellers, service providers, transporters and opportunities.

- **Initial market:** Kenya  
- **Long-term:** International  
- **Core model:** Two-directional marketplace (Listings + Wanted requests)

## Pages

| File | Description |
|------|-------------|
| `index.html` | Landing page |
| `explore.html` | Browse listings |
| `wanted.html` | Wanted / demand requests |
| `categories.html` | Marketplace departments |
| `how-it-works.html` | Transaction lifecycle |
| `about.html` | Vision & philosophy |
| `login.html` / `register.html` | Auth screens (demo) |

## Tech

- Pure HTML, CSS, JavaScript (no build step required)
- Mobile-first responsive design
- Ready for future upgrade to React + Supabase

## Local development

1. Open the folder in VS Code
2. Install the **Live Server** extension (optional but recommended)
3. Right-click `index.html` → **Open with Live Server**

Or simply open `index.html` in your browser.

## Deploy to Netlify

### Option A – Drag & Drop (fastest)
1. Go to [https://app.netlify.com](https://app.netlify.com)
2. Drag the entire `ravenport` folder onto the Netlify dashboard

### Option B – From GitHub (recommended)
1. Push this repo to GitHub
2. In Netlify → **Add new site** → **Import an existing project**
3. Connect the GitHub repo
4. Build settings:
   - **Build command:** *(leave empty)*
   - **Publish directory:** `.` (or leave as root)
5. Deploy

## Project structure

```
ravenport/
├── index.html
├── explore.html
├── wanted.html
├── categories.html
├── how-it-works.html
├── about.html
├── login.html
├── register.html
├── styles.css
├── app.js
└── README.md
```

---

© 2026 RAVENPORT
