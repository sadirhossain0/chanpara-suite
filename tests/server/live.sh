#!/bin/bash
# Live checks for the office backup program, run against the stand-in database (tests/server/mock.js on port 54321).
T=/tmp/claude-0/s/642690519662/scratchpad/srvtest; B=$T/Backup; pass=0; fail=0
ok() { if [ "$2" == "$3" ]; then pass=$((pass+1)); echo "PASS $1"; else fail=$((fail+1)); echo "FAIL $1 (got: $2, want: $3)"; fi; }
inv=$(ls "$B/Timber & Saw Mill/Invoices/2026-12/" | grep '^TSM-1288.*txt'); F="$B/Timber & Saw Mill/Invoices/2026-12/$inv"
# the app's own figure for what Mitu Furniture House owes
app=$(node -e "
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch(),p=await b.newPage();
await p.addInitScript(()=>{localStorage.setItem('chanpara-prefs',JSON.stringify({pin:''}));localStorage.setItem('chanpara-local-only','1');});
await p.goto('file://$PWD/chanpara-suite.html');await p.waitForTimeout(900);
console.log(await p.evaluate(()=>store.s.invoices.filter(i=>i.biz==='timber'&&!i.cancelled&&i.customer.name==='Mitu Furniture House').reduce((a,i)=>a+totals(i).due,0)));await b.close();})()")
ok "dues in the folder match the app" "$(grep '^Mitu' "$B/Timber & Saw Mill/Customers and dues.csv" | cut -d, -f6)" "$app"
before=$(stat -c %Y "$B/Timber & Saw Mill/Stock.csv")
# a payment comes in on a phone
id=$(node -e "const s=require('./tests/server/sample.json');console.log(s.rows.find(r=>r.coll==='invoices'&&r.data.no==='TSM-1288').id)")
data=$(node -e "const s=require('./tests/server/sample.json');const r=s.rows.find(r=>r.id==='$id');r.data.payments=[...(r.data.payments||[]),{at:'2026-12-26T10:00:00Z',amount:31200,method:'cash'}];console.log(JSON.stringify({coll:'invoices',id:'$id',patch:{data:r.data}}))")
curl -s -X POST localhost:54321/__change -d "$data" >/dev/null; sleep 7
ok "a payment on a phone reaches the folder within seconds" "$(grep -o 'Status: [a-z]*' "$F")" "Status: paid"
ok "dues list updates too" "$(grep '^Mitu' "$B/Timber & Saw Mill/Customers and dues.csv" | cut -d, -f6)" "$((app-31200))"
ok "files that didn't change are left alone" "$(stat -c %Y "$B/Timber & Saw Mill/Stock.csv")" "$before"
# a supplier is deleted on a phone
curl -s -X POST localhost:54321/__change -d '{"coll":"suppliers","id":"'$(node -e "console.log(require('./tests/server/sample.json').rows.find(r=>r.coll==='suppliers').id)")'","patch":{"deleted":true}}' >/dev/null; sleep 7
ok "something deleted in the app disappears from the folder" "$(ls "$B/Suppliers" | wc -l)" "3"
ok "no half-written files are left" "$(find "$B" -name '*.tmp' | wc -l)" "0"
s1=$(curl -s localhost:54321/__stats)
pkill -f "node chanpara-server.js"; sleep 1; (cd $T/run/server && node chanpara-server.js > $T/srv2.log 2>&1 &); sleep 8
ok "after a restart it carries on without redoing everything" "$(grep -c 'backed up' $T/srv2.log)" "0"
ok "status page says up to date" "$(curl -s localhost:8099/status | grep -o '"msg":"[a-z ]*"')" '"msg":"up to date"'
pkill -f "node chanpara-server.js"; sleep 1
sed -i 's/"password": "right"/"password": "wrong"/' $T/run/server/config.json; (cd $T/run/server && timeout 8 node chanpara-server.js > $T/srv3.log 2>&1); sed -i 's/"password": "wrong"/"password": "right"/' $T/run/server/config.json
ok "a wrong password gives a plain message" "$(grep -o 'could not sign in: Invalid login credentials' $T/srv3.log | head -1)" "could not sign in: Invalid login credentials"
echo; echo "$pass passed, $fail failed"; [ $fail -eq 0 ]
