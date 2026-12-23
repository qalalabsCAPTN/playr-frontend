/**
 * Create / update PlayR Cloud Scheduler jobs (asia-south1).
 * Reads cron secret from apps/playr/.cron-tmp (deleted after) or CRON_SECRET env.
 */
const { execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const PROJECT = 'streetplayr-production';
const LOCATION = 'asia-south1';
const BASE = 'https://playr-ryxz4ibsba-el.a.run.app';

/** Schedules match StreetPlayR Uniware connection pack (playR slice). */
const JOBS = [
  { name: 'playr-sync-products', path: '/api/cron/sync-products', schedule: '*/5 * * * *', deadline: '900s' },
  { name: 'playr-sync-inventory', path: '/api/cron/sync-inventory', schedule: '*/5 * * * *', deadline: '540s' },
  { name: 'playr-sync-order-status', path: '/api/cron/sync-order-status', schedule: '*/5 * * * *', deadline: '540s' },
  { name: 'playr-sync-returns', path: '/api/cron/sync-returns', schedule: '*/15 * * * *', deadline: '540s' },
  { name: 'playr-release-expired-reservations', path: '/api/cron/release-expired-reservations', schedule: '*/5 * * * *', deadline: '320s' },
  { name: 'playr-flush-nectar-outbox', path: '/api/cron/flush-nectar-outbox', schedule: '*/10 * * * *', deadline: '320s' },
  { name: 'playr-reconciliation', path: '/api/cron/reconciliation', schedule: '0 * * * *', deadline: '540s' },
];

function gcloudBin() {
  if (process.platform === 'win32') {
    const root =
      process.env.CLOUDSDK_ROOT_DIR ||
      'C:\\Program Files (x86)\\Google\\Cloud SDK\\google-cloud-sdk';
    // Prefer .ps1 / bare `gcloud` — Node spawnSync of gcloud.cmd hits EINVAL on some hosts.
    const candidates = [
      path.join(root, 'bin', 'gcloud.cmd'),
      'gcloud.cmd',
      'gcloud',
    ];
    return candidates[0];
  }
  return 'gcloud';
}

function gcloud(args) {
  // Schedules contain `*` — keep as single argv (no shell).
  // On Windows EINVAL from .cmd, fall back to PowerShell & gcloud.
  try {
    return execFileSync(gcloudBin(), args, { encoding: 'utf8', windowsHide: true });
  } catch (err) {
    if (process.platform !== 'win32' || !err || err.code !== 'EINVAL') throw err;
    const quoted = args
      .map((a) => {
        const s = String(a);
        if (/[\s*]/.test(s) || s.includes('=')) return `'${s.replace(/'/g, "''")}'`;
        return s;
      })
      .join(' ');
    return execFileSync(
      'powershell.exe',
      ['-NoProfile', '-Command', `& gcloud ${quoted}`],
      { encoding: 'utf8', windowsHide: true }
    );
  }
}

function jobExists(name) {
  try {
    gcloud([
      'scheduler',
      'jobs',
      'describe',
      name,
      `--project=${PROJECT}`,
      `--location=${LOCATION}`,
    ]);
    return true;
  } catch {
    return false;
  }
}

function main() {
  const tmp = path.join(__dirname, '..', '.cron-tmp');
  const secret = (process.env.CRON_SECRET || (fs.existsSync(tmp) ? fs.readFileSync(tmp, 'utf8') : '')).trim();
  if (!secret) {
    console.error('Missing CRON_SECRET / .cron-tmp');
    process.exit(1);
  }

  for (const job of JOBS) {
    const uri = `${BASE}${job.path}`;
    const common = [
      `--project=${PROJECT}`,
      `--location=${LOCATION}`,
      `--schedule=${job.schedule}`,
      `--uri=${uri}`,
      '--http-method=GET',
      `--headers=Authorization=Bearer ${secret}`,
      '--time-zone=Asia/Kolkata',
      `--attempt-deadline=${job.deadline || '540s'}`,
    ];

    if (jobExists(job.name)) {
      // update uses --update-headers (not --headers)
      const updateArgs = common.map((a) =>
        a.startsWith('--headers=') ? a.replace('--headers=', '--update-headers=') : a
      );
      gcloud(['scheduler', 'jobs', 'update', 'http', job.name, ...updateArgs]);
      console.log(`UPDATED ${job.name} ${job.schedule} -> ${uri}`);
    } else {
      gcloud(['scheduler', 'jobs', 'create', 'http', job.name, ...common]);
      console.log(`CREATED ${job.name} ${job.schedule} -> ${uri}`);
    }
  }

  if (fs.existsSync(tmp)) fs.unlinkSync(tmp);
  console.log('DONE');
}

main();
