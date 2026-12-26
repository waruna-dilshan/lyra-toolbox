const crypto = require('crypto');
const readline = require('readline');
const { c, progressBar, typeWrite } = require('../../lib/ui');

const createPrompter = (externalAsk) => {
    if (externalAsk) return { ask: externalAsk, close: () => {} };
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
    return {
        ask: (q) => new Promise(resolve => rl.question(q, resolve)),
        close: () => rl.close()
    };
};

const formatDuration = (seconds) => {
    if (seconds < 1) return 'Instant (< 1 second)';
    if (seconds < 60) return `${seconds.toFixed(1)} seconds`;
    if (seconds < 3600) return `${(seconds / 60).toFixed(1)} minutes`;
    if (seconds < 86400) return `${(seconds / 3600).toFixed(1)} hours`;
    if (seconds < 31536000) return `${(seconds / 86400).toFixed(1)} days`;
    const years = seconds / 31536000;
    if (years < 1e6) return `${years.toFixed(1)} years`;
    if (years < 1e9) return `${(years / 1e6).toFixed(1)} million years`;
    return `${(years / 1e9).toFixed(1)} billion+ years`;
};

const generateStrongPassword = (length = 16) => {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%^&*_-+=';
    let out = '';
    for (let i = 0; i < length; i++) {
        out += chars[crypto.randomInt(0, chars.length)];
    }
    return out;
};

module.exports = {
    run: async (externalAsk = null) => {
        const prompter = createPrompter(externalAsk);
        console.log(`\n  ${c.red}${c.bold}[SEC] PASSCRACK LAB${c.reset} ${c.gray}(Offline Strength Estimator)${c.reset}`);
        console.log(`  ${c.dim}Test a sample word — never enter your real bank password.${c.reset}\n`);

        try {
            const input = (await prompter.ask(`  ${c.cyan}Enter test password: ${c.reset}`));
            if (!input) {
                console.log(`\n  ${c.yellow}[!] Empty input cancelled.${c.reset}\n`);
                return;
            }

            console.log('');
            await progressBar('Analyzing entropy', 1100);

            let charset = 0;
            if (/[a-z]/.test(input)) charset += 26;
            if (/[A-Z]/.test(input)) charset += 26;
            if (/[0-9]/.test(input)) charset += 10;
            if (/[^a-zA-Z0-9]/.test(input)) charset += 32;

            const entropy = input.length * Math.log2(charset || 1);
            const combinations = Math.pow(charset || 1, input.length);
            const guessesPerSec = 1e10; // High-end GPU cluster estimate
            const crackSeconds = combinations / (2 * guessesPerSec);

            let rating = `${c.red}CRITICAL (Weak)${c.reset}`;
            if (entropy >= 80) rating = `${c.green}FORTRESS (Very Strong)${c.reset}`;
            else if (entropy >= 60) rating = `${c.green}STRONG${c.reset}`;
            else if (entropy >= 40) rating = `${c.yellow}MODERATE${c.reset}`;

            console.log(`\n  ${c.gray}──────────────────────────────────────────${c.reset}`);
            console.log(`  ${c.cyan}Length:${c.reset}         ${input.length} characters`);
            console.log(`  ${c.cyan}Entropy:${c.reset}        ${entropy.toFixed(1)} bits`);
            console.log(`  ${c.cyan}Strength:${c.reset}       ${rating}`);
            console.log(`  ${c.cyan}Est. Crack Time:${c.reset} ${c.white}${formatDuration(crackSeconds)}${c.reset}`);
            console.log(`  ${c.gray}──────────────────────────────────────────${c.reset}\n`);

            const suggested = generateStrongPassword(16);
            await typeWrite(`  ${c.green}[+] Suggested Secure Password:${c.reset} ${c.bold}${c.white}${suggested}${c.reset}`, 15);
            console.log('');
        } finally {
            prompter.close();
        }
    }
};