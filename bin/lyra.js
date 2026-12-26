#!/usr/bin/env node

const fs = require('fs');
const path = require('path');
const readline = require('readline');
const { execSync } = require('child_process');
const { c, banner } = require('../lib/ui');

const TOOLS_DIR = path.join(__dirname, '..', 'tools');

const loadTools = () => {
    const tools = [];
    if (!fs.existsSync(TOOLS_DIR)) return tools;

    const scanDir = (dir, defaultCategory = 'GENERAL') => {
        const entries = fs.readdirSync(dir, { withFileTypes: true });
        for (const entry of entries) {
            const fullPath = path.join(dir, entry.name);
            if (entry.isDirectory()) {
                scanDir(fullPath, entry.name.toUpperCase());
            } else if (entry.isFile() && entry.name.endsWith('.js')) {
                try {
                    const mod = require(fullPath);
                    if (typeof mod.run !== 'function') continue;

                    const baseName = path.basename(entry.name, '.js');
                    const meta = mod.meta || {};
                    tools.push({
                        name: meta.name || baseName.toUpperCase(),
                        command: (meta.command || baseName).toLowerCase(),
                        category: (meta.category || defaultCategory).toUpperCase(),
                        desc: meta.desc || 'Utility module',
                        run: mod.run
                    });
                } catch (err) {
                    console.log(`  ${c.yellow}[!] Skipped broken tool (${entry.name}): ${err.message}${c.reset}`);
                }
            }
        }
    };

    scanDir(TOOLS_DIR);
    return tools.sort((a, b) => a.category.localeCompare(b.category) || a.name.localeCompare(b.name));
};

const runTool = async (tool, toolArgs, ask) => {
    if (tool.run.length >= 2 || tool.command === 'snap' || tool.command === 'scan') {
        await tool.run(toolArgs, ask);
    } else {
        await tool.run(ask);
    }
};

const main = async () => {
    const args = process.argv.slice(2);
    const tools = loadTools();

    if (args.length > 0) {
        const cmd = args[0].toLowerCase();
        if (cmd === 'update') {
            console.log(`\n  ${c.cyan}[*] Checking for updates...${c.reset}`);
            execSync('git pull origin main', { cwd: path.join(__dirname, '..'), stdio: 'inherit' });
            console.log(`  ${c.green}[✓] Lyra Toolbox is up to date!${c.reset}\n`);
            return;
        }

        const matched = tools.find(t => t.command === cmd);
        if (matched) {
            await runTool(matched, args.slice(1), null);
            return;
        } else {
            console.log(`\n  ${c.red}[✗] Unknown command:${c.reset} ${cmd}`);
            console.log(`  ${c.gray}Available:${c.reset} ${tools.map(t => t.command).join(', ')}, update\n`);
            return;
        }
    }

    const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
    const ask = (q) => new Promise(resolve => rl.question(q, resolve));

    while (true) {
        console.clear();
        if (typeof banner === 'function') banner();
        else if (banner) console.log(banner);

        if (tools.length === 0) {
            console.log(`  ${c.yellow}[!] No tools found in tools/ directory.${c.reset}\n`);
        } else {
            let currentCat = '';
            tools.forEach((tool, idx) => {
                if (tool.category !== currentCat) {
                    currentCat = tool.category;
                    console.log(`  ${c.yellow}── ${currentCat} ──────────────────────────────────────${c.reset}`);
                }
                console.log(`  ${c.cyan}[${idx + 1}]${c.reset} ${c.white}${tool.name.padEnd(20)}${c.reset} ${c.gray}${tool.desc}${c.reset}`);
            });
        }

        console.log(`\n  ${c.green}[U]${c.reset} Update Toolbox`);
        console.log(`  ${c.red}[0]${c.reset} Exit\n`);

        const input = (await ask(`  ${c.cyan}lyra ❯ ${c.reset}`)).trim().toLowerCase();

        if (input === '0' || input === 'exit' || input === 'q') {
            console.log(`\n  ${c.gray}Goodbye!${c.reset}\n`);
            rl.close();
            break;
        }

        if (input === 'u' || input === 'update') {
            try {
                execSync('git pull origin main', { cwd: path.join(__dirname, '..'), stdio: 'inherit' });
            } catch (e) {
                console.log(`\n  ${c.red}[✗] Update failed:${c.reset} ${e.message}`);
            }
            await ask(`\n  ${c.gray}Press Enter to continue...${c.reset}`);
            continue;
        }

        const num = parseInt(input, 10);
        if (!isNaN(num) && num >= 1 && num <= tools.length) {
            const selected = tools[num - 1];
            try {
                await runTool(selected, [], ask);
            } catch (err) {
                console.log(`\n  ${c.red}[✗] Tool error:${c.reset} ${err.message}`);
            }
            await ask(`\n  ${c.gray}Press Enter to return to menu...${c.reset}`);
        } else {
            console.log(`\n  ${c.red}[!] Invalid selection.${c.reset}`);
            await new Promise(r => setTimeout(r, 800));
        }
    }
};

main();