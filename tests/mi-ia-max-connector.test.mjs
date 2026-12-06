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

 test("explicit credentials and the configured token never leave the connector", async () => {
  let calls = 0;
  const fetchImpl = async () => { calls++; throw Error("unexpected network"); };
  for (const question of ["api_key: fixture-key", "API key = fixture-key", "token: fixture-token", "access_token=fixture-token", "refresh-token: fixture-token", "Authorization: Bearer fixture-token", "Unlabelled " + env.RC_HORARIOS_IA_TOKEN]) {
    assert.deepEqual(await askMiIaMax({question},{env,fetchImpl}),{available:false,reason:"sensitive_input"});
  }
  assert.equal(calls,0);
});
 test("ordinary questions about tokens and API keys remain permitted", async () => {
  for (const question of ["What is an API key?", "Explain token usage"]) {
    const result = await askMiIaMax({question},{env,fetchImpl:async()=>new Response(JSON.stringify({answer:"Explanation"}),{headers:{"Content-Type":"application/json"}})});
    assert.deepEqual(result,{available:true,answer:"Explanation"});
  }
});

test("chat releases rejected HTTP bodies and preserves the busy result", async () => {
  for (const [status, type, reason] of [
    [429, "application/json", "busy"],
    [503, "application/json", "upstream"],
    [200, "text/html", "upstream"],
  ]) {
    let cancellations = 0;
    const body = new ReadableStream({
      cancel() {
        cancellations += 1;
        if (status === 429) throw new Error("transport closed");
      },
    });
    const result = await askMiIaMax({ question: "hello" }, {
      env,
      fetchImpl: async () => new Response(body, {
        status,
        headers: { "Content-Type": type },
      }),
    });
    assert.deepEqual(result, { available: false, reason });
    assert.equal(cancellations, 1);
  }
});

test("chat rejects partial or uncompleted responses and never returns its credential", async () => {
  const cases = [[202, "Accepted"], [206, "Partial"], [200, "Reflected " + env.RC_HORARIOS_IA_TOKEN]];
  for (const [status, answer] of cases) {
    const result = await askMiIaMax({ question: "Can you help?" }, {
      env,
      fetchImpl: async () => new Response(JSON.stringify({ answer }), {
        status,
        headers: { "Content-Type": "application/json" }
      }),
    });
    assert.deepEqual(result, { available: false, reason: "upstream" });
  }
});
