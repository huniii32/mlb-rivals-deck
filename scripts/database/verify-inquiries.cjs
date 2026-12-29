const assert = require("node:assert/strict");
const {randomUUID} = require("node:crypto");
const {readFileSync} = require("node:fs");
const {PGlite} = require("@electric-sql/pglite");
const {pgcrypto} = require("@electric-sql/pglite/contrib/pgcrypto");
(async () => {
  const db = new PGlite({extensions:{pgcrypto}});
  const value = async (sql, args=[]) => (await db.query(sql,args)).rows[0].v;
  try {
    await db.exec("create role anon; create role authenticated;");
    for (const file of ["schema","mig_ranking_delete","mig_rate_limit","mig_inquiry_admin"]) {
      await db.exec(readFileSync("scripts/database/supabase_"+file+".sql","utf8"));
    }
    const session = randomUUID(), client = randomUUID();
    await db.query("insert into app_config(key,value) values ('admin_secret',$1) on conflict(key) do update set value=excluded.value",[session]);
    await db.exec("grant select on public.inquiries to anon; set role anon;");
    const create = () => value("select insert_inquiry($1,$2,$3) v",[client,"가상 구단","모의 문의"]);
    assert.equal(await create(),true);
    await assert.rejects(create,/rate_limited/);
    const id = await value("select id v from inquiries where client_id=$1",[client]);
    const reply = (key,text) => value("select admin_reply_inquiry($1,$2,$3) v",[id,key,text]);
    const read = () => value("select reply v from inquiries where id=$1",[id]);
    assert.equal(await reply(randomUUID(),"invalid"),false);
    assert.equal(await read(),null);
    assert.equal(await reply(session," 가상 답변 "),true);
    assert.equal(await read(),"가상 답변");
    assert.equal(await reply(session," "),true);
    assert.equal(await read(),null);
    const remove = key => value("select admin_delete_inquiry($1,$2) v",[id,key]);
    assert.equal(await remove(randomUUID()),false);
    assert.equal(await remove(session),true);
    assert.equal(await value("select count(*)::int v from inquiries where id=$1",[id]),0);
    console.log("PGlite inquiries PASS (11 assertions): create, throttling, reply, clear, delete and authorization");
  } finally { await db.close(); }
})().catch(e=>{console.error(e.code||e.name,e.message.slice(0,160));process.exitCode=1;});
