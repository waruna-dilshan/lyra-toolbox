const { c, sleep, typeWrite, progressBar } = require('../../lib/ui');

module.exports = {
    run: async () => {
        console.clear();
        console.log(`${c.red}${c.bold}  [SIMULATION MODE]${c.reset} ${c.gray}100% Harmless Visual Demo — No real network activity${c.reset}\n`);
        await sleep(500);

        await typeWrite(`  ${c.cyan}[*] Initializing Lyra Cyber Core v2.0...${c.reset}`, 20);
        await progressBar('Booting modules ', 1000);
        await sleep(300);

        const logs = [
            `  ${c.green}[OK]${c.reset} Virtual interface eth0 ready (10.0.0.42)`,
            `  ${c.green}[OK]${c.reset} Entropy pool seeded (4096-bit)`,
            `  ${c.cyan}[*]${c.reset} Establishing encrypted local tunnel...`,
            `  ${c.yellow}[!]${c.reset} Firewall handshake requested — verifying key...`,
            `  ${c.green}[OK]${c.reset} SHA-256 checksum verified`
        ];

        for (const line of logs) {
            console.log(line);
            await sleep(450);
        }

        console.log('');
        await progressBar('Decrypting demo ', 1500);
        console.log('');
        await typeWrite(`  ${c.green}${c.bold}[✓] ACCESS GRANTED — DEMO COMPLETE${c.reset}`, 28);
        console.log(`  ${c.gray}(Note: This was a harmless visual simulation by Lyra Toolbox.)${c.reset}\n`);
    }
};