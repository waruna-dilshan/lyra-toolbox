const os = require('os');
const { c, progressBar } = require('../../lib/ui');

const formatGB = (bytes) => (bytes / (1024 ** 3)).toFixed(2) + ' GB';

module.exports = {
    run: async (rootDir) => {
        console.log('');
        await progressBar('Scanning device ', 700);

        const totalMem = os.totalmem();
        const freeMem = os.freemem();
        const usedMem = totalMem - freeMem;
        const memPct = Math.round((usedMem / totalMem) * 100);
        const uptimeHrs = (os.uptime() / 3600).toFixed(1);

        const barLen = 18;
        const filled = Math.round((memPct / 100) * barLen);
        const ramBar = `${c.green}${'█'.repeat(filled)}${c.gray}${'░'.repeat(barLen - filled)}${c.reset}`;

        console.log(`\n  ${c.cyan}${c.bold}╔══════════ CYBER SYSTEM INFO ══════════╗${c.reset}`);
        console.log(`  ${c.cyan}║${c.reset} ${c.gray}Host:${c.reset}     ${c.white}${os.hostname()}${c.reset}`);
        console.log(`  ${c.cyan}║${c.reset} ${c.gray}Arch:${c.reset}     ${c.green}${process.arch}${c.reset} | ${c.cyan}Node:${c.reset} ${process.version}`);
        console.log(`  ${c.cyan}║${c.reset} ${c.gray}Uptime:${c.reset}   ${c.white}${uptimeHrs} hrs${c.reset}`);
        console.log(`  ${c.cyan}║${c.reset} ${c.gray}RAM:${c.reset}      ${ramBar} ${c.white}${memPct}%${c.reset}`);
        console.log(`  ${c.cyan}║${c.reset}           ${c.dim}${formatGB(usedMem)} / ${formatGB(totalMem)}${c.reset}`);
        console.log(`  ${c.cyan}║${c.reset} ${c.gray}Root:${c.reset}     ${c.yellow}${rootDir}${c.reset}`);
        console.log(`  ${c.cyan}${c.bold}╚═══════════════════════════════════════╝${c.reset}\n`);
    }
};