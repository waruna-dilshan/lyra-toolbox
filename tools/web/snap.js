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
    if (!fs.existsSync(baseDir)) {
        fs.mkdirSync(baseDir, { recursive: true });
    }
    return path.join(baseDir, path.basename(fileName));
};

const validateUrl = (rawUrl) => {
    if (!rawUrl) return null;
    try {
        const parsed = new URL(rawUrl);
        if (['http:', 'https:'].includes(parsed.protocol)) {
            return parsed.href;
        }
    } catch (e) {
        return null;
    }
    return null;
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
    run: async (args, externalAsk = null) => {
        // Optional dependency check (so the main toolbox installs fast without Chromium)
        let puppeteer;
        try {
            puppeteer = require('puppeteer-core');
        } catch (e) {
            console.log(`\n  ${c.yellow}[!] LyraSnap requires optional component: puppeteer-core${c.reset}`);
            console.log(`  ${c.gray}To enable screenshots, run these commands once:${c.reset}`);
            console.log(`    ${c.cyan}pkg install tur-repo -y && pkg install chromium -y${c.reset}`);
            console.log(`    ${c.cyan}npm install puppeteer-core${c.reset}\n`);
            return;
        }

        const rawUrl = args.find(arg => !arg.startsWith('-'));
        const url = validateUrl(rawUrl);

        if (!url) {
            console.log(`\n  ${c.cyan}LyraSnap CLI${c.reset} - Mobile Full-Page Screenshot`);
            console.log(`  ${c.red}Error:${c.reset} Please provide a valid URL (http:// or https://).`);
            console.log(`  ${c.gray}Usage: lyra snap https://example.com${c.reset}\n`);
            return;
        }

        const executablePath = getChromiumPath();
        if (!executablePath) {
            console.log(`\n  ${c.red}[✗] Chromium not found.${c.reset}`);
            console.log(`  ${c.gray}To enable screenshots, run:${c.reset}`);
            console.log(`    ${c.cyan}pkg install tur-repo -y && pkg install chromium -y${c.reset}\n`);
            return;
        }

        const prompter = createPrompter(externalAsk);
        let browser;

        try {
            console.log(`\n  ${c.cyan}[*] Starting headless Chromium...${c.reset}`);
            browser = await puppeteer.launch({
                executablePath,
                headless: true,
                args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage', '--disable-gpu']
            });

            const page = await browser.newPage();
            await page.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true });
            console.log(`  ${c.gray}[*] Mode: Mobile Full-Page (390px)${c.reset}`);
            console.log(`  ${c.cyan}[*] Loading target:${c.reset} ${url}`);

            await page.goto(url, { waitUntil: 'networkidle2', timeout: 60000 });
            console.log(`  ${c.cyan}[*] Scrolling page to load dynamic content...${c.reset}`);

            const INITIAL_LIMIT = 8000;
            const LOOP_CHECK_STEP = 5000;
            const SCROLL_STEP = 600;
            const MAX_NO_GROW_TRIES = 3;

            let nextWarnAt = INITIAL_LIMIT;
            let warnedHeightOnce = false;
            let currentScrollY = 0;
            let lastScrollHeight = await page.evaluate(() => document.body.scrollHeight);
            let noGrowCount = 0;

            while (true) {
                currentScrollY += SCROLL_STEP;
                await page.evaluate((y) => window.scrollTo(0, y), currentScrollY);
                await new Promise(r => setTimeout(r, 600));

                const scrollHeight = await page.evaluate(() => document.body.scrollHeight);

                if (currentScrollY >= scrollHeight) {
                    if (scrollHeight === lastScrollHeight) {
                        noGrowCount++;
                        if (noGrowCount >= MAX_NO_GROW_TRIES) {
                            console.log(`  ${c.green}[✓] Reached end of page (${scrollHeight}px).${c.reset}`);
                            break;
                        }
                    } else {
                        noGrowCount = 0;
                    }
                }

                if (currentScrollY >= nextWarnAt) {
                    if (!warnedHeightOnce) {
                        console.log(`\n  ${c.yellow}[!] Warning: This page is getting very tall (${scrollHeight}px).${c.reset}`);
                        console.log(`      ${c.gray}Continuing may produce an extremely long screenshot.${c.reset}`);
                        warnedHeightOnce = true;
                    } else {
                        console.log(`\n  ${c.yellow}[!] Infinite scroll loop detected (${scrollHeight}px).${c.reset}`);
                        console.log(`      ${c.gray}This page keeps loading more content as you scroll.${c.reset}`);
                    }

                    const answer = (await prompter.ask(`      ${c.cyan}Continue scrolling? (y = continue / n = stop & capture): ${c.reset}`))
                        .trim().toLowerCase();

                    if (answer === 'y' || answer === 'yes') {
                        nextWarnAt = currentScrollY + LOOP_CHECK_STEP;
                        console.log(`  ${c.gray}[*] Continuing... next check around ${nextWarnAt}px.${c.reset}`);
                    } else {
                        console.log(`  ${c.cyan}[*] Stopping scroll and capturing current loaded page...${c.reset}`);
                        break;
                    }
                }

                lastScrollHeight = scrollHeight;
            }

            await page.evaluate(() => window.scrollTo(0, 0));
            await progressBar('Capturing', 900);

            const fileName = `lyrasnap_${Date.now()}.png`;
            const savePath = getSavePath(fileName);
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