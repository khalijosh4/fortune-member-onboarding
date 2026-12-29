const fs = require('node:fs');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const html = fs.readFileSync(__dirname+'/Onboarding-KYC-Resume.html','utf8');
let script = [...html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)].map(m=>m[1]).join('\n');
script = script.replace('return { init };','return { init, startOrResumePayment, sendNewStkPrompt, pollPaymentStatus, finalSubmit, submissionPreflight };');
const storage = new Map();
const fakeElement = {textContent:'',style:{},classList:{add(){},remove(){}},addEventListener(){}};
const c = vm.createContext({console:{debug(){},info(){},warn(){},error(){}},crypto:require('node:crypto').webcrypto,
  Blob,FormData,URL,Date, setTimeout:(f)=>{f();return 1},clearTimeout(){},setInterval:()=>1,clearInterval(){},
  sessionStorage:{getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)},
  document:{addEventListener(){},getElementById:()=>fakeElement,querySelectorAll:()=>[]},
  window:{scrollTo(){}},navigator:{},confirm:()=>true,fetch:()=>{throw Error('Unexpected fetch')},atob});
vm.runInContext(script,c);
vm.runInContext(`globalThis.test = {Api,Store,App,Config,UI,SessionManager,Validate,customerDisplayMessage};`,c);
const {Api,Store,App,Config,UI,SessionManager,Validate,customerDisplayMessage}=c.test;
const state=Store.state, messages=[];
UI.renderStep=()=>{};UI.renderStepper=()=>{};UI.hideSessionWarning=()=>{};UI.hideSessionExpired=()=>{};
UI.toast=(m)=>messages.push(m);UI.renderSuccess=()=>{};
Config.draft.apiEnabled=false;
(async()=>{
  // Exercise the actual API boundary: no SQL/HTML/provider diagnostic returned to callers.
  for(const [status,body] of [[500,{error:{message:'ORA-00904 invalid SQL jdbc'}}],[403,null],[200,{success:false,error:{message:'java.sql.SQLException internal host'}}]]){
    c.fetch=async()=>({status,ok:status===200,json:async()=>body});
    await assert.rejects(Api.pollPayment('test-checkout'), e=>!/(ORA-|jdbc|SQLException|internal host|nginx)/i.test(e.message));
  }
  c.fetch=async()=>({status:200,ok:true,json:async()=>({success:true,data:{message:'ORA-00900 invalid SQL',status:'PENDING'}})});
  assert.ok(!/ORA-|invalid SQL/.test((await Api.pollPayment('test')).data.message));
  assert.ok(!/ORA-/.test(customerDisplayMessage('ORA-01400 bad SQL')));

  // Actual polling timeout must never be marked a confirmed payment failure.
  state.sessionInvalidated=false;state.authRequired=false;
  await assert.rejects(App.pollPaymentStatus('test',0),e=>e.paymentTimeout===true&&!e.paymentFailed);

  // Completed payment + failed submission retains identifiers and offers retry.
  // The payment was made under the previous KES 1,200 fee schedule; it must
  // still be accepted now that the configured total is KES 650.
  Validate.step=()=>({ok:true,errors:{}});
  Object.assign(state,{step:11,checkoutRequestId:'checkout-1',paymentStatus:'COMPLETED',mpesaReceiptNumber:'RECEIPT1',
    paymentAmount:1200,fields:{shareCount:'5',phone:'0712345678'},files:{},sessionToken:'test',authRequired:false});
  assert.equal(App.submissionPreflight(),true);
  Api.submit=async()=>{throw Error('SQL syntax error must not be displayed')};
  await App.finalSubmit();
  assert.equal(state.paymentStatus,'COMPLETED');assert.equal(state.checkoutRequestId,'checkout-1');
  assert.equal(state.submissionStatus,'RETRY_PENDING');assert.equal(state.mpesaReceiptNumber,'RECEIPT1');
  assert.ok(!messages.some(m=>/SQL syntax/.test(m)));

  // Genuine underpayment is still blocked (e.g. shares increased after paying).
  state.paymentAmount=500;state.submissionStatus=null;
  assert.equal(App.submissionPreflight(),false);
  assert.equal(state.submissionStatus,'NEEDS_CORRECTION');
  state.paymentAmount=1200;state.submissionStatus='RETRY_PENDING';

  // Existing pending payment never sends another STK on timeout.
  let pushes=0;Api.stkPush=async()=>{pushes++;throw Error('Should not initiate')};
  Object.assign(state,{paymentStatus:'PENDING',loading:false,loadingPayment:false});
  Config.payment.pollTimeoutMs=0;
  await App.startOrResumePayment(1200);
  assert.equal(pushes,0);assert.equal(state.paymentStatus,'PENDING');assert.equal(state.checkoutRequestId,'checkout-1');

  // Reconcile an old FAILED attempt that has since completed; no new charge.
  state.paymentStatus='FAILED';state.loading=false;
  Api.pollPayment=async()=>({data:{status:'COMPLETED',mpesaReceiptNumber:'RECEIPT1',amount:1200}});
  await App.sendNewStkPrompt();
  assert.equal(pushes,0);assert.equal(state.paymentStatus,'COMPLETED');

  // Expiry preserves the same app/payment/evidence in this tab, but clears authentication.
  const appRef=state.appRef;state.files.selfie={saved:true};state.step=11;state.channel='phone';
  await SessionManager.invalidate('expired');
  assert.equal(state.appRef,appRef);assert.equal(state.checkoutRequestId,'checkout-1');
  assert.equal(state.mpesaReceiptNumber,'RECEIPT1');assert.equal(state.sessionToken,null);
  assert.equal(state.authRequired,true);assert.equal(state.step,1);assert.equal(state.files.selfie.saved,true);
  const saved=JSON.parse(storage.get('sacco_draft_v3'));
  assert.equal(saved.authRequired,true);assert.equal(saved.payment.mpesaReceiptNumber,'RECEIPT1');
  console.log('PASS: API error filtering, nonterminal timeout, paid submission retry, no duplicate STK, late payment reconciliation, session recovery preservation.');
})().catch(e=>{console.error(e);process.exitCode=1});
