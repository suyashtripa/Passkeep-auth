# Passkeep

> A client-side sign-in / account-creation UI built with **React 19** and **Vite 8**.  
> No backend required — accounts live in `localStorage` and passwords are hashed locally with SHA-256.

---

## Features

- **Sign in** — log in with email + password
- **Create account** — register a new account with full name, email, and password
- **Password strength meter** — visual feedback as you type
- **Show / hide password** — toggle visibility per field
- **Form validation** — inline error messages for every field
- **Dashboard** — view your account details after signing in
- **Client-side hashing** — passwords are SHA-256 hashed before they are ever stored
- **localStorage persistence** — accounts survive page reloads
- **Fallback memory store** — works even when `localStorage` is blocked by the browser
- **Dark theme** — custom CSS with a brass-accent palette

---

## Tech Stack

| Tool | Version |
|---|---|
| [React](https://react.dev/) | ^19.2.7 |
| [Vite](https://vite.dev/) | ^8.1.1 |
| [@vitejs/plugin-react](https://www.npmjs.com/package/@vitejs/plugin-react) | ^6.0.3 |
| [Oxlint](https://oxc.rs/) | ^1.71.0 |

### Fonts (Google Fonts)

- **Fraunces** — serif headings
- **IBM Plex Mono** — monospace labels, metadata
- **Inter** — sans-serif body / form inputs

---

## Getting Started

```bash
# 1. Install dependencies
npm install

# 2. Start the dev server
npm run dev

# 3. Open the URL shown in the terminal
#    (default: http://localhost:5173)
```

### Build for production

```bash
npm run build
npm run preview
```

### Lint

```bash
npm run lint
```

---

## Project Structure

```
signin/
├── index.html                # HTML entry point
├── package.json
├── vite.config.js
├── public/
│   ├── favicon.svg
│   └── icons.svg
└── src/
    ├── main.jsx              # React root mount
    ├── App.jsx               # Main application component
    ├── App.css               # App-specific styles (currently empty)
    ├── index.css             # Global styles (CSS variables, layout, components)
    └── assets/
        ├── hero.png
        ├── react.svg
        └── vite.svg
```

---

## Security Architecture

**Passkeep is intentionally client-side only.** This makes it a demo / learning project — **not** suitable for production use without a proper server.

1. When a user creates an account, the password is hashed with **SHA-256** via the Web Crypto API (`crypto.subtle.digest`) **before** it is stored.
2. Only the hash is written to `localStorage` — the plain-text password is never persisted.
3. On sign-in, the entered password is hashed again and compared to the stored hash.
4. If `localStorage` is unavailable (e.g. private browsing in some browsers), the app falls back to an in-memory store that survives only for the current tab session.

> **Warning**  
> SHA-256 is not designed for password storage — a proper application would use a slow key-derivation function like **bcrypt**, **scrypt**, or **Argon2**. This project uses SHA-256 for simplicity and to demonstrate the Web Crypto API.

---

## Development Notes

- State management uses React hooks (`useState`, `useEffect`, `useCallback`) — no external state library.
- Validation runs entirely on the client before form submission.
- The responsive layout collapses the identity panel on screens narrower than 760 px.
- All styling is in `src/index.css` using CSS custom properties (variables) for theming.
- The project was scaffolded with `create vite@latest` using the React template.

---

## License

This project is provided for **educational and demonstration purposes** only.

