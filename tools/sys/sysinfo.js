const os = require('os');
const { execSync } = require('child_process');
const { c, progressBar } = require('../../lib/ui');

const safeExec = (cmd) => {
    try {
        return execSync(cmd, { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim();
    } catch {
        return 'N/A';
    }
};

const getProp = (prop) => {
    const val = safeExec(`getprop ${prop}`);
    return val && val !== '' ? val : 'N/A';
};

const formatBytes = (bytes) => {
    if (!bytes || isNaN(bytes)) return 'N/A';
    return `${(bytes / (1024 ** 3)).toFixed(2)} GB`;
};

const getCpuFreq = () => {
    const freq = safeExec('cat /sys/devices/system/cpu/cpu0/cpufreq/cpuinfo_max_freq');
    if (freq !== 'N/A' && !isNaN(freq)) return `${(parseInt(freq, 10) / 1000).toFixed(0)} MHz`;
    return 'Restricted by OS';
};

const getStorageInfo = () => {
    const out = safeExec('df -h /data | tail -n 1');
    if (out === 'N/A') return { total: 'N/A', used: 'N/A', free: 'N/A', pct: 'N/A' };
    const parts = out.split(/\s+/);
    return { total: parts[1] || 'N/A', used: parts[2] || 'N/A', free: parts[3] || 'N/A', pct: parts[4] || 'N/A' };
};

const getBatteryInfo = () => {
    const raw = safeExec('termux-battery-status');
    if (raw === 'N/A') return null;
    try { return JSON.parse(raw); } catch { return null; }
};

const getLocalIPs = () => {
    const nets = os.networkInterfaces();
    const list = [];
    for (const name of Object.keys(nets)) {
        for (const net of nets[name]) {
            if (net.family === 'IPv4' && !net.internal) list.push(`${name}: ${net.address}`);
        }
    }
    return list.length ? list.join(' | ') : 'Offline / Hidden';
};

const printRow = (label, value) => {
    console.log(`  ${c.cyan}${label.padEnd(20)}${c.reset} ${c.white}${value}${c.reset}`);
};

module.exports = {
    meta: {
        name: 'DeviceAudit',
        command: 'sys',
        category: 'SYS',
        desc: 'Deep read-only hardware, OS & storage info'
    },
    run: async () => {
        console.log(`\n  ${c.green}${c.bold}[SYS] ADVANCED DEVICE AUDIT${c.reset} ${c.gray}(Deep Hardware & OS Info)${c.reset}\n`);
        await progressBar('Reading hardware', 700);

        const storage = getStorageInfo();
        const totalMem = os.totalmem();
        const freeMem = os.freemem();
        const usedMem = totalMem - freeMem;
        const uptimeHrs = (os.uptime() / 3600).toFixed(1);
        const battery = getBatteryInfo();

        console.log(`\n  ${c.yellow}── DEVICE & OS BUILD ─────────────────────────────────────${c.reset}`);
        printRow('Manufacturer', getProp('ro.product.manufacturer'));
        printRow('Model', `${getProp('ro.product.model')} (${getProp('ro.product.device')})`);
        printRow('Brand / Board', `${getProp('ro.product.brand')} / ${getProp('ro.product.board')}`);
        printRow('Android Version', `Android ${getProp('ro.build.version.release')} (SDK ${getProp('ro.build.version.sdk')})`);
        printRow('Security Patch', getProp('ro.build.version.security_patch'));
        printRow('Build ID', getProp('ro.build.display.id'));
        printRow('Kernel Version', os.release());
        printRow('System Uptime', `${uptimeHrs} hours`);

        console.log(`\n  ${c.yellow}── CPU & HARDWARE ────────────────────────────────────────${c.reset}`);
        printRow('SoC / Hardware', getProp('ro.hardware'));
        printRow('Platform', getProp('ro.board.platform'));
        printRow('CPU ABI / Arch', `${getProp('ro.product.cpu.abi')} (${os.arch()})`);
        printRow('CPU Cores', `${os.cpus().length} cores`);
        printRow('Max Clock (Core 0)', getCpuFreq());

        console.log(`\n  ${c.yellow}── MEMORY & STORAGE ──────────────────────────────────────${c.reset}`);
        printRow('RAM Total', formatBytes(totalMem));
        printRow('RAM Used / Free', `${formatBytes(usedMem)} / ${formatBytes(freeMem)}`);
        printRow('Internal (/data)', `${storage.used} used / ${storage.total} total (${storage.pct})`);
        printRow('Free Storage', storage.free);

        console.log(`\n  ${c.yellow}── NETWORK & ENVIRONMENT ─────────────────────────────────${c.reset}`);
        printRow('Local IP(s)', getLocalIPs());
        printRow('Timezone', getProp('persist.sys.timezone'));
        printRow('SIM Operator', getProp('gsm.sim.operator.alpha'));
        printRow('Node.js Version', process.version);

        if (battery) {
            console.log(`\n  ${c.yellow}── BATTERY & POWER ───────────────────────────────────────${c.reset}`);
            printRow('Level / Status', `${battery.percentage}% (${battery.status})`);
            printRow('Health', battery.health);
            printRow('Temperature', `${battery.temperature} °C`);
        } else {
            console.log(`\n  ${c.gray}Tip: Install Termux:API + 'pkg install termux-api' for Battery Health & Temp.${c.reset}`);
        }
        console.log('');
    }
};