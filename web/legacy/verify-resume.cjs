const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const html=fs.readFileSync(__dirname+'/Onboarding-KYC-Resume.html','utf8');
const script=[...html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)].map(m=>m[1]).join('\n');
const storage=new Map();
const el={textContent:'',style:{},classList:{add(){},remove(){}},addEventListener(){}};
const c=vm.createContext({console,crypto:require('node:crypto').webcrypto,Blob,File,FormData,URL,Date,
 setTimeout:()=>1,clearTimeout(){},setInterval:()=>1,clearInterval(){},atob,
 sessionStorage:{getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)},
 document:{addEventListener(){},getElementById:()=>el,querySelectorAll:()=>[]},window:{scrollTo(){}},navigator:{},fetch:()=>{throw Error('Unexpected request')}});
vm.runInContext(script,c);vm.runInContext('globalThis.test={Api,Store,Config,UI,Recovery,Validate,backendEmploymentStatus}',c);
const {Api,Store,Config,UI,Recovery,Validate,backendEmploymentStatus}=c.test,s=Store.state;let success=0,created=0,uploads=0;
UI.renderStep=()=>{};UI.toast=()=>{};UI.renderSuccess=()=>{success++};
const draft={draftId:'draft-1',appRef:'FNS-123456',currentStep:7,lastCompletedStep:6,fields:{phone:'0712345678',firstName:'Test',lastName:'Member',dob:'1990-01-01',idNumber:'123456789',__widget:{consentGiven:true,tcAccepted:true,nominees:[{name:'A',relationship:'Sibling'}],services:{mobileBanking:true}}},files:[],kyc:{iprsVerified:true},payment:{paymentStatus:'COMPLETED',paymentAmount:1200,checkoutRequestId:'checkout-1',mpesaReceiptNumber:'RECEIPT1'}};
function authenticate(){Store.resetSession(false);Object.assign(s,{sessionToken:'jwt',channel:'phone',fields:{phone:'0712345678'},verified:true});}
(async()=>{
 authenticate();Api.resumeDraft=async()=>structuredClone(draft);Api.stkPush=async()=>{throw Error('Recovery must never charge')};
 await Recovery.restore('draft-1');
 assert.equal(s.appRef,draft.appRef);assert.equal(s.step,11);assert.equal(s.mpesaReceiptNumber,'RECEIPT1');assert.equal(s.checkoutRequestId,'checkout-1');
 assert.equal(s.nominees.length,1);assert.equal(s.services.mobileBanking,true);assert.equal(s.verified,true);assert.equal(s.sessionToken,'jwt');assert.equal(s.ocrMatches,false);
 // Expired paid journeys repeat identity checks without losing the recorded payment.
 authenticate();Api.resumeDraft=async()=>({...structuredClone(draft),kyc:{expired:true,iprsVerified:false}});
 await Recovery.restore('draft-1');assert.equal(s.step,3);assert.equal(s.kycRenewalRequired,true);assert.equal(s.mpesaReceiptNumber,'RECEIPT1');assert.equal(s.checkoutRequestId,'checkout-1');assert.equal(s.documentVerificationId,null);
 // An OCR expiry during an active session redirects safely and preserves evidence/payment.
 s.files.idFront=new File(['saved card'],'id.jpg',{type:'image/jpeg'});Recovery.expire();
 assert.equal(s.step,3);assert.equal(s.iprsStatus,null);assert.equal(s.paymentStatus,'COMPLETED');assert.ok(s.files.idFront);
 // Exercise the actual OCR API error path, not only the routing helper.
 c.fetch=async()=>({ok:false,status:409,json:async()=>({success:false,error:{code:'INVALID_APPLICATION_STATE',message:'KYC expired. Start a new onboarding journey.'}})});
 s.step=10;
 await assert.rejects(Api.ocrExtract('idFront',s.files.idFront),e=>e.kycExpired===true);
 assert.equal(s.step,3);assert.equal(s.mpesaReceiptNumber,'RECEIPT1');
 // Unpaid journeys reopen the recorded step.
 authenticate();Api.resumeDraft=async()=>({...structuredClone(draft),payment:null});await Recovery.restore('draft-1');assert.equal(s.step,7);assert.equal(s.paymentStatus,null);
 // Restore exact bytes plus only server-authorized BASIC capture references.
 authenticate();Api.resumeDraft=async()=>({...structuredClone(draft),files:[{kind:'selfie',contentType:'image/jpeg'}],kyc:{iprsVerified:true,documentVerified:true,captureVerified:true,captureMode:'BASIC',documentVerificationId:'DOC',livenessVerificationId:'CAP'}});
 Api.draftFile=async()=>new Blob(['original bytes'],{type:'image/jpeg'});
 await Recovery.restore('draft-1');assert.equal(await s.files.selfie.text(),'original bytes');assert.equal(s.selfieCaptured,true);assert.equal(s.livenessVerified,false);assert.equal(s.livenessVerificationId,'CAP');assert.equal(s.ocrMatches,true);
 // A saved KYC record with verification references is trusted even when the
 // backend does not repeat the boolean pass flags.
 authenticate();Api.resumeDraft=async()=>({...structuredClone(draft),payment:null,kyc:{iprsVerified:true,documentVerificationId:'DOC',livenessVerificationId:'CAP'}});
 await Recovery.restore('draft-1');assert.equal(s.ocrMatches,true);assert.equal(s.documentVerificationId,'DOC');assert.equal(s.livenessVerified,true);
 // KYC references round-trip through the saved draft widget extras too, so a
 // resume on another device can resubmit without repeating OCR/liveness.
 authenticate();
 Api.resumeDraft=async()=>{const d=structuredClone(draft);d.payment=null;d.kyc={iprsVerified:true};
   d.fields.__widget={...(d.fields.__widget||{}),documentVerificationId:'DOC-W',livenessVerificationId:'CAP-W'};return d;};
 await Recovery.restore('draft-1');
 assert.equal(s.documentVerificationId,'DOC-W');assert.equal(s.livenessVerificationId,'CAP-W');
 assert.equal(s.ocrMatches,true);assert.equal(s.livenessVerified,true);
 let drafted=null;
 Config.draft.apiEnabled=true;s.sessionToken='jwt';
 Api.updateDraft=async(id,p)=>{drafted=p;return {draftId:'draft-1'}};Api.createDraft=Api.updateDraft;
 assert.equal(await Store.saveDraft('TEST'),true);
 assert.equal(drafted.fields.__widget.documentVerificationId,'DOC-W');
 assert.equal(drafted.fields.__widget.livenessVerificationId,'CAP-W');
 // Submission/resubmission must not re-run the ID OCR or liveness match once
 // the Documents step has been completed; only the live step re-checks it.
 const completedKyc={ocrMatches:null,documentVerificationId:null,livenessVerified:false,selfieCaptured:false,livenessVerificationId:null};
 const docFiles={idFront:1,idBack:1,passport:1,signature:1};
 assert.equal(Validate.step(10,{},false,docFiles,completedKyc).ok,false);
 assert.equal(Validate.step(10,{},false,docFiles,completedKyc,{skipKycReverification:true}).ok,true);
 // Occupation labels must map to the employment statuses the backend accepts.
 assert.equal(backendEmploymentStatus('Self Employed/ Business Owner'),'Self-Employed');
 assert.equal(backendEmploymentStatus('Casual / Contract'),'Contract');
 assert.equal(backendEmploymentStatus('Retired'),'Retired');
 assert.equal(backendEmploymentStatus('Engineer'),'Employed');
 // Already submitted application is shown, not submitted twice.
 authenticate();Api.resumeDraft=async()=>({...structuredClone(draft),submitted:true});await Recovery.restore('draft-1');assert.equal(success,1);assert.equal(s.submissionStatus,'SUBMITTED');
 // More than one owned draft requires explicit choice and blocks autosave.
 authenticate();Api.resumableDrafts=async()=>[{draftId:'a'},{draftId:'b'}];await Recovery.lookup();assert.equal(s.recoveryChoices.length,2);assert.equal(await Store.saveDraft(),false);
 // Lookup failure cannot overwrite an existing application with an empty draft.
 authenticate();Api.resumableDrafts=async()=>{throw Error('offline')};Api.createDraft=async()=>{created++;return {draftId:'new'}};
 await Recovery.lookup();assert.equal(s.recoveryLookupPending,true);assert.equal(await Store.saveDraft(),false);assert.equal(created,0);
 // Successful OTP with no draft permits a fresh application.
 authenticate();Api.resumableDrafts=async()=>[];await Recovery.lookup();assert.equal(s.step,2);assert.equal(s.recoveryLookupPending,false);
 // Each unchanged file is uploaded once, and saving failures are reported.
 authenticate();s.draftId='draft-1';s.files.selfie=new File(['data'],'selfie.jpg',{type:'image/jpeg'});
 Api.updateDraft=async()=>({draftId:'draft-1'});Api.saveDraftFile=async()=>{uploads++};
 assert.equal(await Recovery.persistFiles(),true);assert.equal(await Recovery.persistFiles(),true);assert.equal(uploads,1);
 s.files.passport=new File(['other'],'passport.jpg',{type:'image/jpeg'});Api.saveDraftFile=async()=>{throw Error('offline')};assert.equal(await Recovery.persistFiles(),false);
 console.log('PASS: paid/unpaid resume, exact file restoration, BASIC status, submitted outcome, multiple drafts, lookup failure, missing draft, file persistence.');
})().catch(e=>{console.error(e);process.exitCode=1});
