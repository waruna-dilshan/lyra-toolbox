const c = {
    reset:   '\x1b[0m',
    bold:    '\x1b[1m',
    dim:     '\x1b[2m',
    cyan:    '\x1b[36m',
    green:   '\x1b[32m',
    yellow:  '\x1b[33m',
    red:     '\x1b[31m',
    magenta: '\x1b[35m',
    gray:    '\x1b[90m',
    white:   '\x1b[97m'
};

const sleep = (ms) => new Promise(resolve => setTimeout(resolve, ms));

const typeWrite = async (text, speed = 18) => {
    for (const char of text) {
        process.stdout.write(char);
        await sleep(speed);
    }
    process.stdout.write('\n');
};

const progressBar = async (label, durationMs = 1400, width = 22) => {
    const steps = width;
    const stepTime = Math.floor(durationMs / steps);

    for (let i = 0; i <= steps; i++) {
        const filled = '#'.repeat(i);
        const empty = '-'.repeat(steps - i);
        const pct = Math.floor((i / steps) * 100);
        process.stdout.write(`\r  ${c.cyan}${label}${c.reset} [${c.green}${filled}${c.gray}${empty}${c.reset}] ${c.white}${pct}%${c.reset}`);
        await sleep(stepTime);
    }
    process.stdout.write('\n');
};

const showBanner = () => {
    console.clear();
    console.log(`${c.cyan}${c.bold}`);
    console.log(`  ╔══════════════════════════════════════════╗`);
    console.log(`  ║      ╦   ╦ ╦ ╦═╗ ╔═╗  ╔╦╗ ╔═╗ ╔═╗ ╦      ║`);
    console.log(`  ║      ║   ╚╦╝ ╠╦╝ ╠═╣   ║  ║ ║ ║ ║ ║      ║`);
    console.log(`  ║      ╩═╝  ╩  ╩╚═ ╩ ╩   ╩  ╚═╝ ╚═╝ ╩═╝    ║`);
    console.log(`  ╚══════════════════════════════════════════╝${c.reset}`);
    console.log(`  ${c.bold}${c.white}LYRA TOOLBOX${c.reset} ${c.cyan}v2.0.0${c.reset} ${c.gray}|${c.reset} ${c.dim}by Lyra Intelligence${c.reset}`);
    console.log(`  ${c.gray}Platform:${c.reset} ${c.green}Termux (Android)${c.reset} ${c.gray}|${c.reset} ${c.gray}Out:${c.reset} ${c.yellow}Downloads/LyraToolbox/${c.reset}\n`);
    console.log(`  ${c.gray}──────────────────────────────────────────${c.reset}`);
};

module.exports = { c, sleep, typeWrite, progressBar, showBanner };