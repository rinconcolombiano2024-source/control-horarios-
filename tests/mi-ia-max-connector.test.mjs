import test from "node:test";
import assert from "node:assert/strict";
import { askMiIaMax } from "../server-integrations/mi-ia-max.mjs";
const env = { MI_IA_MAX_ENABLED: "true", RC_HORARIOS_IA_TOKEN: "x".repeat(32) };
test("disabled, invalid or sensitive input never contacts the central service", async () => {
  const never = () => { throw Error("unexpected network"); };
  assert.deepEqual(await askMiIaMax({question:"hello"},{env:{},fetchImpl:never}),{available:false,reason:"disabled"});
  assert.deepEqual(await askMiIaMax({question:"password: abc"},{env,fetchImpl:never}),{available:false,reason:"sensitive_input"});
  assert.deepEqual(await askMiIaMax({question:"hello",locale:"xx"},{env,fetchImpl:never}),{available:false,reason:"invalid_request"});
});
test("request has a fixed endpoint, no redirects and only the permitted payload", async () => {
  const result = await askMiIaMax({question:"hello",locale:"en",privateData:"excluded"},{env,fetchImpl:async(url,options)=>{
    assert.equal(url,"https://rinconcolombianoia.vercel.app/api/integrations/control-horarios/chat");
    assert.equal(options.redirect,"error");
    assert.equal(options.headers.Authorization,"Bearer "+env.RC_HORARIOS_IA_TOKEN);
    assert.deepEqual(JSON.parse(options.body),{question:"hello",locale:"en"});
    return new Response(JSON.stringify({answer:"Hi"}),{headers:{"Content-Type":"application/json"}});
  }});
  assert.deepEqual(result,{available:true,answer:"Hi"});
});
test("service outage is nonfatal", async () => {
  assert.deepEqual(await askMiIaMax({question:"hello"},{env,fetchImpl:async()=>{throw Error("offline")}}),{available:false,reason:"upstream"});
});
