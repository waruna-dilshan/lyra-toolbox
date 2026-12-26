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

const banner = () => {
    console.log(`
  ${c.cyan}${c.bold}╔══════════════════════════════════════════╗
  ║        LYRA TOOLBOX  v2.0.0              ║
  ║   Termux Security & System Audit Suite   ║
  ╚══════════════════════════════════════════╝${c.reset}
  ${c.gray}By Lyra Intelligence • Zero-Bloat • Offline-First${c.reset}
`);
};

const sleep = (ms) => new Promise(resolve => setTimeout(resolve, ms));

const progressBar = async (label = 'Working', duration = 800, width = 22) => {
    const steps = 16;
    const stepTime = duration / steps;
    for (let i = 0; i <= steps; i++) {
        const filled = Math.round((i / steps) * width);
        const bar = '█'.repeat(filled) + '░'.repeat(width - filled);
        const pct = Math.round((i / steps) * 100);
        process.stdout.write(`\r  ${c.cyan}${label}${c.reset} [${c.green}${bar}${c.reset}] ${pct}%`);
        await sleep(stepTime);
    }
    process.stdout.write('\n');
};

const typeWrite = async (text, speed = 8) => {
    for (const ch of text) {
        process.stdout.write(ch);
        await sleep(speed);
    }
    process.stdout.write('\n');
};

module.exports = { c, banner, sleep, progressBar, typeWrite };