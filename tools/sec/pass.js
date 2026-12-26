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

const calculateEntropy = (length, charsetSize) => {
    if (charsetSize <= 1 || length <= 0) return 0;
    return length * Math.log2(charsetSize);
};

// Fisher-Yates secure shuffle
const secureShuffle = (arr) => {
    for (let i = arr.length - 1; i > 0; i--) {
        const j = crypto.randomInt(0, i + 1);
        [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
};

const buildPool = (options, excludeChars = '') => {
    const sets = {
        upper: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ',
        lower: 'abcdefghijklmnopqrstuvwxyz',
        nums:  '0123456789',
        syms:  '!@#$%^&*()-_=+[]{}|;:,.<>?/~'
    };

    const excludeSet = new Set(excludeChars.split(''));
    const filter = (str) => str.split('').filter(ch => !excludeSet.has(ch)).join('');

    const activePools = [];
    if (options.upper) {
        const f = filter(sets.upper);
        if (f.length > 0) activePools.push(f);
    }
    if (options.lower) {
        const f = filter(sets.lower);
        if (f.length > 0) activePools.push(f);
    }
    if (options.nums) {
        const f = filter(sets.nums);
        if (f.length > 0) activePools.push(f);
    }
    if (options.syms) {
        const f = filter(sets.syms);
        if (f.length > 0) activePools.push(f);
    }

    const fullPool = [...new Set(activePools.join('').split(''))].join('');
    return { activePools, fullPool };
};

const generateUniquePassword = (length, options, excludeChars = '', noRepeats = true) => {
    const { activePools, fullPool } = buildPool(options, excludeChars);

    if (fullPool.length === 0) {
        throw new Error('No characters left after applying exclusions.');
    }

    const passwordChars = [];
    const used = new Set();

    // Ensure at least one character from each selected category
    for (const pool of activePools) {
        if (passwordChars.length >= length) break;
        const available = noRepeats ? pool.split('').filter(ch => !used.has(ch)) : pool.split('');
        if (available.length > 0) {
            const picked = available[crypto.randomInt(0, available.length)];
            passwordChars.push(picked);
            used.add(picked);
        }
    }

    // Fill the rest
    while (passwordChars.length < length) {
        let candidates = fullPool.split('');
        if (noRepeats && used.size < fullPool.length) {
            candidates = candidates.filter(ch => !used.has(ch));
        }
        const picked = candidates[crypto.randomInt(0, candidates.length)];
        passwordChars.push(picked);
        used.add(picked);
    }

    return secureShuffle(passwordChars).join('');
};

const runAnalyzer = async (prompter) => {
    console.log(`\n  ${c.cyan}[MODE 1] PASSWORD STRENGTH & CRACK-TIME ANALYZER${c.reset}`);
    console.log(`  ${c.dim}Test a sample word — never enter your real bank password.${c.reset}\n`);

    const input = await prompter.ask(`  ${c.cyan}Enter test password: ${c.reset}`);
    if (!input) {
        console.log(`\n  ${c.yellow}[!] Empty input cancelled.${c.reset}\n`);
        return;
    }

    console.log('');
    await progressBar('Analyzing entropy', 1000);

    let charset = 0;
    if (/[a-z]/.test(input)) charset += 26;
    if (/[A-Z]/.test(input)) charset += 26;
    if (/[0-9]/.test(input)) charset += 10;
    if (/[^a-zA-Z0-9]/.test(input)) charset += 32;

    const entropy = calculateEntropy(input.length, charset || 1);
    const combinations = Math.pow(charset || 1, input.length);
    const crackSeconds = combinations / (2 * 1e10); // High-end GPU cluster estimate

    let rating = `${c.red}CRITICAL (Weak)${c.reset}`;
    if (entropy >= 80) rating = `${c.green}FORTRESS (Very Strong)${c.reset}`;
    else if (entropy >= 60) rating = `${c.green}STRONG${c.reset}`;
    else if (entropy >= 40) rating = `${c.yellow}MODERATE${c.reset}`;

    console.log(`\n  ${c.gray}──────────────────────────────────────────${c.reset}`);
    console.log(`  ${c.cyan}Length:${c.reset}          ${input.length} characters`);
    console.log(`  ${c.cyan}Entropy:${c.reset}         ${entropy.toFixed(1)} bits`);
    console.log(`  ${c.cyan}Strength:${c.reset}        ${rating}`);
    console.log(`  ${c.cyan}Est. Crack Time:${c.reset} ${c.white}${formatDuration(crackSeconds)}${c.reset}`);
    console.log(`  ${c.gray}──────────────────────────────────────────${c.reset}\n`);
};

const runGenerator = async (prompter) => {
    console.log(`\n  ${c.green}[MODE 2] ADVANCED UNIQUE PASSWORD GENERATOR${c.reset}`);
    console.log(`  ${c.dim}Cryptographically secure • Zero repeats option • Custom limits${c.reset}\n`);

    const lenRaw = (await prompter.ask(`  ${c.cyan}Password length (8-128) [default 16]: ${c.reset}`)).trim();
    let length = parseInt(lenRaw, 10);
    if (isNaN(length) || length < 8) length = 16;
    if (length > 128) length = 128;

    const countRaw = (await prompter.ask(`  ${c.cyan}How many passwords? (1-10) [default 3]: ${c.reset}`)).trim();
    let count = parseInt(countRaw, 10);
    if (isNaN(count) || count < 1) count = 3;
    if (count > 10) count = 10;

    const symRaw = (await prompter.ask(`  ${c.cyan}Include symbols (!@#$...)? (y/n) [default y]: ${c.reset}`)).trim().toLowerCase();
    const excludeChars = await prompter.ask(`  ${c.cyan}Characters to exclude (e.g. 0O1lI or press Enter): ${c.reset}`);

    const options = {
        upper: true,
        lower: true,
        nums:  true,
        syms:  symRaw !== 'n' && symRaw !== 'no'
    };

    const { fullPool } = buildPool(options, excludeChars);
    if (fullPool.length === 0) {
        console.log(`\n  ${c.red}[✗] Error: No characters available to generate password.${c.reset}\n`);
        return;
    }

    const noRepeats = length <= fullPool.length;
    console.log('');
    await progressBar('Generating keys ', 900);

    const entropy = calculateEntropy(length, fullPool.length);
    const crackSeconds = Math.pow(fullPool.length, length) / (2 * 1e10);

    console.log(`\n  ${c.gray}──────────────────────────────────────────${c.reset}`);
    console.log(`  ${c.cyan}Pool Size:${c.reset}       ${fullPool.length} unique characters`);
    console.log(`  ${c.cyan}Unique Chars:${c.reset}    ${noRepeats ? `${c.green}YES (No repeating chars)${c.reset}` : `${c.yellow}Partial (Length > Pool)${c.reset}`}`);
    console.log(`  ${c.cyan}Entropy:${c.reset}         ${c.green}${entropy.toFixed(1)} bits${c.reset}`);
    console.log(`  ${c.cyan}Est. Crack Time:${c.reset} ${c.white}${formatDuration(crackSeconds)}${c.reset}`);
    console.log(`  ${c.gray}──────────────────────────────────────────${c.reset}\n`);

    const generated = new Set();
    let idx = 1;
    while (generated.size < count) {
        const pwd = generateUniquePassword(length, options, excludeChars, noRepeats);
        if (!generated.has(pwd)) {
            generated.add(pwd);
            await typeWrite(`  ${c.green}[${idx}]${c.reset} ${c.bold}${c.white}${pwd}${c.reset}`, 8);
            idx++;
        }
    }
    console.log('');
};

module.exports = {
    run: async (externalAsk = null) => {
        const prompter = createPrompter(externalAsk);
        try {
            console.log(`\n  ${c.red}${c.bold}[SEC] PASSCRACK LAB v2.0${c.reset} ${c.gray}(Offline • Zero Data Sent)${c.reset}\n`);
            console.log(`  ${c.cyan}[1]${c.reset} ${c.white}Generate Strong Unique Passwords${c.reset} ${c.green}[ADVANCED]${c.reset}`);
            console.log(`  ${c.cyan}[2]${c.reset} ${c.white}Analyze Password Strength & Crack Time${c.reset}`);
            console.log(`  ${c.yellow}[0]${c.reset} Cancel\n`);

            const choice = (await prompter.ask(`  ${c.red}lyra/pass ❯ ${c.reset}`)).trim();

            if (choice === '1') {
                await runGenerator(prompter);
            } else if (choice === '2') {
                await runAnalyzer(prompter);
            } else if (choice === '0') {
                return;
            } else {
                console.log(`\n  ${c.red}[!] Invalid option.${c.reset}\n`);
            }
        } catch (err) {
            console.error(`\n  ${c.red}[✗] Error:${c.reset}`, err.message, '\n');
        } finally {
            prompter.close();
        }
    }
};