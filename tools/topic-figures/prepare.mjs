import fs from 'node:fs'
import path from 'node:path'
import { execFileSync } from 'node:child_process'
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('../../', import.meta.url))
const papers = JSON.parse(fs.readFileSync(path.join(root, 'catalog/papers.json'), 'utf8')).papers
const output = path.join(root, 'wiki/topics/assets/T-0001')
const review = path.join(root, 'build/topic-figures')
fs.mkdirSync(output, { recursive: true })
fs.mkdirSync(review, { recursive: true })
const requireQuartz = createRequire(new URL('../quartz-runtime/package.json', import.meta.url))
const sharp = requireQuartz('sharp')
const xml = value => String(value).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' })[c])

// Bounds are PDF points, measured from the upper-left corner of the inspected page.
const crops = [
  { key: 'doublebee', paper_id: 'P-0003', page: 1, figure: 'Fig.1', bounds: [313, 145, 558, 309] },
  { key: 'tan', paper_id: 'P-0002', page: 1, figure: 'Fig.1', bounds: [320, 177, 540, 341] },
  { key: 'capsulebot', paper_id: 'P-0005', page: 1, figure: 'Fig.1', bounds: [325, 180, 536, 341] },
  { key: 'm4', paper_id: 'P-0008', page: 2, figure: 'Fig.1a', bounds: [138, 48, 462, 194] },
  { key: 'architecture', paper_id: 'P-0002', page: 2, figure: 'Fig.2', bounds: [77, 62, 512, 292] },
  { key: 'tracking', paper_id: 'P-0002', page: 6, figure: 'Fig.10', bounds: [301, 224, 550, 405] },
]
const images = {}
for (const crop of crops) {
  const source = papers.find(p => p.paper_id === crop.paper_id).sources.find(s => s.kind === 'local_pdf').path
  const [x0, y0, x1, y1] = crop.bounds
  const pixels = value => String(Math.round(value * 220 / 72))
  const prefix = path.join(review, crop.key)
  execFileSync('pdftoppm', ['-f', String(crop.page), '-singlefile', '-r', '220', '-x', pixels(x0), '-y', pixels(y0), '-W', pixels(x1 - x0), '-H', pixels(y1 - y0), '-png', source, prefix])
  images[crop.key] = 'data:image/png;base64,' + fs.readFileSync(prefix + '.png').toString('base64')
}

const style = '<style>text{font-family:"Microsoft YaHei",Arial,sans-serif;fill:#23314a}.small{font-size:18px;fill:#596675}.label{font-size:23px;font-weight:600}</style>'
const svg = (width, height, label, body) => `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-label="${xml(label)}"><title>${xml(label)}</title>${style}<rect width="100%" height="100%" fill="white"/>${body}</svg>`
const text = (x, y, value, attrs = '') => `<text x="${x}" y="${y}" ${attrs}>${xml(value)}</text>`
const cards = [
  ['doublebee', 'a', 'DoubleBee', '主动轮与双旋翼倾转', '轮驱与旋翼在接触状态下协调', 'Cao et al. · IROS 2023 · PDF p.1, Fig.1'],
  ['tan', 'b', 'TAN 平台', '被动轮与四旋翼', '原图展示地空混合导航场景', 'Zhang et al. · RA-L 2022 · PDF p.1, Fig.1'],
  ['capsulebot', 'c', 'CapsuleBot', '倾转与轮驱功能复用', 'Actuated-wheel-rotor 机构', 'Zheng et al. · RA-L 2025 · PDF p.1, Fig.1'],
  ['m4', 'd', 'M4', '轮、腿与推力器的附肢复用', '照片截取 Fig.1a 的轮行状态', 'Sihite et al. · Nat. Commun. 2023 · p.2, Fig.1a'],
]
let body = text(48, 57, '代表性平台：地面驱动与复用方式', 'font-size="34" font-weight="700"')
body += text(48, 96, '原论文图局部组成的阅读对照；各照片独立缩放。M4 图源采用 CC BY 4.0。', 'class="small"')
cards.forEach(([key, panel, name, category, detail, source], i) => {
  const x = 48 + (i % 2) * 688, y = 132 + Math.floor(i / 2) * 482
  body += `<rect x="${x}" y="${y}" width="656" height="450" rx="12" fill="#f7f9fb" stroke="#d8e1e8"/>`
  body += text(x + 20, y + 39, `(${panel}) ${name}`, 'class="label"')
  body += `<image href="${images[key]}" x="${x + 20}" y="${y + 58}" width="616" height="266" preserveAspectRatio="xMidYMid meet"/>`
  body += text(x + 20, y + 355, category, 'class="label"')
  body += text(x + 20, y + 388, detail, 'font-size="20"')
  body += text(x + 20, y + 425, source, 'font-size="16" fill="#596675"')
})
fs.writeFileSync(path.join(output, 'T-0001-platform-comparison.svg'), svg(1440, 1115, '四种代表性陆空平台的机构对照', body))

