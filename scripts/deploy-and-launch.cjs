const { execSync, spawn } = require('child_process');

function run(cmd) {
  try {
    execSync(cmd, { stdio: 'inherit' });
  } catch (e) {}
}

// 1. GitHub へ自動プッシュ
run('git add -A');
run('git commit -m "Auto deploy JARVIS update"');
run('git push origin main');

// 2. 既存のポート4173サーバーがあれば終了し、新しいバックグラウンドサーバーを常駐起動
if (process.platform === 'win32') {
  run('powershell -NoProfile -Command "Get-NetTCPConnection -LocalPort 4173 -ErrorAction SilentlyContinue | ForEach-Object { Stop-Process -Id $_.OwningProcess -Force -ErrorAction SilentlyContinue }"');
  const child = spawn('cmd.exe', ['/c', 'npm run preview -- --port 4173 --host'], {
    detached: true,
    stdio: 'ignore',
    windowsHide: true
  });
  child.unref();
  setTimeout(() => {
    run('start "" "http://localhost:4173/"');
    process.exit(0);
  }, 1800);
}
