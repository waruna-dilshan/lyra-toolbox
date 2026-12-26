const readline = require('readline');
const path = require('path');
const fs = require('fs');
const { c, progressBar } = require('../../lib/ui');

const getChromiumPath = () => {
    const paths = [
        '/data/data/com.termux/files/usr/bin/chromium-browser',
        '/data/data/com.termux/files/usr/bin/chromium'
    ];
    return paths.find(p => fs.existsSync(p)) || null;
};

const getSavePath = (fileName) => {
    const baseDir = '/data/data/com.termux/files/home/storage/downloads/LyraToolbox';
    if (!fs.existsSync(baseDir)) fs.mkdirSync(baseDir, { recursive: true });
    return path.join(baseDir, path.basename(fileName));
};

const validateUrl = (rawUrl) => {
    if (!rawUrl) return null;
    try {
        const parsed = new URL(rawUrl);
        return ['http:', 'https:'].includes(parsed.protocol) ? parsed.href : null;
    } catch {
        return null;
    }
};

const createPrompter = (externalAsk) => {
    if (externalAsk) return { ask: externalAsk, close: () => {} };
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
    return {
        ask: (q) => new Promise(resolve => rl.question(q, resolve)),
        close: () => rl.close()
    };
};

module.exports = {
    meta: {
        name: 'LyraSnap',
        command: 'snap',
        category: 'WEB',
        desc: 'Mobile full-page screenshot (optional Chromium)'
    },
    run: async (args = [], externalAsk = null) => {
        let puppeteer;
        try {
            puppeteer = require('puppeteer-core');
        } catch {
            console.log(`\n  ${c.yellow}[!] LyraSnap requires optional component: puppeteer-core${c.reset}`);
            console.log(`  ${c.gray}To enable screenshots, run once:${c.reset}`);
            console.log(`    ${c.cyan}pkg install tur-repo -y && pkg install chromium -y${c.reset}`);
            console.log(`    ${c.cyan}npm install puppeteer-core${c.reset}\n`);
            return;
        }

        const prompter = createPrompter(externalAsk);
        let browser;
        try {
            let rawUrl = args.find(arg => !arg.startsWith('-'));
            if (!rawUrl) rawUrl = (await prompter.ask(`\n  ${c.cyan}Enter target URL: ${c.reset}`)).trim();
            const url = validateUrl(rawUrl);

            if (!url) {
                console.log(`\n  ${c.red}[✗] Invalid URL.${c.reset} Use http:// or https://\n`);
                return;
            }

            const executablePath = getChromiumPath();
            if (!executablePath) {
                console.log(`\n  ${c.red}[✗] Chromium not found.${c.reset}`);
                console.log(`  ${c.gray}Run:${c.reset} ${c.cyan}pkg install tur-repo -y && pkg install chromium -y${c.reset}\n`);
                return;
            }

            console.log(`\n  ${c.cyan}[*] Starting headless Chromium...${c.reset}`);
            browser = await puppeteer.launch({
                executablePath,
                headless: true,
                args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage', '--disable-gpu']
            });

            const page = await browser.newPage();
            await page.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true });
            await page.goto(url, { waitUntil: 'networkidle2', timeout: 60000 });

            let currentScrollY = 0;
            let lastScrollHeight = await page.evaluate(() => document.body.scrollHeight);
            let noGrowCount = 0;
            let nextWarnAt = 8000;

            while (true) {
                currentScrollY += 600;
                await page.evaluate((y) => window.scrollTo(0, y), currentScrollY);
                await new Promise(r => setTimeout(r, 600));
                const scrollHeight = await page.evaluate(() => document.body.scrollHeight);

                if (currentScrollY >= scrollHeight) {
                    if (scrollHeight === lastScrollHeight) {
                        if (++noGrowCount >= 3) break;
                    } else noGrowCount = 0;
                }

                if (currentScrollY >= nextWarnAt) {
                    const ans = (await prompter.ask(`  ${c.yellow}[!] Tall page (${scrollHeight}px). Continue? (y/n): ${c.reset}`)).trim().toLowerCase();
                    if (ans === 'y' || ans === 'yes') nextWarnAt = currentScrollY + 5000;
                    else break;
                }
                lastScrollHeight = scrollHeight;
            }

            await page.evaluate(() => window.scrollTo(0, 0));
            await progressBar('Capturing', 900);

            const savePath = getSavePath(`lyrasnap_${Date.now()}.png`);
            await page.screenshot({ path: savePath, fullPage: true });
            console.log(`  ${c.green}[✓] Saved to:${c.reset} ${savePath}\n`);
        } catch (error) {
            console.error(`\n  ${c.red}[✗] Error:${c.reset}`, error.message, '\n');
        } finally {
            prompter.close();
            if (browser) await browser.close();
        }
    }
};