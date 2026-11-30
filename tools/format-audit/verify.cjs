const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const {pathToFileURL} = require('node:url');
const acorn = require('acorn');
const {chromium} = require(process.argv[2]);
const root = path.resolve(__dirname, '../..');
const normalize = value => value.normalize('NFKC').replace(/\s+/g,'');

async function main() {
  const browser = await chromium.launch({headless:true,executablePath:'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'});
  const context = await browser.newContext({viewport:{width:1280,height:900},deviceScaleFactor:1,javaScriptEnabled:false});
  await context.route('https://**/*',route=>route.abort());
  const screenshots = path.join(root,'logs/format-audit/screenshots');
  fs.mkdirSync(screenshots,{recursive:true});
  const reports=[];
  try {
    for (const id of ['S-0001','S-0002']) {
      const sourceFolder=path.join(root,'raw/ai-reviews',id);
      const conversation=JSON.parse(fs.readFileSync(path.join(sourceFolder,'conversation.json'),'utf8'));
      const htmlSource=fs.readFileSync(path.join(sourceFolder,'share-page.html'),'utf8');
      const embedded=JSON.parse(htmlSource.match(/<script id="__WEB_MOBILE_DATA__" type="application\/json">([\s\S]*?)<\/script>/)[1]).conversation;
      assert.deepEqual(conversation,embedded);
      const sourceMetadata=JSON.parse(fs.readFileSync(path.join(sourceFolder,'source.json'),'utf8'));
      for(const record of sourceMetadata.assistant_messages){
        assert.equal(fs.readFileSync(path.join(sourceFolder,record.file),'utf8'),conversation.messages.find(message=>message.id===record.message_id).content);
      }
      const message=conversation.messages.filter(item=>item.role==='assistant').at(-1);
      const audit=JSON.parse(fs.readFileSync(path.join(root,'reading',id,'audit.json'),'utf8'));
      const formulaSource=[],sourceIcons=[];
      const ast=acorn.parse(message.source.dil.code,{ecmaVersion:'latest'});
      function walk(node){
        if(!node||typeof node!=='object')return;
        if(node.type==='CallExpression'&&node.callee.object?.name==='__dil'&&node.callee.property?.name==='jsx'&&node.arguments[0]?.value==='icon') {
          sourceIcons.push(node.arguments[1].properties.find(item=>(item.key.name||item.key.value)==='name').value.value);
        }
        if(node.type==='CallExpression'&&node.callee.object?.name==='__dil'&&node.callee.property?.name==='jsx'&&node.arguments[0]?.value==='math'){
          const prop=node.arguments[1]?.properties?.find(item=>(item.key.name||item.key.value)==='value');
          if(prop?.value.type==='MemberExpression'&&prop.value.object.name==='__dilConstants') {
            const block=node.arguments[1].properties.find(item=>(item.key.name||item.key.value)==='block');
            formulaSource.push({latex:message.source.dil.constants[prop.value.property.value],display:!!block?.value.value});
          }
        }
        for(const value of Object.values(node)){if(Array.isArray(value))value.forEach(walk);else if(value&&typeof value==='object')walk(value);}
      }
      walk(ast);
      assert.deepEqual(audit.formulas.map(({latex,display})=>({latex,display})),formulaSource);
      assert.deepEqual(audit.icons.map(item=>item.name),sourceIcons);
      const charts=message.source.references.filter(ref=>ref.data?.data?.widget_type==='charts_widget_v2').map(ref=>ref.data.data.content);
      assert.deepEqual(audit.charts.map(item=>item.source_data),charts);
      const markdown=fs.readFileSync(path.join(root,'reading',id,'review.md'),'utf8');
      assert(!/[\uE000-\uF8FF]/.test(markdown),'unresolved component markers');
      assert(!/@@(?:MATH|CITE)\d+@@/.test(markdown),'unresolved conversion markers');
      const page=await context.newPage();
      const errors=[];
      page.on('pageerror',error=>errors.push(error.message));
      await page.goto(pathToFileURL(path.join(root,'reading',id,'review.html')).href);
      await page.evaluate(()=>document.fonts.ready);
      const rendered=await page.evaluate(()=>({text:document.querySelector('main').textContent,h1:document.querySelectorAll('h1').length,math:Array.from(document.querySelectorAll('annotation[encoding="application/x-tex"]'),node=>({latex:node.textContent,display:!!node.closest('.katex-display')})),tables:document.querySelectorAll('table').length,images:Array.from(document.images,image=>({src:image.getAttribute('src'),complete:image.complete,width:image.naturalWidth})),pageWidth:document.documentElement.scrollWidth,viewport:innerWidth}));
      assert.deepEqual(rendered.math,formulaSource);
      assert.equal(rendered.h1,1);
      assert.equal(rendered.tables,(audit.tag_counts.table||0)+charts.length);
      assert.equal(rendered.images.length,charts.length);
      assert(rendered.images.every(image=>image.complete&&image.width>0));
      assert(rendered.pageWidth<=rendered.viewport);
      const missingText=audit.required_text.filter(value=>value.trim()&&!normalize(rendered.text).includes(normalize(value)));
      assert.deepEqual(missingText,[],`Missing source text in ${id}`);
      for(const icon of audit.icons) assert(rendered.text.includes(icon.glyph),'Missing source icon or arrow');
      const writingBlocks=message.source.references.filter(ref=>ref.data?.data?.widget_type==='writing_block').map(ref=>ref.data.data.content);
      assert(writingBlocks.every(text=>normalize(rendered.text).includes(normalize(text))),'Missing writing block');
      assert.deepEqual(errors,[]);
      await page.screenshot({path:path.join(screenshots,id+'-top.png')});
      await page.locator('.katex-display').first().scrollIntoViewIfNeeded();
      await page.screenshot({path:path.join(screenshots,id+'-math.png')});
      await page.locator('img').first().scrollIntoViewIfNeeded();
      await page.screenshot({path:path.join(screenshots,id+'-chart.png')});
      reports.push({source_id:id,raw_archive_matches_page:true,source_text_leaf_count:audit.required_text.length,missing_text:missingText,formula_count:formulaSource.length,formula_latex_exact:true,formula_display_mode_exact:true,original_table_count:audit.tag_counts.table||0,static_chart_count:charts.length,chart_data_exact:true,writing_block_count:writingBlocks.length,writing_block_text_exact:true,images_loaded:true,single_h1:true,page_horizontal_overflow:false,media_handling:'external images retained as attributed source links',file_citations_preserved:audit.file_citations.length,visual_review:'screenshots_generated'});
      await page.close();
    }
  } finally { await browser.close(); }
  fs.writeFileSync(path.join(root,'logs/format-audit/verification.json'),JSON.stringify({date:'2026-11-30',reports},null,2)+'\n');
  console.log(JSON.stringify(reports));
}
main().catch(error=>{console.error(error);process.exitCode=1;});