function framed(name, key, title, source, width, height) {
  let body = text(40, 54, title, 'font-size="32" font-weight="700"')
  body += `<image href="${images[key]}" x="40" y="88" width="${width - 80}" height="${height - 160}" preserveAspectRatio="xMidYMid meet"/>`
  body += text(40, height - 24, source, 'class="small"')
  fs.writeFileSync(path.join(output, name + '.svg'), svg(width, height, title, body))
}
framed('T-0001-TAN-architecture', 'architecture', 'TAN：感知、规划与控制的并行链路', 'Zhang et al., RA-L 2022 · PDF p.2 / 印刷页 3009 · Fig.2（原图截取）', 1440, 870)
framed('T-0001-TAN-tracking', 'tracking', 'TAN：1.2 m/s 八字轨迹跟踪', 'Zhang et al., RA-L 2022 · PDF p.6 / 印刷页 3013 · Fig.10（原图截取）', 1200, 940)
const original = fs.readFileSync(path.join(root, 'reading/S-0001/assets/chart-2.svg'), 'utf8')
const errorBars = '<g stroke="#2357a6" stroke-width="1.6"><line x1="198.33333333333331" y1="70" x2="198.33333333333331" y2="113.2"/><line x1="191.33333333333331" y1="70" x2="205.33333333333331" y2="70"/><line x1="191.33333333333331" y1="113.2" x2="205.33333333333331" y2="113.2"/><line x1="443" y1="132.8" x2="443" y2="152.8"/><line x1="436" y1="132.8" x2="450" y2="132.8"/><line x1="436" y1="152.8" x2="450" y2="152.8"/><line x1="687.6666666666666" y1="240.4" x2="687.6666666666666" y2="269.2"/><line x1="680.6666666666666" y1="240.4" x2="694.6666666666666" y2="240.4"/><line x1="680.6666666666666" y1="269.2" x2="694.6666666666666" y2="269.2"/></g>'
const valueLabels = '<text x="212" y="83" font-size="13" fill="#23314a">52.6% ± 5.4%</text><text x="456" y="131" font-size="13" fill="#23314a">39.8% ± 2.5%</text><text x="687.6666666666666" y="232" text-anchor="middle" font-size="13" fill="#23314a">11.8% ± 3.6%</text>'
fs.writeFileSync(path.join(output, 'T-0001-energy-tradeoff.svg'), original
  .replace('width="900" height="390" viewBox="0 0 900 390"', 'width="900" height="400" viewBox="0 0 900 400"')
  .replace('<rect width="900" height="390" fill="white"/>', '<rect width="900" height="400" fill="white"/>')
  .replace('<text x="97" y="51">跨越率</text>', '<text x="97" y="51">跨越率（均值 ± 跨检查点 SE）</text>' + errorBars)
  .replace('y="371" fill="#566277"', 'y="380" fill="#566277"')
  .replace('按原会话图表数据转换；数值见随附数据表。论文事实待原文核验。', '据本地 arXiv v2 p.7 §V-C 整理；展示均值与跨检查点标准误（±SE，单次训练，口径见 §V-A）。')
  .replace('</svg>', valueLabels + '<text x="450" y="352" text-anchor="middle">能耗惩罚系数 w<tspan font-size="11" dy="3">E</tspan></text></svg>'))
for (const name of fs.readdirSync(output).filter(n => n.endsWith('.svg'))) {
  await sharp(path.join(output, name)).resize({ width: 1440 }).png().toFile(path.join(review, name.replace('.svg', '-preview.png')))
}
fs.writeFileSync(path.join(review, 'source-positions.json'), JSON.stringify(crops, null, 2) + '\n')
console.log(JSON.stringify({ figures: 4, original_crops: crops.length, output, previews: review }))
