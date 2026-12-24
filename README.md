# SafeClick — Check before you …

SafeClick is a responsive cybersecurity web application built with **Next.js (App Router)**, **TypeScript**, and **React**. It helps visitors inspect suspicious links for common structural warning signs before opening them—without creating an account or fetching the target URL.

## Key Features
- **Static Server-Side Inspection**: Validates and analyzes `http://` and `https://` URLs on the server without making outbound network requests.
- **Safety Guardrails**: Rejects embedded credentials (`user@host`), malformed URLs, and local/private network addresses.
- **Clear Signals**: Checks HTTPS vs. HTTP, raw IP addresses, Punycode/encoded domains, long subdomain chains, `@` obfuscation, and heavy encoding.
- **Security Headers**: Configured with CSP, HSTS, `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, and `Permissions-Policy`.
- **Subdued Binary Background**: Smooth green binary canvas animation that respects `prefers-reduced-motion`.

## Run Locally

1. Install dependencies:
   ```bash
   npm install
   ```

2. Run the development server:
   ```bash
   npm run dev
   ```
   Open [http://localhost:3000](http://localhost:3000).

3. Verify production build:
   ```bash
   npm run build
   npm start
   ```

## Deploy to GitHub & Vercel

1. Push the project to GitHub:
   ```bash
   git init
   git add .
   git commit -m "Initial SafeClick release"
   git branch -M main
   git remote add origin https://github.com/YOUR_USERNAME/safeclick.git
   git push -u origin main
   ```

2. Import on Vercel:
   - Go to [vercel.com/new](https://vercel.com/new).
   - Select your `safeclick` repository.
   - Keep the default Next.js build settings (`npm run build`).
   - Click **Deploy**.

No environment variables or external API keys are required.
