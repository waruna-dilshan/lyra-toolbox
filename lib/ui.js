const c = {
    reset: '\x1b[0m',
    bold: '\x1b[1m',
    dim: '\x1b[2m',
    red: '\x1b[31m',
    green: '\x1b[32m',
    yellow: '\x1b[33m',
    blue: '\x1b[34m',
    magenta: '\x1b[35m',
    cyan: '\x1b[36m',
    white: '\x1b[37m',
    gray: '\x1b[90m'
};

// Always fit cleanly inside Termux mobile screen (36–60 cols)
const getWidth = () => {
    const cols = process.stdout.columns || 44;
    return Math.min(Math.max(cols - 4, 32), 56);
};

const line = (char = '─', color = c.gray) => {
    return `  ${color}${char.repeat(getWidth())}${c.reset}`;
};

const banner = () => {
    const w = getWidth();
    console.log('');
    console.log(`  ${c.cyan}${c.bold}LYRA TOOLBOX${c.reset} ${c.gray}v2.0${c.reset}`);
    console.log(`  ${c.dim}Security & System Audit Suite${c.reset}`);
    console.log(line('─', c.cyan));
    console.log('');
};

const section = (title) => {
    const clean = title.toUpperCase();
    const fillLen = Math.max(getWidth() - clean.length - 4, 2);
    console.log(`  ${c.yellow}${c.bold}${clean}${c.reset} ${c.gray}${'─'.repeat(fillLen)}${c.reset}`);
};

const sleep = (ms) => new Promise(resolve => setTimeout(resolve, ms));

const progressBar = async (label = 'Processing', duration = 700) => {
    const w = getWidth();
    const barWidth = Math.max(12, Math.min(20, w - label.length - 8));
    const steps = 14;
    const stepTime = duration / steps;

    for (let i = 0; i <= steps; i++) {
        const filled = Math.round((i / steps) * barWidth);
        const bar = '━'.repeat(filled) + '─'.repeat(barWidth - filled);
        const pct = Math.round((i / steps) * 100);
        process.stdout.write(`\r  ${c.cyan}${label}${c.reset} ${c.green}${bar}${c.reset} ${c.dim}${pct}%${c.reset}`);
        await sleep(stepTime);
    }
    process.stdout.write('\n');
};

const typeWrite = async (text, speed = 6) => {
    for (const ch of text) {
        process.stdout.write(ch);
        await sleep(speed);
    }
    process.stdout.write('\n');
};

const status = {
    ok: (msg) => console.log(`  ${c.green}✓${c.reset} ${msg}`),
    err: (msg) => console.log(`  ${c.red}✗${c.reset} ${msg}`),
    warn: (msg) => console.log(`  ${c.yellow}!${c.reset} ${msg}`),
    info: (msg) => console.log(`  ${c.cyan}•${c.reset} ${msg}`)
};

module.exports = { c, getWidth, line, banner, section, sleep, progressBar, typeWrite, status };