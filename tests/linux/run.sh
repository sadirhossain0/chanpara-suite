#!/bin/bash
# Starts the real Linux app three times on a virtual screen and checks what it reports (see selftest.js).
cd "$(dirname "$0")"; BIN=../../linux/bin/chanpara
T=${TMPDIR:-/tmp}/chanpara-linux-test-$$; mkdir -p "$T/data" "$T/home/Downloads"
export CHANPARA_DATA="$T/data" CHANPARA_SELFTEST="$PWD/selftest.js" HOME="$T/home" XDG_DOWNLOAD_DIR="$T/home/Downloads"
export XDG_CONFIG_HOME="$T/home/.config"; mkdir -p "$XDG_CONFIG_HOME"; echo 'XDG_DOWNLOAD_DIR="$HOME/Downloads"' > "$XDG_CONFIG_HOME/user-dirs.dirs"
pass=0; fail=0
ok() { if [ "$2" == "$3" ]; then pass=$((pass+1)); echo "PASS $1"; else fail=$((fail+1)); echo "FAIL $1 (got: $2, want: $3)"; fi; }
# a stand-in for the online database, answering with the same open CORS rules Supabase uses
node -e "require('http').createServer((q,s)=>{s.setHeader('Access-Control-Allow-Origin','*');s.setHeader('Access-Control-Allow-Headers','apikey, authorization, content-type');if(q.method==='OPTIONS'){s.writeHead(204);return s.end();}s.end(q.url==='/rest/v1/ping'?'pong':'?');}).listen(54399)" & MOCK=$!
sleep 0.5
run() { timeout 60 xvfb-run -a -s "-screen 0 1440x900x24" sh -c "$BIN & P=\$!; sleep ${2:-0}; [ -n '$1' ] && import -window root '$1'; wait \$P" 2>/dev/null | grep '^SELFTEST' | sed 's/^SELFTEST //'; }
j() { node -e "const r=JSON.parse(process.argv[1]||'{}');const v=process.argv[2].split('.').reduce((o,k)=>o==null?o:o[k],r);console.log(typeof v==='object'?JSON.stringify(v):String(v))" "$1" "$2"; }
r1=$(run); echo "phase 1: $r1"
ok "the app opens at its own address" "$(j "$r1" address)" "chanpara://app"
ok "the app finds the Linux bridge" "$(j "$r1" bridge)" "linux"
ok "the app knows it is on a computer" "$(j "$r1" desktopMode)" "true"
ok "records use the computer's real database (IndexedDB)" "$(j "$r1" storage)" "idb"
ok "the home screen shows" "$(j "$r1" screen)" "true"
ok "the app knows its build number" "$(j "$r1" build)" "$(cat ../../chanpara-build.txt)"
ok "saving a file reports success" "$(j "$r1" saved)" "true"
ok "the file is in Downloads/Chanpara" "$(cat "$T/home/Downloads/Chanpara/selftest receipt.txt" 2>/dev/null)" "hello from Chanpara"
ok "the online database is reachable from the app" "$(j "$r1" online)" "true"
r2=$(run); echo "phase 2+3: $r2"
ok "a record saved before closing is there after reopening" "$(j "$r2" phase2.keptAfterRestart)" "true"
ok "Software update installs and the app restarts on it" "$(j "$r2" updated)" "true"
ok "the update is kept on disk" "$(cat "$T/data/update/build.txt" 2>/dev/null)" "99"
r3=$(run "$T/shot.png" 6); echo "after update, normal start: $r3"
ok "after the update it keeps starting on the new version" "$(grep -c selftest-updated "$T/data/update/index.html")" "1"
echo 2 > "$T/data/update/trial"   # pretend the new version failed to open twice
r4=$(run); echo "after two failed starts: $r4"
ok "a new version that keeps failing is put aside (auto rollback)" "$(j "$r4" updatedPage)" "false"
ok "the app is back on the version it came with" "$(test -e "$T/data/update/build.txt" && echo kept || echo removed)" "removed"
mkdir -p ../out && cp "$T/shot.png" ../out/linux-app.png 2>/dev/null
kill $MOCK 2>/dev/null
echo; echo "$pass passed, $fail failed  (test files in $T)"; [ $fail -eq 0 ]
