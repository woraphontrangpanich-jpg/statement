import fs from 'node:fs';
// private/ is only ever served by the dev server on this machine. A build never contains it.
const mine = { name: 'my-statement', configureServer(s) { s.middlewares.use('/my-statement.json', (q, r) => { const f = new URL('./private/my-statement.json', import.meta.url); if (!fs.existsSync(f)) { r.statusCode = 404; return r.end(); } r.setHeader('content-type', 'application/json'); r.end(fs.readFileSync(f)); }); } };
// In the published page the browser itself blocks sending anything to another server.
const CSP = "default-src 'self'; script-src 'self' 'wasm-unsafe-eval'; worker-src 'self' blob:; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self' data:; connect-src 'self' data: blob:; form-action 'none'; base-uri 'none'";
const csp = { name: 'csp', apply: 'build', transformIndexHtml: () => [{ tag: 'meta', attrs: { 'http-equiv': 'Content-Security-Policy', content: CSP }, injectTo: 'head-prepend' }] };
// The site lives at /statement/, and the domain's root stays empty. Headers have to sit at the root of what is deployed.
const headers = { name: 'headers', apply: 'build', closeBundle: () => fs.writeFileSync(new URL('./dist/_headers', import.meta.url), `/*
  Content-Security-Policy: ${CSP}; frame-ancestors 'none'
  Strict-Transport-Security: max-age=31536000
  X-Content-Type-Options: nosniff
  Referrer-Policy: no-referrer
  Permissions-Policy: camera=(), microphone=(), geolocation=()
/statement/assets/*
  Cache-Control: public, max-age=31536000, immutable
`) };
export default { base: './', plugins: [mine, csp, headers], build: { outDir: 'dist/statement', emptyOutDir: true, chunkSizeWarningLimit: 900 } };
