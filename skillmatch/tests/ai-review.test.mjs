import {test} from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import {aiReview,aiEnabled} from '../ai-review.mjs';
test('optional AI connector validates evidence against submitted text; no external provider needed',async()=>{
  const srv=http.createServer(async(req,res)=>{let body='';for await(const x of req)body+=x;const b=JSON.parse(body);assert.equal(b.model,'synthetic-test');assert.ok(b.messages[0].content.includes('Human review'));res.setHeader('Content-Type','application/json');res.end(JSON.stringify({choices:[{message:{content:JSON.stringify({summary:'Review the draft',findings:[{requirement:'Mention Monday',status:'met',evidence:'open on Monday',explanation:'Present in source'},{requirement:'Mention Tuesday',status:'met',evidence:'open on Tuesday',explanation:'Unverified'}],revisionDraft:'Please clarify the schedule.'})}}]}))});
  await new Promise(resolve=>srv.listen(0,'127.0.0.1',resolve));
  const old={...process.env};try{
    process.env.SKILLMATCH_AI_URL='http://127.0.0.1:'+srv.address().port;
    process.env.SKILLMATCH_AI_MODEL='synthetic-test';process.env.SKILLMATCH_AI_ALLOW_TEST_DOCUMENTS='1';assert.equal(aiEnabled(),true);
    const r=await aiReview({scope:'Review office schedule',service:'Proofreading',instructions:'Check Monday',submission:'The office is open on Monday.',words:7});
    assert.equal(r.findings[0].status,'met');assert.equal(r.findings[1].status,'uncertain');assert.equal(r.findings[1].evidence,'');assert.equal(r.reviewRequired,true);
  }finally{for(const k of ['SKILLMATCH_AI_URL','SKILLMATCH_AI_MODEL','SKILLMATCH_AI_ALLOW_TEST_DOCUMENTS']){if(old[k]===undefined)delete process.env[k];else process.env[k]=old[k]}await new Promise(resolve=>srv.close(resolve))}
});
