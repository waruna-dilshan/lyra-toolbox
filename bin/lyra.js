#!/usr/bin/env node

const fs = require('fs');
const path = require('path');
const readline = require('readline');
const { execSync } = require('child_process');
const { c, line, banner, section, status } = require('../lib/ui');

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
                    status.warn(`Skipped ${entry.name}: ${err.message}`);
                }
            }
        }
    };

    scanDir(TOOLS_DIR);
    return tools.sort((a, b) => a.category.localeCompare(b.category) || a.name.localeCompare(b.name));
};

const runTool = async (tool, toolArgs, ask) => {
    const safeArgs = Array.isArray(toolArgs) ? toolArgs : [];
    if (tool.run.length >= 2 || ['snap', 'scan', 'dl'].includes(tool.command)) {
        await tool.run(safeArgs, ask);
    } else {
        await tool.run(ask);
    }
};

const performUpdate = () => {
    execSync('git pull origin main', { cwd: path.join(__dirname, '..'), stdio: 'inherit' });
    try { fs.chmodSync(__filename, 0o755); } catch {}
};

const main = async () => {
    const args = process.argv.slice(2);
    const tools = loadTools();

    // Direct CLI mode: e.g., `lyra pass`, `lyra dl https://...`, `lyra update`
    if (args.length > 0) {
        const cmd = args[0].toLowerCase();
        if (cmd === 'update') {
            console.log('');
            status.info('Checking GitHub for updates...');
            try {
                performUpdate();
                status.ok('Lyra Toolbox is up to date!');
            } catch (e) {
                status.err(`Update failed: ${e.message}`);
            }
            console.log('');
            return;
        }

        const matched = tools.find(t => t.command === cmd);
        if (matched) {
            await runTool(matched, args.slice(1), null);
            return;
        } else {
            console.log('');
            status.err(`Unknown command: ${cmd}`);
            console.log(`  ${c.gray}Commands: ${tools.map(t => t.command).join(', ')}, update${c.reset}\n`);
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
            status.warn('No tools found in tools/ directory.\n');
        } else {
            let currentCat = '';
            tools.forEach((tool, idx) => {
                if (tool.category !== currentCat) {
                    if (currentCat !== '') console.log('');
                    currentCat = tool.category;
                    section(currentCat);
                }
                console.log(`  ${c.cyan}${c.bold}[${idx + 1}]${c.reset} ${c.white}${tool.name}${c.reset}`);
                console.log(`      ${c.gray}${tool.desc}${c.reset}`);
            });
        }

        console.log('');
        console.log(line('─', c.gray));
        console.log(`  ${c.green}[U]${c.reset} Update    ${c.red}[0]${c.reset} Exit`);
        console.log('');

        const input = (await ask(`  ${c.cyan}lyra ❯ ${c.reset}`)).trim().toLowerCase();

        if (input === '0' || input === 'exit' || input === 'q') {
            console.log(`\n  ${c.gray}Session closed.${c.reset}\n`);
            rl.close();
            break;
        }

        if (input === 'u' || input === 'update') {
            console.log('');
            try {
                performUpdate();
                status.ok('Update complete.');
            } catch (e) {
                status.err(`Update failed: ${e.message}`);
            }
            await ask(`\n  ${c.gray}Press Enter to continue...${c.reset}`);
            continue;
        }

        const num = parseInt(input, 10);
        if (!isNaN(num) && num >= 1 && num <= tools.length) {
            const selected = tools[num - 1];
            console.clear();
            try {
                await runTool(selected, [], ask);
            } catch (err) {
                status.err(`Tool error: ${err.message}`);
            }
            await ask(`\n  ${c.gray}Press Enter to return to menu...${c.reset}`);
        } else {
            status.err('Invalid selection.');
            await new Promise(r => setTimeout(r, 700));
        }
    }
};

main();