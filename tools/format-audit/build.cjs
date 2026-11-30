const fs = require('node:fs');
const path = require('node:path');
const acorn = require('acorn');
const MarkdownIt = require('markdown-it');
const katex = require('katex');
const root = path.resolve(__dirname, '../..');
const output = path.join(root, 'reading');
const htmlEscape = value => String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const mdEscape = value => String(value).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/([\\`*_\[\]])/g, '\\$1');
const permittedProps = new Set(['size','inline','block','value','marker','url','href','__resolutionId','invocationId','title','label','alt','header','name']);

// Read a small, closed set of AST shapes as data. Never evaluate source JavaScript.
function decode(node, bindings) {
  if (!node) return null;
  if (node.type === 'Literal') return node.value;
  if (node.type === 'Identifier') {
    if (node.name === 'undefined') return undefined;
    if (Object.hasOwn(bindings, node.name)) return bindings[node.name];
    throw new Error(`Unsupported data identifier: ${node.name}`);
  }
  if (node.type === 'ArrayExpression') return node.elements.map(item => decode(item, bindings));
  if (node.type === 'MemberExpression') {
    const object = decode(node.object, bindings);
    const key = node.computed ? decode(node.property, bindings) : node.property.name;
    if (['__proto__','prototype','constructor'].includes(key)) throw new Error('Invalid data key');
    return object == null ? undefined : object[key];
  }
  if (node.type === 'ConditionalExpression') return decode(decode(node.test, bindings) ? node.consequent : node.alternate, bindings);
  if (node.type === 'BinaryExpression') {
    const a = decode(node.left, bindings), b = decode(node.right, bindings);
    if (node.operator === '==') return a == b;
    if (node.operator === '===') return a === b;
    if (node.operator === '!=') return a != b;
    if (node.operator === '!==') return a !== b;
  }
  if (node.type === 'ArrowFunctionExpression') {
    const body = node.body.type === 'BlockStatement' ? node.body.body.find(item => item.type === 'ReturnStatement')?.argument : node.body;
    return decode(body, bindings);
  }
  if (node.type === 'CallExpression') {
    if (node.callee.name === '__dilSafe') return decode(node.arguments[0], bindings);
    if (node.callee.type === 'MemberExpression' && node.callee.object.name === '__dil' && node.callee.property.name === 'jsx') {
      const tag = node.arguments[0];
      if (tag.type === 'ArrowFunctionExpression') return decode(tag, bindings);
      const name = tag.type === 'Literal' ? tag.value : tag.type === 'Identifier' ? tag.name : tag.property.name;
      const props = {};
      if (node.arguments[1]?.type === 'ObjectExpression') {
        for (const prop of node.arguments[1].properties) {
          const key = prop.key.name || prop.key.value;
          if (permittedProps.has(key)) props[key] = decode(prop.value, bindings);
        }
      }
      return { tag: name, props, children: node.arguments.slice(2).map(child => decode(child, bindings)).flat(Infinity) };
    }
    if (node.callee.type === 'MemberExpression' && node.callee.property.name === 'map') {
      const values = decode(node.callee.object, bindings), callback = node.arguments[0];
      if (!Array.isArray(values) || callback.type !== 'ArrowFunctionExpression') throw new Error('Unsupported data mapping');
      return values.map(value => decode(callback, {...bindings, [callback.params[0].name]: value}));
    }
  }
  throw new Error(`Unsupported source shape: ${node.type} ${node.operator || ''}`);
}

function chartSVG(chart) {
  if (chart.axes.length !== 1) throw new Error('Review multi-axis chart before export');
  const axis = chart.axes[0], [low, high] = axis.domain;
  const colors = ['#2357a6','#db8231','#39875c'];
  const left = 76, top = 62, width = 734, height = 240;
  const x = index => left + width * (index + 0.5) / chart.data.length;
  const y = value => top + height * (high - value) / (high - low);
  const elements = [`<rect width="900" height="390" fill="white"/>`, `<text x="32" y="28" font-size="19" font-weight="600">${htmlEscape(chart.meta.title)}</text>`];
  for (const tick of axis.ticks) elements.push(`<path d="M${left},${y(tick.value)} H${left+width}" stroke="#e4e8ef"/><text x="${left-10}" y="${y(tick.value)+5}" text-anchor="end">${htmlEscape(tick.label)}</text>`);
  chart.series.forEach((series, index) => {
    const color = colors[index % colors.length];
    elements.push(`<rect x="${left+index*225}" y="42" width="15" height="8" fill="${color}"/><text x="${left+21+index*225}" y="51">${htmlEscape(series.label)}</text>`);
    if (chart.chartType === 'line') {
      elements.push(`<polyline points="${chart.data.map((row,i)=>`${x(i)},${y(row[series.dataKey])}`).join(' ')}" fill="none" stroke="${color}" stroke-width="2.5"/>`);
      chart.data.forEach((row,i)=>elements.push(`<circle cx="${x(i)}" cy="${y(row[series.dataKey])}" r="4" fill="${color}"/>`));
    } else if (chart.chartType === 'bar') {
      const barWidth = width / chart.data.length * 0.64 / chart.series.length;
      chart.data.forEach((row,i)=>elements.push(`<rect x="${x(i)-barWidth*chart.series.length/2+index*barWidth}" y="${y(row[series.dataKey])}" width="${barWidth-3}" height="${y(0)-y(row[series.dataKey])}" fill="${color}"/>`));
    } else throw new Error(`Unsupported chart type: ${chart.chartType}`);
  });
  chart.data.forEach((row,i)=>elements.push(`<text x="${x(i)}" y="${top+height+26}" text-anchor="middle">${htmlEscape(row[chart.xKey])}</text>`));
  elements.push('<text x="32" y="371" fill="#566277" font-size="12">按原会话图表数据转换；数值见随附数据表。论文事实待原文核验。</text>');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="900" height="390" viewBox="0 0 900 390" role="img" aria-label="${htmlEscape(chart.meta.title)}"><style>text{font:14px "Microsoft YaHei",sans-serif;fill:#23314a}</style>${elements.join('')}</svg>`;
}

const css = 'body{margin:0;background:#f3f5f8;color:#202b3d;font:16px/1.8 "Microsoft YaHei",sans-serif}main{max-width:1000px;margin:auto;background:white;padding:36px 48px}h1{font-size:28px;line-height:1.4}h2{font-size:23px;margin-top:2em;border-bottom:1px solid #e5e9f0;padding-bottom:8px}h3{font-size:19px}a{color:#205da8;overflow-wrap:anywhere}table{border-collapse:collapse;display:block;overflow-x:auto;max-width:100%;font-size:14px;margin:20px 0}th,td{padding:9px 12px;border:1px solid #dce2eb;min-width:90px;vertical-align:top}th{background:#eff3f9}blockquote{margin:18px 0;padding:10px 18px;border-left:3px solid #8ba8ce;background:#f4f7fb;color:#41516a}img{max-width:100%;height:auto}.katex-display{overflow-x:auto;overflow-y:hidden;padding:8px 0}.notice{padding:16px 20px;background:#eef4fc;border-radius:8px;font-size:14px}.math-source{font:13px monospace;white-space:pre-wrap}li{margin:5px 0}code{overflow-wrap:anywhere}@media(max-width:700px){main{padding:18px}body{font-size:15px}}';
fs.mkdirSync(output, {recursive:true});
fs.mkdirSync(path.join(output,'assets/katex'), {recursive:true});
const katexDist = path.join(path.dirname(require.resolve('katex/package.json')),'dist');
fs.copyFileSync(path.join(katexDist,'katex.min.css'),path.join(output,'assets/katex/katex.min.css'));
fs.mkdirSync(path.join(output,'assets/katex/fonts'), {recursive:true});
for (const name of fs.readdirSync(path.join(katexDist,'fonts'))) {
  fs.copyFileSync(path.join(katexDist,'fonts',name),path.join(output,'assets/katex/fonts',name));
}

const summaries = [];
for (const id of ['S-0001','S-0002']) {
  const folder = path.join(root,'raw/ai-reviews',id);
  const conversation = JSON.parse(fs.readFileSync(path.join(folder,'conversation.json'),'utf8'));
  const source = JSON.parse(fs.readFileSync(path.join(folder,'source.json'),'utf8'));
  const message = conversation.messages.filter(item=>item.role==='assistant').at(-1), dil = message.source.dil;
  const ast = acorn.parse(dil.code,{ecmaVersion:'latest'});
  const rootCall = ast.body.find(node=>node.type==='ExpressionStatement' && node.expression.callee?.object?.name==='DIL')?.expression;
  if (!rootCall) throw new Error(`Missing render tree: ${id}`);
  const tree = decode(rootCall.arguments[0],{__dilConstants:dil.constants,__dilModelDataBindings:dil.appData?.opGenui?.modelDataBindings||{}});
  const components = dil.appData?.opGenui?.componentResults || {};
  const target = path.join(output,id);
  fs.mkdirSync(path.join(target,'assets'),{recursive:true});
  const audit = {source_id:id,title:source.title,formulas:[],links:[],media:[],charts:[],icons:[],file_citations:[],references:[],inline_format_repairs:[],required_text:[],tag_counts:{},unhandled:[],source_url:source.source_url};
  let titleCount = 0;
  function safeURL(value) { if (typeof value!=='string' || !/^https?:\/\//.test(value)) throw new Error(`Unsupported link: ${value}`); return value; }
  function link(label,url) { audit.links.push({label,url:safeURL(url)}); return `[${mdEscape(label)}](${url.replace(/\(/g,'%28').replace(/\)/g,'%29')})`; }
  function reference(item) {
    const key=JSON.stringify(item);
    let index=audit.references.findIndex(existing=>JSON.stringify(existing)===key);
    if(index<0){index=audit.references.length;audit.references.push(item);}
    if(item.url) audit.links.push({label:item.title,url:safeURL(item.url)});
    return `@@CITE${index+1}@@`;
  }
  function render(node) {
    if (node == null || node === false) return '';
    if (typeof node === 'string' || typeof node === 'number') {
      const text=String(node),plain=text.replace(/\*\*([\s\S]+?)\*\*/g,'$1');
      audit.required_text.push(plain);
      if(plain!==text) audit.inline_format_repairs.push({source:text,action:'render paired Markdown emphasis with delimiter spacing'});
      return text.split(/(\*\*[\s\S]+?\*\*)/).map(part=>part.startsWith('**')&&part.endsWith('**')?' **'+mdEscape(part.slice(2,-2))+'** ':mdEscape(part)).join('');
    }
    if (Array.isArray(node)) return node.map(render).join('');
    const {tag,props:p,children} = node;
    audit.tag_counts[tag]=(audit.tag_counts[tag]||0)+1;
    if (tag==='math') {
      const marker=`@@MATH${audit.formulas.length}@@`;
      audit.formulas.push({marker,latex:p.value,display:!!p.block});
      return p.block ? `\n\n${marker}\n\n` : marker;
    }
    if (tag==='Link' || tag==='Entity') {
      const state=components[p.__resolutionId]?.state||{};
      const label=children.length?children.map(render).join(''):state.value||state.title||p.value||p.url||p.href;
      const url=state.url||p.url||p.href||state.canonical_business_profile?.website_url;
      return url ? link(label,url) : mdEscape(label||'');
    }
    if (tag==='Cite') {
      const items=components[p.__resolutionId]?.state?.items;
      if (!items?.length) throw new Error(`Unresolved citation ${p.__resolutionId}`);
      return items.map(item=>reference({title:item.title||item.source_name||'来源',url:safeURL(item.url)})).join(' ');
    }
    if (tag==='FileCite') {
      const state=components[p.__resolutionId]?.state;
      if (!state) throw new Error('Missing file citation');
      const file=state.file_action_payload||{};
      audit.file_citations.push({file_name:state.file_name,page_start:file.page_range_start,page_end:file.page_range_end});
      return reference({title:`原会话附件：${state.file_name}，第 ${file.page_range_start}${file.page_range_end!==file.page_range_start?'–'+file.page_range_end:''} 页；本地 PDF 待关联`});
    }
    if (tag==='AsyncImage' || tag==='AsyncImageGroup') {
      const images=components[p.__resolutionId]?.state?.images;
      if (!images?.length) throw new Error('Unresolved image component');
      audit.media.push(...images.map(image=>({title:image.title,source_url:image.url,content_url:image.content_url,original_content_url:image.original_content_url||null})));
      return '\n\n> 页面配图来源：'+images.map(image=>link('配图 · '+new URL(image.url).hostname,image.url)).join('；')+'。原图片标题和地址保存在核验记录中；配图与论文图号的对应关系待核验。\n\n';
    }
    if (tag==='__chatgptClientDefinedWidget') {
      const widget=dil.clientDefinedWidgets[p.invocationId];
      const data=message.source.references[widget?.refIndex]?.data?.data;
      if (!data) throw new Error(`Missing widget ${p.invocationId}`);
      if (data.widget_type==='writing_block') return '\n\n'+mdEscape(data.content)+'\n\n';
      if (data.widget_type!=='charts_widget_v2') throw new Error(`Unsupported widget ${data.widget_type}`);
      const chart=data.content, number=audit.charts.length+1, file=`assets/chart-${number}.svg`;
      fs.writeFileSync(path.join(target,file),chartSVG(chart));
      audit.charts.push({title:chart.meta.title,file,source_data:chart});
      const headers=[chart.xKey,...chart.series.map(series=>series.label)];
      const rows=chart.data.map(row=>[row[chart.xKey],...chart.series.map(series=>String(row[series.dataKey])+(series.valueSuffix||''))]);
      return `\n\n![${mdEscape(chart.meta.title)}](${file})\n\n${mdEscape(chart.meta.description||'')}\n\n${table([headers,...rows])}\n\n`;
    }
    if (tag==='table') {
      const rows=children.filter(child=>child?.tag==='table-row').map(row=>row.children.filter(cell=>cell?.tag==='table-cell').map(cell=>cell.children.map(render).join('').trim()));
      return '\n\n'+table(rows)+'\n\n';
    }
    if (tag==='list') return '\n\n'+children.map((child,index)=>(p.marker==='decimal'?`${index+1}. `:'- ')+render(child).trim().replace(/\n/g,'\n  ')).join('\n')+'\n\n';
    const body=children.map(render).join('');
    if (tag==='title') {
      titleCount++;
      if (titleCount===1) return `# ${body}\n\n`;
      if (p.size==='xl' || p.size==='2xl') return `\n\n**${body}**\n\n`;
      return `\n\n${p.size==='md'?'###':'##'} ${body}\n\n`;
    }
    if (tag==='text' || tag==='caption') return p.inline?body:'\n\n'+body+'\n\n';
    if (tag==='bold') return `**${body}**`;
    if (tag==='italic') return `*${body}*`;
    if (tag==='blockquote') return '\n\n'+body.trim().split('\n').map(line=>'> '+line).join('\n')+'\n\n';
    if (tag==='list-item') return body;
    if (tag==='divider') return '\n\n---\n\n';
    if (tag==='icon') {
      const glyph={'arrow-down':'↓','graduation-cap':'🎓','zap':'⚡','check-circle':'✓','alert-circle':'⚠','book-open':'📖'}[p.name];
      if(!glyph) throw new Error(`Unsupported icon: ${p.name}`);
      audit.icons.push({name:p.name,glyph});
      return p.name==='arrow-down'?'\n\n'+glyph+'\n\n':glyph+' ';
    }
    if (['Fragment','box','row','col','grid','grid-item','pressable'].includes(tag)) return body;
    throw new Error(`Unsupported component: ${tag}`);
  }
  function table(rows) {
    const cell=value=>String(value).replace(/\n+/g,' ').replace(/\|/g,'\\|');
    if (!rows.length) throw new Error('Empty source table');
    const row=values=>'| '+values.map(cell).join(' | ')+' |';
    return [row(rows[0]),row(rows[0].map(()=> '---')),...rows.slice(1).map(row)].join('\n');
  }
  const body=render(tree).replace(/\n{3,}/g,'\n\n').trim();
  const note=`> 本地兼容阅读副本｜来源：[ChatGPT 分享页](${source.source_url})。正文按归档结构恢复；交互图表转为静态图和数据表；外部配图保留来源链接。科研事实、配图图源与论文对应关系待核验。\n\n`;
  const marked=body.replace(/^(# [^\n]+\n\n)/,'$1'+note);
  const markdown=marked.replace(/@@MATH(\d+)@@/g,(_,index)=>{const f=audit.formulas[index];return f.display?'$$\n'+f.latex+'\n$$':'$'+f.latex+'$';}).replace(/@@CITE(\d+)@@/g,'[^ref-$1]');
  const referenceMarkdown=audit.references.map((item,index)=>`[^ref-${index+1}]: ${item.url?`[${mdEscape(item.title)}](${item.url})`:mdEscape(item.title)}`).join('\n\n');
  fs.writeFileSync(path.join(target,'review.md'),markdown+'\n\n'+referenceMarkdown+'\n');
  let html=new MarkdownIt({html:false,linkify:false}).render(marked);
  html=html.replace(/@@MATH(\d+)@@/g,(_,index)=>{const f=audit.formulas[index];return katex.renderToString(f.latex,{displayMode:f.display,throwOnError:true,trust:false,strict:'warn'});});
  html=html.replace(/@@CITE(\d+)@@/g,(_,index)=>`<sup><a href="#reference-${index}">[${index}]</a></sup>`);
  html+='<h2>引用来源</h2><ol>'+audit.references.map((item,index)=>`<li id="reference-${index+1}">${item.url?`<a href="${htmlEscape(item.url)}">${htmlEscape(item.title)}</a>`:htmlEscape(item.title)}</li>`).join('')+'</ol>';
  fs.writeFileSync(path.join(target,'review.html'),`<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${htmlEscape(source.title)}</title><link rel="stylesheet" href="../assets/katex/katex.min.css"><style>${css}</style><main>${html}</main></html>`);
  fs.writeFileSync(path.join(target,'audit.json'),JSON.stringify(audit,null,2)+'\n');
  summaries.push({source_id:id,title:source.title,formula_count:audit.formulas.length,chart_count:audit.charts.length,link_count:audit.links.length,media_component_count:audit.media.length,file_citation_count:audit.file_citations.length,table_count:audit.tag_counts.table||0,markdown:`${id}/review.md`,html:`${id}/review.html`});
}
fs.writeFileSync(path.join(output,'index.html'),`<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>精读兼容阅读副本</title><style>${css}</style><main><h1>精读兼容阅读副本</h1><p>2026-11-30｜保留原始归档，按页面结构恢复链接、公式与图表。外部配图使用来源链接；科研事实等待原文核验。</p>${summaries.map(item=>`<h2><a href="${item.html}">${htmlEscape(item.title)}</a></h2><p>${item.formula_count} 处公式 · ${item.chart_count} 张图表 · ${item.table_count} 张原有表格 · <a href="${item.markdown}">Markdown 文件</a></p>`).join('')}</main></html>`);
fs.writeFileSync(path.join(output,'summary.json'),JSON.stringify(summaries,null,2)+'\n');
console.log(JSON.stringify(summaries));
