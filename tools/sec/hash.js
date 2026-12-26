const crypto = require('crypto');
const fs = require('fs');
const readline = require('readline');
const { c } = require('../../lib/ui');

const createPrompter = (externalAsk) => {
    if (externalAsk) return { ask: externalAsk, close: () => {} };
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
    return {
        ask: (q) => new Promise(resolve => rl.question(q, resolve)),
        close: () => rl.close()
    };
};

const computeHashes = (data) => ({
    MD5:    crypto.createHash('md5').update(data).digest('hex'),
    SHA1:   crypto.createHash('sha1').update(data).digest('hex'),
    SHA256: crypto.createHash('sha256').update(data).digest('hex'),
    SHA512: crypto.createHash('sha512').update(data).digest('hex')
});

module.exports = {
    meta: {
        name: 'HashAudit',
        command: 'hash',
        category: 'SEC',
        desc: 'MD5/SHA256/SHA512 generator & file verifier'
    },
    run: async (externalAsk = null) => {
        const prompter = createPrompter(externalAsk);
        try {
            console.log(`\n  ${c.red}${c.bold}[SEC] HASH AUDIT${c.reset} ${c.gray}(Offline Integrity Verifier)${c.reset}\n`);
            console.log(`  ${c.cyan}[1]${c.reset} Hash a Text String`);
            console.log(`  ${c.cyan}[2]${c.reset} Hash / Verify a File`);
            console.log(`  ${c.yellow}[0]${c.reset} Cancel\n`);

            const choice = (await prompter.ask(`  ${c.red}lyra/hash ❯ ${c.reset}`)).trim();
            if (choice === '1') {
                const text = await prompter.ask(`  ${c.cyan}Enter text: ${c.reset}`);
                const hashes = computeHashes(Buffer.from(text, 'utf8'));
                console.log(`\n  ${c.gray}──────────────────────────────────────────${c.reset}`);
                for (const [algo, digest] of Object.entries(hashes)) {
                    console.log(`  ${c.cyan}${algo.padEnd(7)}${c.reset} ${c.white}${digest}${c.reset}`);
                }
                console.log(`  ${c.gray}──────────────────────────────────────────${c.reset}\n`);
            } else if (choice === '2') {
                const filePath = (await prompter.ask(`  ${c.cyan}File path: ${c.reset}`)).trim();
                if (!fs.existsSync(filePath)) {
                    console.log(`\n  ${c.red}[✗] File not found:${c.reset} ${filePath}\n`);
                    return;
                }
                const data = fs.readFileSync(filePath);
                const hashes = computeHashes(data);
                console.log(`\n  ${c.gray}──────────────────────────────────────────${c.reset}`);
                console.log(`  ${c.cyan}MD5   ${c.reset} ${hashes.MD5}`);
                console.log(`  ${c.cyan}SHA1  ${c.reset} ${hashes.SHA1}`);
                console.log(`  ${c.cyan}SHA256${c.reset} ${hashes.SHA256}`);
                console.log(`  ${c.gray}──────────────────────────────────────────${c.reset}`);

                const expected = (await prompter.ask(`\n  ${c.cyan}Compare with expected hash (Enter to skip): ${c.reset}`)).trim().toLowerCase();
                if (expected) {
                    const match = Object.values(hashes).some(h => h.toLowerCase() === expected);
                    if (match) console.log(`  ${c.green}[✓] MATCH! File integrity verified.${c.reset}\n`);
                    else console.log(`  ${c.red}[✗] MISMATCH! File may be modified or corrupted.${c.reset}\n`);
                }
            }
        } finally {
            prompter.close();
        }
    }
};