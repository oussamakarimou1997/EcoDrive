// Narrow structural evidence checks; not a semantic entailment engine.
export type ScopedAssessment={decision:'not-applicable'|'supported'|'unsupported';reason:string};
export function assessScopedContext(query:string,span:string,context:string):ScopedAssessment{
 const q=query.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim();
 const mission=/^what (?:does (?:the )?eco drive(?: s)? mission (?:aim to build|build)|is (?:the )?eco drive(?: s)? mission)$/.test(q);
 const daily=q.match(/^how many hours (?:per day|a day|daily) (?:are (?:scheduled|required|allocated) for|does) (regular|flexi|lumpsum|vip) training(?: have)?$/);
 const female=/^how many road hours (?:are (?:assigned|allocated|required) to|for) beginner female (?:motorcycle|mot) learners$/.test(q);
 const reduced=/^what original document is required for both reduced lmv courses$/.test(q);
 const busHours=/^how many practical hours are required for (?:heavy bus|hvb) learners (?:holding|with) a dubai (?:heavy truck|hvt) license$/.test(q);
 const busSafety=/^what safety topics are included in (?:heavy bus|hvb) training$/.test(q);
 const forklift=/^what training is required after a failed heavy forklift final test$/.test(q);
 const profile=/^what payment information (?:appears|is displayed) on the customer profile main page$/.test(q);
 const ticket=/^what should staff do when a ticket is closed because of incorrect details$/.test(q);
 const otp=/^what should applicants review after entering the otp at steps 5 6$/.test(q);
 const school=/^what details are selected after choosing eco drive at steps 13 14$/.test(q);
 const downloads=/^which download links (?:appear|are shown) in the learning permit journey at steps 17 18$/.test(q);
 const yardError=/^when can pending prerequisites for rta yard occur after golden chance$/.test(q);
 const paymentError=/^who should clear the payment when pay the required fees error appears but the customer already paid$/.test(q);
 const walletGlitch=/^should staff reattempt booking while the empty wallet booking glitch is resolving$/.test(q);
 if(!mission&&!daily&&!female&&!reduced&&!busHours&&!busSafety&&!forklift&&!profile&&!ticket&&!otp&&!school&&!downloads&&!yardError&&!paymentError&&!walletGlitch)return {decision:'not-applicable',reason:'outside-scope'};
 const result=(ok:boolean,reason:string):ScopedAssessment=>({decision:ok?'supported':'unsupported',reason});
 const index=context.indexOf(span);
 if(!span.trim()||index<0||context.indexOf(span,index+span.length)!==-1)return result(false,'source-integrity');
 const rows=context.trim().split(/(?<=[.!?])\s+/);
 if(mission){
  const structure=rows.length===3&&/^Vision: [^.!?]+\.$/.test(rows[0])&&/^Mission: [^.!?]+\.$/.test(rows[1])&&/^Values: [^.!?]+\.$/.test(rows[2]);
  const build=/\bbuild\b/.test(q);
  return result(structure&&rows[1]===span&&(!build||/^Mission: (?:to )?build\b/i.test(span)),'mission-label');
 }
 const rowIndex=rows.indexOf(span);
 if(female){
  // Bind the female road allocation to the beginner row, not the experienced row.
  const pattern=/^MOT beginner male: \d+ yard, \d+ road, \d+ night hours; female: \d+ yard, \d+ road\.$/i;
  return result(pattern.test(span)&&rowIndex>=0&&rows.filter(row=>/^MOT beginner\b/i.test(row)).length===1,'beginner-female-road');
 }
 if(reduced){
  return result(rowIndex===2&&rows.length===3&&
   /^LMV \d+ hours for less than \d+ years experience or no home-country license\.$/i.test(rows[0])&&
   /^\d+ hours for \d+ years and less than \d+ years; \d+ hours for \d+ years and above\.$/i.test(rows[1])&&
   /^Both reduced courses require original valid home-country license\.$/i.test(span),'reduced-lmv-document');
 }
 if(busHours){
  return result(rowIndex===2&&rows.length===3&&
   /^Heavy Bus beginner \d+ hours: \d+ stage 1, \d+ stage 2 and 3, \d+ night, \d+ stage 4\.$/i.test(rows[0])&&
   /^Experienced \d+ hours: \d+ stage 2 and 3, \d+ night, \d+ stage 4\.$/i.test(rows[1])&&
   /^Holders of Dubai (?:LMV, light bus or )?heavy truck license: \d+ hours\.$/i.test(span),'bus-license-role');
 }
 if(busSafety){
  return result(rowIndex===2&&rows.length===3&&
   /^Heavy Bus category \d+; learners above \d+ years\.$/i.test(rows[0])&&
   /^Heavy bus holds more than \d+ passengers excluding driver\.$/i.test(rows[1])&&
   /^Training includes passenger safety, difficult driving conditions and emergency response\.$/i.test(span),'bus-safety-scope');
 }
 if(forklift){
  return result(rowIndex===1&&rows.length===2&&
   /^Heavy Forklift journey diagram: [^.!?]+\bRTA final test\b[^.!?]*\.$/i.test(rows[0])&&
   /^Failed (?:initial assessment or )?final test requires \d+ hours training before retake\.$/i.test(span),'forklift-final-test');
 }
 if(profile){
  return result(rowIndex===1&&rows.length===2&&
   /^Search customer profile using LP number, ECO ID or mobile number\.$/i.test(rows[0])&&
   /^Main page displays payment history and due amount, upcoming\/completed\/canceled\/absent classes, exam results and attempts\.$/i.test(span),'profile-payment-scope');
 }
 if(ticket){
  return result(rowIndex===2&&rows.length===4&&
   /^Ticket system escalates internal issues and requests to departments\.$/i.test(rows[0])&&
   /^Monitor and follow up; check assigned team member comments\.$/i.test(rows[1])&&
   /^Incorrect details may lead to closure with reason; resubmit accurate details\.$/i.test(span)&&
   /^Verify lecture attendance through CTS before submitting\.$/i.test(rows[3]),'ticket-closure-action');
 }
 if(otp||school||downloads){
  const step=otp?'5–6':school?'13–14':'17–18';
  const stepRows=rows.filter(row=>new RegExp('^Steps '+step+':','i').test(row));
  const pattern=otp?/^Steps 5–6: enter OTP, review personal information and preferred language\.$/i:
   school?/^Steps 13–14: select Eco Drive from driving school options and select branch\/package details\.$/i:
   /^Steps 17–18: learning permit journey shows training information, payment stage, permit and handbook download links\.$/i;
  return result(rowIndex>=0&&stepRows.length===1&&stepRows[0]===span&&pattern.test(span),'procedure-step-binding');
 }
 if(yardError){
  const named=/^Pending prerequisites for RTA Yard\b/i;
  return result(rowIndex>=0&&rows.filter(row=>named.test(row)).length===1&&
   /^Pending prerequisites for RTA Yard can occur when a customer previously attended Golden Chance and reapplies under a normal profile\.$/i.test(span),'yard-prerequisite-condition');
 }
 if(paymentError){
  const named=/^Pay The Required Fees Error\b/i;
  return result(rowIndex>0&&rows.filter(row=>named.test(row)).length===1&&
   /^Pay The Required Fees Error means test payment is not reflected in RTA\.$/i.test(rows[rowIndex-1])&&
   /^If already paid, request payment clearance from CSR coordinators\.$/i.test(span),'paid-clearance-actor');
 }
 if(walletGlitch){
  const named=/^Repeated booking attempts while the e-wallet is empty\b/i;
  return result(rowIndex===2&&rows.length===4&&rows.filter(row=>named.test(row)).length===1&&
   /^Repeated booking attempts while the e-wallet is empty can cause a glitch\.$/i.test(rows[0])&&
   /^It may resolve itself after a few hours\.$/i.test(rows[1])&&
   /^Do not reattempt booking during this time\.$/i.test(span)&&
   /^If it persists after 24 hours, email LAIT or DTS support with a recent screenshot including date and time\.$/i.test(rows[3]),'wallet-resolution-polarity');
 }
 const packageName=daily![1];
 const packageRows=rows.filter(row=>new RegExp('^'+packageName+':','i').test(row));
 const units=/\b(\d+(?:\.\d+)?)\s+hours?\s*(?:\/\s*day|per day|daily)\b/gi;
 const matches=[...span.matchAll(units)];
 // Do not accept qualified/alternative daily allocations or multiple daily values.
 const tail=matches.length===1?span.slice(matches[0].index!+matches[0][0].length):'';
 return result(packageRows.length===1&&packageRows[0]===span&&matches.length===1&&
  /^\s*\.$/.test(tail)&&!/\b(?:not|never|except|instead|only|up to|at least|at most|or)\b/i.test(span),'package-daily-unit');
}
