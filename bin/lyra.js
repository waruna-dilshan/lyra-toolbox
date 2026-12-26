#!/usr/bin/env node
const readline = require('readline');
const { execSync } = require('child_process');
const path = require('path');
const { c, typeWrite, showBanner } = require('../lib/ui');

const args = process.argv.slice(2);
const command = args[0];
const rootDir = path.join(__dirname, '..');

const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
});

const ask = (question) => new Promise(resolve => rl.question(question, resolve));

const pause = async () => {
    await ask(`\n  ${c.gray}Press [Enter] to continue...${c.reset}`);
};

const updateToolbox = async () => {
    console.log('');
    await typeWrite(`  ${c.cyan}[*] Connecting to GitHub repository...${c.reset}`, 15);
    try {
        execSync('git pull origin main', { cwd: rootDir, stdio: 'inherit' });
        console.log(`\n  ${c.cyan}[*] Syncing dependencies...${c.reset}\n`);
        execSync('npm install', { cwd: rootDir, stdio: 'inherit' });
        console.log(`\n  ${c.green}[✓] Update complete! All tools are up to date.${c.reset}`);
    } catch (err) {
        console.error(`\n  ${c.red}[✗] Update failed:${c.reset} ${err.message}`);
    }
};

// Sub-menus
const showWebMenu = async () => {
    while (true) {
        showBanner();
        console.log(`  ${c.cyan}${c.bold}WEB & MEDIA TOOLS${c.reset}\n`);
        console.log(`  ${c.cyan}[1]${c.reset} ${c.white}LyraSnap${c.reset}              ${c.green}[READY]${c.reset}`);
        console.log(`      ${c.gray}Mobile full-page screenshot + loop guard${c.reset}`);
        console.log(`  ${c.gray}[2] Webpage to PDF        [SOON]${c.reset}`);
        console.log(`  ${c.gray}[3] QR Code Generator     [SOON]${c.reset}\n`);
        console.log(`  ${c.yellow}[0]${c.reset} Back to Main Menu\n`);

        const sub = (await ask(`  ${c.cyan}lyra/web ❯ ${c.reset}`)).trim();

        if (sub === '1') {
            const url = (await ask(`\n  ${c.cyan}Enter target URL: ${c.reset}`)).trim();
            if (!url) {
                console.log(`\n  ${c.yellow}[!] URL cannot be empty.${c.reset}`);
                await pause();
                continue;
            }
            const snapTool = require(path.join(rootDir, 'tools', 'web', 'snap.js'));
            await snapTool.run([url], ask);
            await pause();
        } else if (sub === '2' || sub === '3') {
            console.log(`\n  ${c.yellow}[!] Coming soon. Run 'lyra update' later.${c.reset}`);
            await pause();
        } else if (sub === '0') {
            return;
        } else {
            console.log(`\n  ${c.red}[!] Invalid option. Select 0-3.${c.reset}`);
            await pause();
        }
    }
};

const showSecMenu = async () => {
    while (true) {
        showBanner();
        console.log(`  ${c.red}${c.bold}CYBER & FUN LAB [SEC]${c.reset} ${c.dim}(100% Safe & Educational)${c.reset}\n`);
        console.log(`  ${c.red}[1]${c.reset} ${c.white}PassCrack Lab${c.reset}         ${c.green}[READY]${c.reset}`);
        console.log(`      ${c.gray}Password strength & crack-time simulator${c.reset}`);
        console.log(`  ${c.red}[2]${c.reset} ${c.white}Matrix Rain${c.reset}           ${c.green}[READY]${c.reset}`);
        console.log(`      ${c.gray}Green digital code rain animation${c.reset}`);
        console.log(`  ${c.red}[3]${c.reset} ${c.white}Cyber Sim${c.reset}             ${c.green}[READY]${c.reset}`);
        console.log(`      ${c.gray}Harmless terminal screen-record demo${c.reset}`);
        console.log(`  ${c.gray}[4] HTTP Headers Scan     [SOON]${c.reset}\n`);
        console.log(`  ${c.yellow}[0]${c.reset} Back to Main Menu\n`);

        const sub = (await ask(`  ${c.red}lyra/sec ❯ ${c.reset}`)).trim();

        if (sub === '1') {
            const passTool = require(path.join(rootDir, 'tools', 'sec', 'pass.js'));
            await passTool.run(ask);
            await pause();
        } else if (sub === '2') {
            const matrixTool = require(path.join(rootDir, 'tools', 'sec', 'matrix.js'));
            await matrixTool.run();
        } else if (sub === '3') {
            const simTool = require(path.join(rootDir, 'tools', 'sec', 'sim.js'));
            await simTool.run();
            await pause();
        } else if (sub === '4') {
            console.log(`\n  ${c.yellow}[!] Coming soon. Run 'lyra update' later.${c.reset}`);
            await pause();
        } else if (sub === '0') {
            return;
        } else {
            console.log(`\n  ${c.red}[!] Invalid option. Select 0-4.${c.reset}`);
            await pause();
        }
    }
};

