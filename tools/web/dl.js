const readline = require('readline');
const path = require('path');
const fs = require('fs');
const { execSync, spawn } = require('child_process');
const { c, section, status, line } = require('../../lib/ui');

const createPrompter = (externalAsk) => {
    if (externalAsk) return { ask: externalAsk, close: () => {} };
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
    return {
        ask: (q) => new Promise(resolve => rl.question(q, resolve)),
        close: () => rl.close()
    };
};

const hasCommand = (cmd) => {
    try {
        execSync(`command -v ${cmd}`, { stdio: 'ignore' });
        return true;
    } catch {
        return false;
    }
};

const getSaveDir = () => {
    const dir = '/data/data/com.termux/files/home/storage/downloads/LyraToolbox';
    if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
    }
    return dir;
};

const isValidUrl = (raw) => {
    try {
        const parsed = new URL(raw);
        return ['http:', 'https:'].includes(parsed.protocol);
    } catch {
        return false;
    }
};

const formatSize = (bytes) => {
    if (!bytes || isNaN(bytes)) return 'Size varies';
    const mb = bytes / (1024 * 1024);
    if (mb < 1) return `${(bytes / 1024).toFixed(0)} KB`;
    if (mb >= 1024) return `${(mb / 1024).toFixed(2)} GB`;
    return `${mb.toFixed(1)} MB`;
};

const formatDuration = (sec) => {
    if (!sec || isNaN(sec)) return 'Unknown';
    const h = Math.floor(sec / 3600);
    const m = Math.floor((sec % 3600) / 60);
    const s = Math.floor(sec % 60);
    if (h > 0) return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
    return `${m}:${String(s).padStart(2, '0')}`;
};

const fetchInfo = (url) => new Promise((resolve, reject) => {
    const proc = spawn('yt-dlp', ['-j', '--no-playlist', '--no-warnings', url]);
    let stdout = '';
    let stderr = '';

    proc.stdout.on('data', (chunk) => { stdout += chunk.toString(); });
    proc.stderr.on('data', (chunk) => { stderr += chunk.toString(); });

    proc.on('close', (code) => {
        if (code !== 0 || !stdout.trim()) {
            const msg = stderr.trim().split('\n')[0] || 'Could not fetch video info. Link may be private or invalid.';
            return reject(new Error(msg));
        }
        try {
            const info = JSON.parse(stdout.trim().split('\n')[0]);
            resolve(info);
        } catch {
            reject(new Error('Failed to parse media metadata.'));
        }
    });

    proc.on('error', reject);
});

const runYtDlp = (args) => new Promise((resolve, reject) => {
    const proc = spawn('yt-dlp', args, { stdio: 'inherit' });
    proc.on('close', (code) => {
        if (code === 0) resolve();
        else reject(new Error(`yt-dlp exited with code ${code}`));
    });
    proc.on('error', reject);
});

const buildVideoOptions = (formats = []) => {
    const map = new Map();

    const audioOnly = formats
        .filter(f => f.vcodec === 'none' && f.acodec && f.acodec !== 'none')
        .sort((a, b) => (b.abr || 0) - (a.abr || 0));
    const bestAudioSize = audioOnly[0] ? (audioOnly[0].filesize || audioOnly[0].filesize_approx || 0) : 0;

    for (const f of formats) {
        if (!f.height || f.vcodec === 'none') continue;
        const h = f.height;
        const isMuxed = f.acodec && f.acodec !== 'none';
        const rawSize = f.filesize || f.filesize_approx || 0;
        const estSize = rawSize ? (isMuxed ? rawSize : rawSize + bestAudioSize) : 0;

        const existing = map.get(h);
        if (!existing || estSize > existing.estSize) {
            map.set(h, {
                height: h,
                ext: 'mp4',
                estSize,
                fps: f.fps || null
            });
        }
    }

    return Array.from(map.values())
        .sort((a, b) => b.height - a.height)
        .slice(0, 6);
};

