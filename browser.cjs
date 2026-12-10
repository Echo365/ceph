const {chromium}=require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const fs=require('node:fs/promises');
const path=require('node:path');
const assert=require('node:assert/strict');
const t=Date.UTC(2026,0,1,12)/1000;
const step=14;
const cases={
  single:{READLATENCY:[[t,'4']], WRITELATENCY:[]},
  gap:{READLATENCY:[[t,'4'],[t+step,'6'],[t+6*step,'3'],[t+7*step,'5']],WRITELATENCY:[[t+3*step,'2']]},
  empty:{READLATENCY:[],WRITELATENCY:[]}
};
(async()=>{
  const browser=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});
  try{
    const result={};
    for(const [name,latency] of Object.entries(cases)){
      const response={...latency, READIOPS:[[t,'1']], WRITEIOPS:[[t,'2']],READCLIENTTHROUGHPUT:[[t,'128']], WRITECLIENTTHROUGHPUT:[[t,'256']]};
      const page=await browser.newPage({viewport:{width:1650,height:800},timezoneId:'UTC',locale:'en-US',deviceScaleFactor:1});
      page.on('pageerror',e=>console.error(e.message));
      await page.addInitScript(data=>{window.reviewResponse=data},response);
      await page.goto(process.argv[2]);
      // The isolated card has no application shell to provide its surface color.
      await page.addStyleTag({content:'.performance-card-latency-chart { background-color: white !important; }'});
      const card=page.locator('.performance-card-latency-chart');
      if(name!=='empty')await card.locator('path.line').first().waitFor({state:'attached'});
      else await card.getByText('No latency samples for the selected time range.').waitFor();
      await page.evaluate(()=>document.fonts.ready);await page.waitForTimeout(750);
      const lines=await card.locator('path.line').evaluateAll(es=>es.map(e=>({values:e.getAttribute('aria-label'),d:e.getAttribute('d')})));
      const points=await card.locator('circle').evaluateAll(es=>es.filter(e=>e.getBBox().width>0&&getComputedStyle(e).visibility!=='hidden' && +getComputedStyle(e).opacity>0).map(e=>({class:e.getAttribute('class'),label:e.getAttribute('aria-label'),x:e.getAttribute('cx'),y:e.getAttribute('cy')})));
      await card.screenshot({path:path.join(__dirname,process.argv[3]+'-'+name+'.png')});
      result[name]={step,response,lines,points};await page.close();
    }
    await fs.writeFile(path.join(__dirname,process.argv[3]+'.json'),JSON.stringify(result,null,2)+'\n');
    console.log(JSON.stringify(result,null,1));
    if(process.argv[3]==='after'){
      assert.equal(result.single.points.length,1);
      assert.equal(result.gap.points.length,5);
      assert.equal((result.gap.lines.find(l=>l.values.startsWith('4')).d.match(/M/g)||[]).length,2);
      assert.equal(result.empty.lines.length,0);
    }
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
