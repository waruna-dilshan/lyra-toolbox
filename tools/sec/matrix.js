const { c } = require('../../lib/ui');

module.exports = {
    run: async () => {
        console.clear();
        const cols = process.stdout.columns || 48;
        const rows = process.stdout.rows || 24;
        const chars = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ$#@%&*';

        process.stdout.write(`${c.green}${c.bold}`);
        console.log('  [MATRIX] Press [Enter], [Space], [q], or Ctrl+C to stop...\n');

        const interval = setInterval(() => {
            let line = '';
            for (let i = 0; i < cols; i++) {
                if (Math.random() > 0.88) {
                    const ch = chars[Math.floor(Math.random() * chars.length)];
                    line += Math.random() > 0.92 ? `${c.white}${ch}${c.green}` : ch;
                } else {
                    line += ' ';
                }
            }
            console.log(line);
        }, 55);

        await new Promise((resolve) => {
            let stopped = false;

            const stopMatrix = () => {
                if (stopped) return;
                stopped = true;
                clearInterval(interval);
                process.stdout.write(`${c.reset}\n`);

                if (process.stdin.isTTY) {
                    process.stdin.setRawMode(false);
                }
                process.stdin.removeListener('data', onData);
                process.removeListener('SIGINT', stopMatrix);
                resolve();
            };

            const onData = (key) => {
                const k = key.toString();
                if (
                    k === '\r' ||
                    k === '\n' ||
                    k === ' ' ||
                    k.toLowerCase() === 'q' ||
                    k === '\u0003' || // Ctrl + C
                    k === '\u001b'    // Esc
                ) {
                    stopMatrix();
                }
            };

            if (process.stdin.isTTY) {
                process.stdin.setRawMode(true);
            }
            process.stdin.resume();
            process.stdin.on('data', onData);
            process.on('SIGINT', stopMatrix);
        });
    }
};