const showSystemMenu = async () => {
    while (true) {
        showBanner();
        console.log(`  ${c.magenta}${c.bold}SYSTEM & UPDATES${c.reset}\n`);
        console.log(`  ${c.cyan}[1]${c.reset} ${c.white}Cyber System Info${c.reset}     ${c.green}[READY]${c.reset}`);
        console.log(`      ${c.gray}Neon dashboard with RAM, CPU & storage${c.reset}`);
        console.log(`  ${c.cyan}[2]${c.reset} ${c.white}Update Lyra Toolbox${c.reset}`);
        console.log(`      ${c.gray}Pull latest tools from GitHub (git pull)${c.reset}\n`);
        console.log(`  ${c.yellow}[0]${c.reset} Back to Main Menu\n`);

        const sub = (await ask(`  ${c.magenta}lyra/sys ❯ ${c.reset}`)).trim();

        if (sub === '1') {
            const sysTool = require(path.join(rootDir, 'tools', 'sec', 'sysinfo.js'));
            await sysTool.run(rootDir);
            await pause();
        } else if (sub === '2') {
            await updateToolbox();
            await pause();
        } else if (sub === '0') {
            return;
        } else {
            console.log(`\n  ${c.red}[!] Invalid option. Select 0-2.${c.reset}`);
            await pause();
        }
    }
};

const showInteractiveMenu = async () => {
    while (true) {
        showBanner();
        console.log(`  ${c.bold}${c.white}SELECT A CATEGORY${c.reset}\n`);
        console.log(`  ${c.cyan}[1]${c.reset} Web & Media Tools             ${c.green}[1 Ready]${c.reset}`);
        console.log(`  ${c.red}[2]${c.reset} Cyber & Fun Lab ${c.red}[SEC]${c.reset}         ${c.green}[3 Ready]${c.reset}`);
        console.log(`  ${c.magenta}[3]${c.reset} System & Updates              ${c.green}[2 Ready]${c.reset}\n`);
        console.log(`  ${c.gray}[0]${c.reset} Exit\n`);

        const choice = (await ask(`  ${c.cyan}${c.bold}lyra ❯ ${c.reset}`)).trim();

        if (choice === '1') {
            await showWebMenu();
        } else if (choice === '2') {
            await showSecMenu();
        } else if (choice === '3') {
            await showSystemMenu();
        } else if (choice === '0') {
            console.log(`\n  ${c.cyan}Exiting Lyra Toolbox. Stay sharp!${c.reset}\n`);
            rl.close();
            break;
        } else {
            console.log(`\n  ${c.red}[!] Invalid choice. Enter 0, 1, 2, or 3.${c.reset}`);
            await pause();
        }
    }
};

// Direct CLI Command Routing
(async () => {
    if (!command) {
        await showInteractiveMenu();
        return;
    }

    rl.close();

    switch (command) {
        case 'snap': {
            const snapTool = require(path.join(rootDir, 'tools', 'web', 'snap.js'));
            await snapTool.run(args.slice(1));
            break;
        }
        case 'pass': {
            const passTool = require(path.join(rootDir, 'tools', 'sec', 'pass.js'));
            await passTool.run();
            break;
        }
        case 'matrix': {
            const matrixTool = require(path.join(rootDir, 'tools', 'sec', 'matrix.js'));
            await matrixTool.run();
            break;
        }
        case 'sim': {
            const simTool = require(path.join(rootDir, 'tools', 'sec', 'sim.js'));
            await simTool.run();
            break;
        }
        case 'sys': {
            const sysTool = require(path.join(rootDir, 'tools', 'sec', 'sysinfo.js'));
            await sysTool.run(rootDir);
            break;
        }
        case 'list':
            console.log(`\n  ${c.bold}${c.cyan}Available Tools — Lyra Toolbox v2.0.0${c.reset}\n`);
            console.log(`  ${c.cyan}[WEB]${c.reset} snap    - Mobile full-page screenshot`);
            console.log(`  ${c.red}[SEC]${c.reset} pass    - Password strength & crack-time sim`);
            console.log(`  ${c.red}[SEC]${c.reset} matrix  - Matrix digital rain animation`);
            console.log(`  ${c.red}[SEC]${c.reset} sim     - Safe hacker-style terminal demo`);
            console.log(`  ${c.magenta}[SYS]${c.reset} sys     - Cyber system info dashboard\n`);
            break;

        case 'update':
            await updateToolbox();
            break;

        case 'help':
        case '--help':
            console.log(`\n  ${c.bold}${c.cyan}Lyra Toolbox v2.0 Usage:${c.reset}`);
            console.log(`    lyra              Open interactive category menu`);
            console.log(`    lyra snap <URL>   Mobile full-page screenshot`);
            console.log(`    lyra pass         Password strength & crack-time lab`);
            console.log(`    lyra matrix       Start Matrix digital rain`);
            console.log(`    lyra sim          Run safe cyber terminal simulation`);
            console.log(`    lyra sys          Show cyber system dashboard`);
            console.log(`    lyra list         List all available tools`);
            console.log(`    lyra update       Pull latest updates from GitHub\n`);
            break;

        default:
            console.log(`\n  ${c.red}[✗] Unknown command:${c.reset} '${command}'`);
            console.log(`  ${c.gray}Type 'lyra' to open the menu or 'lyra help' for commands.${c.reset}\n`);
            break;
    }
})();