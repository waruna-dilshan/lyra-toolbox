const http = require('http');
const https = require('https');
const readline = require('readline');
const { c, progressBar } = require('../../lib/ui');

const createPrompter = (externalAsk) => {
    if (externalAsk) return { ask: externalAsk, close: () => {} };
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
    return {
        ask: (q) => new Promise(resolve => rl.question(q, resolve)),
        close: () => rl.close()
    };
};

const SECURITY_HEADERS = [
    { key: 'strict-transport-security', label: 'HSTS (Strict-Transport-Security)' },
    { key: 'content-security-policy',   label: 'CSP (Content-Security-Policy)' },
    { key: 'x-frame-options',           label: 'X-Frame-Options (Clickjacking)' },
    { key: 'x-content-type-options',    label: 'X-Content-Type-Options (MIME)' },
    { key: 'referrer-policy',           label: 'Referrer-Policy' },
    { key: 'permissions-policy',        label: 'Permissions-Policy' }
];

const fetchHeaders = (targetUrl) => new Promise((resolve, reject) => {
    const parsed = new URL(targetUrl);
    const client = parsed.protocol === 'https:' ? https : http;
    const req = client.request(parsed, { method: 'HEAD', timeout: 10000 }, (res) => {
        resolve({ statusCode: res.statusCode, headers: res.headers });
    });
    req.on('error', reject);
    req.on('timeout', () => { req.destroy(); reject(new Error('Request timed out')); });
    req.end();
});

module.exports = {
    meta: {
        name: 'HeaderScan',
        command: 'scan',
        category: 'WEB',
        desc: 'Audit website HTTP security headers'
    },
    run: async (args = [], externalAsk = null) => {
        const prompter = createPrompter(externalAsk);
        try {
            let rawUrl = args.find(a => !a.startsWith('-'));
            if (!rawUrl) {
                rawUrl = (await prompter.ask(`\n  ${c.cyan}Enter target URL (e.g. https://example.com): ${c.reset}`)).trim();
            }
            if (!rawUrl) return;
            if (!/^https?:\/\//i.test(rawUrl)) rawUrl = 'https://' + rawUrl;

            console.log(`\n  ${c.cyan}[*] Auditing headers for:${c.reset} ${rawUrl}`);
            await progressBar('Scanning headers', 700);

            const { statusCode, headers } = await fetchHeaders(rawUrl);
            console.log(`\n  ${c.gray}──────────────────────────────────────────${c.reset}`);
            console.log(`  ${c.cyan}HTTP Status:${c.reset} ${statusCode}`);
            console.log(`  ${c.cyan}Server:${c.reset}      ${headers['server'] || 'Hidden'}\n`);

            let score = 0;
            for (const item of SECURITY_HEADERS) {
                const val = headers[item.key];
                if (val) {
                    score++;
                    console.log(`  ${c.green}[✓]${c.reset} ${item.label}`);
                } else {
                    console.log(`  ${c.red}[✗]${c.reset} ${item.label} ${c.gray}(Missing)${c.reset}`);
                }
            }

            const pct = Math.round((score / SECURITY_HEADERS.length) * 100);
            console.log(`\n  ${c.cyan}Security Score:${c.reset} ${pct >= 70 ? c.green : pct >= 40 ? c.yellow : c.red}${score}/${SECURITY_HEADERS.length} (${pct}%)${c.reset}`);
            console.log(`  ${c.gray}──────────────────────────────────────────${c.reset}\n`);
        } catch (err) {
            console.log(`\n  ${c.red}[✗] Error:${c.reset} ${err.message}\n`);
        } finally {
            prompter.close();
        }
    }
};