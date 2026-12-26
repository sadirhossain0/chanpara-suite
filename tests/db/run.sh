#!/bin/bash
# Tests supabase/schema.sql against a real Postgres, acting as each role the way the app's requests do.
cd "$(dirname "$0")"; S=../../supabase/schema.sql; P="psql -X -q -t -A -v ON_ERROR_STOP=1 -d chanpara_test"
pass=0; fail=0
ok() { if [ "$2" == "$3" ]; then pass=$((pass+1)); echo "PASS $1"; else fail=$((fail+1)); echo "FAIL $1 (got: $2, want: $3)"; fi; }
cp stub.sql schema.sql /tmp/ 2>/dev/null; cp $S /tmp/chanpara-schema.sql; cp stub.sql /tmp/chanpara-stub.sql; chmod 644 /tmp/chanpara-*.sql
su postgres -c "psql -X -q -v ON_ERROR_STOP=1 -f /tmp/chanpara-stub.sql" >/dev/null 2>&1 || { echo "stub failed"; exit 1; }
O=11111111-1111-1111-1111-111111111111; M=22222222-2222-2222-2222-222222222222; C=33333333-3333-3333-3333-333333333333; W=44444444-4444-4444-4444-444444444444; X=55555555-5555-5555-5555-555555555555
db() { su postgres -c "$P -c \"$1\"" 2>&1; }
# one login exists before the schema is run: it must become the owner
db "insert into auth.users (id,email,created_at) values ('$O','owner@example.test',now()-interval '1 hour')" >/dev/null
r=$(su postgres -c "$P -f /tmp/chanpara-schema.sql" 2>&1 | grep -v NOTICE); ok "schema runs cleanly the first time" "$r" ""
r=$(su postgres -c "$P -f /tmp/chanpara-schema.sql" 2>&1 | grep -v NOTICE); ok "schema runs cleanly a second time (safe to re-run)" "$r" ""
ok "a login made before the schema becomes owner" "$(db "select role from profiles where id='$O'")" "owner"
db "insert into auth.users (id,email) values ('$M','m@example.test'),('$C','c@example.test'),('$W','w@example.test')" >/dev/null
db "insert into auth.users (id,phone) values ('$X','+8801711000000')" >/dev/null
ok "people who sign up later start as counter staff" "$(db "select string_agg(role, ',' order by email) from profiles where id in ('$M','$C','$W')")" "counter,counter,counter"
ok "phone-only sign-up gets a profile with the number" "$(db "select email||':'||role from profiles where id='$X'")" "+8801711000000:counter"
# as() runs SQL as a signed-in user, like the app's requests do
as() { su postgres -c "$P -c \"set role authenticated; set request.jwt.claim.sub = '$1'; $2\"" 2>&1 | grep -v '^SET$' | head -1; }
anon() { su postgres -c "$P -c \"set role anon; $1\"" 2>&1 | head -1; }
ok "owner can make someone manager" "$(as $O "update profiles set role='manager' where id='$M' returning role")" "manager"
as $O "update profiles set role='workshop' where id='$W'" >/dev/null
as $M "update profiles set role='owner' where id='$C'" >/dev/null; ok "manager cannot change roles" "$(db "select role from profiles where id='$C'")" "counter"
ok "counter staff cannot make themselves owner" "$(as $C "update profiles set role='owner' where id='$C' returning role")" ""
ok "owner cannot demote themselves by mistake" "$(as $O "update profiles set role='counter' where id='$O'" | grep -o 'cannot change your own role')" "cannot change your own role"
ok "counter staff see only their own profile" "$(as $C "select count(*) from profiles")" "1"
ok "owner sees the whole team" "$(as $O "select count(*) from profiles")" "5"
ok "not signed in: can't read anything" "$(anon "select count(*) from records" | grep -o 'permission denied')" "permission denied"
# records, as the app sends them
as $O "insert into records (coll,id,data) values ('items','t1','{\\\"name\\\":\\\"Teak\\\",\\\"stock\\\":100}'),('staff','st1','{\\\"name\\\":\\\"Karim\\\"}'),('settings','prefs','{\\\"pin\\\":\\\"1234\\\"}'),('invoices','i1','{\\\"no\\\":\\\"TSM-1\\\"}'),('purchases','p1','{}'),('orders','o1','{}')" >/dev/null
ok "owner saved 6 records" "$(as $O "select count(*) from records")" "6"
ok "counter can't see purchases or staff" "$(as $C "select string_agg(coll, ',' order by coll) from records")" "invoices,items,orders,settings"
ok "workshop sees only orders, items, settings" "$(as $W "select string_agg(coll, ',' order by coll) from records")" "items,orders,settings"
ok "counter can save a sale" "$(as $C "insert into records (coll,id,data) values ('invoices','i2','{}') returning id")" "i2"
ok "counter can't write staff pay" "$(as $C "insert into records (coll,id,data) values ('staffTx','x','{}')" | grep -o 'row-level security')" "row-level security"
ok "workshop can't write invoices" "$(as $W "insert into records (coll,id,data) values ('invoices','i3','{}')" | grep -o 'row-level security')" "row-level security"
ok "workshop can update an order" "$(as $W "update records set data='{\\\"status\\\":\\\"ready\\\"}' where coll='orders' and id='o1' returning data->>'status'")" "ready"
ok "nobody can delete rows outright (deleting marks them)" "$(as $O "delete from records where id='i1'" | grep -o 'permission denied')" "permission denied"
ok "the app's upsert works (merge-duplicates)" "$(as $C "insert into records (coll,id,data) values ('invoices','i2','{\\\"paid\\\":1}') on conflict (coll,id) do update set data=excluded.data returning data->>'paid'")" "1"
# stock
ok "a plain save can't overwrite the stock count" "$(as $C "update records set data='{\\\"name\\\":\\\"Teak\\\",\\\"stock\\\":5}' where coll='items' and id='t1' returning data->>'stock'")" "100"
ok "add_stock takes stock away and returns the new count" "$(as $C "select add_stock('t1', -2.5)")" "97.500"
ok "two phones selling: both sales count" "$(as $C "select add_stock('t1', -1)") $(as $M "select add_stock('t1', -1)")" "96.500 95.500"
ok "workshop can't change stock" "$(as $W "select coalesce(add_stock('t1', 50)::text, 'refused')")" "refused"
ok "stock change still marks who and when" "$(as $O "select (updated_by = '$M')::text from records where coll='items' and id='t1'")" "true"
# invoice numbers
ok "first invoice number continues from the phone's last" "$(as $C "select claim_no('inv_timber', 1244)")" "1245"
ok "next phone gets the next number" "$(as $M "select claim_no('inv_timber', 1200)")" "1246"
ok "a phone that has seen higher numbers jumps ahead" "$(as $C "select claim_no('inv_timber', 1300)")" "1301"
ok "counter can't bump counters" "$(as $C "select bump_counter('quote', 99)" | grep -o 'not allowed')" "not allowed"
ok "owner can raise a counter, never lower it" "$(as $O "select bump_counter('quote', 50)") $(as $O "select bump_counter('quote', 10)")" "50 50"
ok "nobody reads the counters table directly" "$(as $O "select count(*) from counters" | grep -o 'permission denied')" "permission denied"
ok "odd counter names are refused" "$(as $O "select claim_no('x; drop', 1)" | grep -o 'bad key')" "bad key"
# photos
ok "anyone signed in can save a photo" "$(as $W "insert into files (id,data) values ('f1','abc') on conflict (id) do update set data=excluded.data returning id")" "f1"
ok "anyone signed in can read photos" "$(as $C "select data from files where id='f1'")" "abc"
# check-ins
ok "an unlinked login can't check in" "$(as $C "select clock('in')" | grep -o -m1 'not linked' | head -1)" "not linked"
ok "unlinked login sees 'not linked'" "$(as $C "select my_attendance('2026-12')->>'linked'")" "false"
ok "counter can't link themselves to a staff member" "$(as $C "update profiles set staff_id='st1' where id='$C' returning id")" ""
as $O "update profiles set staff_id='st1' where id='$C'" >/dev/null
ok "check in works after the owner links the login" "$(as $C "select (clock('in', 23.8, 90.4, 40)->>'staffId')")" "st1"
first=$(db "select data->>'inAt' from records where coll='att'"); as $C "select clock('in')" >/dev/null; ok "tapping check in twice changes nothing" "$(db "select data->>'inAt' from records where coll='att'")" "$first"
ok "check out works" "$(as $C "select clock('out') ? 'outAt'")" "t"
ok "my month shows my name and today" "$(as $C "select my_attendance(to_char(now() at time zone 'Asia/Dhaka','YYYY-MM'))->'me'->>'name'")" "Karim"
ok "the attendance row is on Bangladesh date" "$(as $O "select (data->>'date') = to_char(now() at time zone 'Asia/Dhaka','YYYY-MM-DD') from records where coll='att'")" "t"
ok "counter still can't read attendance directly" "$(as $C "select count(*) from records where coll='att'")" "0"
# software updates
ok "owner can publish an update" "$(as $O "insert into app_releases (app,build,version,html) values ('admin',21,'2.1','<html>') returning build")" "21"
ok "staff app has its own updates" "$(as $O "insert into app_releases (app,build,version,html) values ('staff',21,'2.1','<html>') returning app")" "staff"
ok "manager can't publish updates" "$(as $M "insert into app_releases (app,build,version,html) values ('admin',22,'2.2','x')" | grep -o 'row-level security')" "row-level security"
ok "everyone signed in can see the latest update" "$(as $W "select build from app_releases where app='admin' order by build desc limit 1")" "21"
ok "not signed in: can't see updates" "$(anon "select count(*) from app_releases" | grep -o 'permission denied')" "permission denied"
echo; echo "$pass passed, $fail failed"; [ $fail -eq 0 ]
