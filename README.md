# FoodTrack

A standalone food and nutrition tracker built with React and Vite.

## Features
- Daily calories, protein, carbohydrates and fat dashboard
- Searchable starter food database
- Breakfast, lunch, snacks and dinner logging
- Automatic nutrition calculation by quantity
- Custom food library with reusable nutrition values
- Food diary with remove-entry support
- Light and dark themes
- Browser localStorage persistence

## Run locally

Requires Node.js 20.19+ or 22.12+.

```bash
npm install
npm run dev
```

Open the Vite URL shown in the terminal (usually http://localhost:5173).

## Production build

```bash
npm run build
npm run preview
```

Deploy to Vercel using the Vite preset.

## Project structure

```text
FoodTrack/
├── index.html
├── package.json
├── README.md
└── src/
    ├── App.jsx
    ├── main.jsx
    └── styles.css
```

## Notes
Nutrition figures are approximate reference values and vary by brand, recipe, serving size and preparation. Custom food values are entered by the user in this starter version. AI recipe estimation should be implemented through a secure server-side endpoint; never expose API keys in frontend code.

## Next stage
1. Add Supabase authentication and PostgreSQL persistence.
2. Add a secure custom recipe nutrition estimation service.
3. Add weight history, weekly charts and export.
