// One-off extraction of the two saved public share pages. Never execute page scripts.
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '../..');

function saveUnchanged(file, text) {
  if (fs.existsSync(file)) {
    if (fs.readFileSync(file, 'utf8') !== text) {
      throw new Error(`Existing archive differs: ${file}`);
    }
    return;
  }
  fs.writeFileSync(file, text, { encoding: 'utf8', flag: 'wx' });
}

for (const id of ['S-0001', 'S-0002']) {
  const folder = path.join(root, 'raw', 'ai-reviews', id);
  const htmlFile = path.join(folder, 'share-page.html');
  const html = fs.readFileSync(htmlFile, 'utf8');
  const embedded = html.match(/<script id="__WEB_MOBILE_DATA__" type="application\/json">([\s\S]*?)<\/script>/);
  if (!embedded) throw new Error(`Embedded conversation JSON missing: ${id}`);
  const page = JSON.parse(embedded[1]);
  const conversation = page.conversation;
  if (!conversation || !Array.isArray(conversation.messages)) {
    throw new Error(`Conversation messages missing: ${id}`);
  }
  const assistants = conversation.messages.filter(message => message.role === 'assistant');
  if (!assistants.length || assistants.some(message => typeof message.content !== 'string')) {
    throw new Error(`Assistant text missing or unsupported: ${id}`);
  }
  saveUnchanged(path.join(folder, 'conversation.json'), JSON.stringify(conversation, null, 2) + '\n');
  const texts = [];
  for (const [index, message] of assistants.entries()) {
    const file = `assistant-${String(index + 1).padStart(2, '0')}.md`;
    saveUnchanged(path.join(folder, file), message.content);
    const fallback = message.source?.dil?.fallbackMarkdown;
    let fallbackFile = null;
    if (typeof fallback === 'string' && fallback !== message.content) {
      fallbackFile = file.replace('.md', '.fallback.md');
      saveUnchanged(path.join(folder, fallbackFile), fallback);
    }
    texts.push({ file, message_id: message.id, characters: message.content.length, fallback_file: fallbackFile });
  }
  const metadata = {
    source_id: id,
    source_url: `https://chatgpt.com${page.canonicalPath}`,
    title: conversation.title,
    captured_at: fs.statSync(htmlFile).mtime.toISOString(),
    source_model: 'ChatGPT',
    model_version: null,
    original_generation_date: null,
    primary_review_file: texts.at(-1).file,
    assistant_messages: texts,
    text_origin: 'conversation.messages[].content; rich replies may use fallback Markdown',
    rich_source_file: 'conversation.json',
    format_status: 'needs_visual_fidelity_check',
    verification: 'needs_fulltext_check',
    review_locked: true,
    publish_web: false,
    publish_feishu: false,
  };
  saveUnchanged(path.join(folder, 'source.json'), JSON.stringify(metadata, null, 2) + '\n');
  console.log(JSON.stringify({ id, title: metadata.title, texts, exact_extraction: true }));
}