module.exports = {
    meta: {
        name: 'LyraDL',
        command: 'dl',
        category: 'WEB',
        desc: 'Smart video/MP3 downloader (YT, TikTok, FB)'
    },
    run: async (args = [], externalAsk = null) => {
        // Safety fallback if invoked with a single ask function
        if (typeof args === 'function' && !externalAsk) {
            externalAsk = args;
            args = [];
        }
        const safeArgs = Array.isArray(args) ? args : [];

        const prompter = createPrompter(externalAsk);
        try {
            console.log('');
            section('LYRADL — MEDIA DOWNLOADER');
            console.log(`  ${c.gray}YouTube, TikTok, Facebook, IG & more${c.reset}\n`);

            if (!hasCommand('yt-dlp')) {
                status.warn('Optional component missing: yt-dlp');
                console.log(`\n  ${c.gray}To enable downloads, run once:${c.reset}`);
                console.log(`    ${c.cyan}pkg install python ffmpeg -y${c.reset}`);
                console.log(`    ${c.cyan}pip install -U yt-dlp${c.reset}\n`);
                return;
            }

            let url = safeArgs.find(a => typeof a === 'string' && !a.startsWith('-'));
            if (!url) {
                url = (await prompter.ask(`  ${c.cyan}Paste video URL: ${c.reset}`)).trim();
            }

            if (!url || !isValidUrl(url)) {
                status.err('Invalid URL. Use http:// or https://');
                console.log('');
                return;
            }

            console.log('');
            status.info('Checking link & available formats...');
            const info = await fetchInfo(url);

            const title = (info.title || 'Untitled Media').slice(0, 48);
            const duration = formatDuration(info.duration);
            const uploader = info.uploader || info.extractor_key || 'Unknown';

            console.log('');
            console.log(line('─', c.gray));
            console.log(`  ${c.cyan}Title:${c.reset}    ${c.white}${title}${c.reset}`);
            console.log(`  ${c.cyan}Source:${c.reset}   ${c.gray}${uploader} • ${duration}${c.reset}`);
            console.log(line('─', c.gray));

            const options = [];
            const videoOpts = buildVideoOptions(info.formats);

            if (videoOpts.length > 0) {
                console.log(`\n  ${c.yellow}VIDEO (MP4)${c.reset}`);
                for (const v of videoOpts) {
                    const idx = options.length + 1;
                    const fpsTag = v.fps && v.fps > 30 ? ` ${v.fps}fps` : '';
                    const sizeTag = formatSize(v.estSize);
                    console.log(`  ${c.cyan}[${idx}]${c.reset} ${c.white}${v.height}p${fpsTag}${c.reset} ${c.gray}(~${sizeTag})${c.reset}`);
                    options.push({
                        type: 'video',
                        height: v.height,
                        label: `${v.height}p MP4`
                    });
                }
            } else {
                const idx = options.length + 1;
                console.log(`\n  ${c.yellow}VIDEO (MP4)${c.reset}`);
                console.log(`  ${c.cyan}[${idx}]${c.reset} ${c.white}Best Available Video${c.reset}`);
                options.push({ type: 'video_best', label: 'Best MP4' });
            }

            console.log(`\n  ${c.yellow}AUDIO (MP3)${c.reset}`);
            const audioPresets = [
                { bitrate: '320K', label: 'MP3 — 320 kbps (High Quality)' },
                { bitrate: '192K', label: 'MP3 — 192 kbps (Standard)' },
                { bitrate: '128K', label: 'MP3 — 128 kbps (Data Saver)' }
            ];
            for (const a of audioPresets) {
                const idx = options.length + 1;
                console.log(`  ${c.cyan}[${idx}]${c.reset} ${c.white}${a.label}${c.reset}`);
                options.push({
                    type: 'audio',
                    bitrate: a.bitrate,
                    label: a.label
                });
            }

            console.log(`\n  ${c.red}[0]${c.reset} Cancel\n`);

            const pickRaw = (await prompter.ask(`  ${c.cyan}lyra/dl ❯ ${c.reset}`)).trim();
            const pick = parseInt(pickRaw, 10);

            if (pickRaw === '0' || !pickRaw) return;
            if (isNaN(pick) || pick < 1 || pick > options.length) {
                status.err('Invalid selection.');
                console.log('');
                return;
            }

            const chosen = options[pick - 1];
            const saveDir = getSaveDir();
            const outputTemplate = path.join(saveDir, '%(title).60s.%(ext)s');
            const ytdlpArgs = ['-o', outputTemplate, '--no-playlist'];

            if (chosen.type === 'video') {
                ytdlpArgs.push(
                    '-f',
                    `bestvideo[height<=${chosen.height}][ext=mp4]+bestaudio[ext=m4a]/best[height<=${chosen.height}][ext=mp4]/best[height<=${chosen.height}]/best`,
                    '--merge-output-format', 'mp4',
                    url
                );
            } else if (chosen.type === 'video_best') {
                ytdlpArgs.push('-f', 'bestvideo[ext=mp4]+bestaudio[ext=m4a]/best[ext=mp4]/best', url);
            } else if (chosen.type === 'audio') {
                ytdlpArgs.push(
                    '-x',
                    '--audio-format', 'mp3',
                    '--audio-quality', chosen.bitrate,
                    url
                );
            }

            console.log('');
            console.log(line('─', c.gray));
            status.info(`Downloading: ${chosen.label}`);
            console.log('');

            await runYtDlp(ytdlpArgs);

            console.log('');
            status.ok(`Saved to: ${saveDir}`);
            console.log('');
        } catch (err) {
            console.log('');
            status.err(err.message);
            console.log('');
        } finally {
            prompter.close();
        }
    }
};