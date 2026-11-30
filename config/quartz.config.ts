import { QuartzConfig } from './quartz/cfg'
import * as Plugin from './quartz/plugins'

const math = Plugin.Latex({ renderEngine: 'katex' })
math.externalResources = () => ({ css: [{ content: './assets/katex/katex.min.css' }] })

// Copied into the pinned Quartz runtime by tools/g1/prepare.mjs.
const config: QuartzConfig = {
  configuration: {
    pageTitle: '科研型 LLM Wiki',
    enableSPA: true,
    enablePopovers: true,
    analytics: null,
    locale: 'zh-CN',
    ignorePatterns: ['raw', 'private'],
    defaultDateType: 'modified',
    theme: {
      fontOrigin: 'local',
      cdnCaching: false,
      typography: { header: 'Microsoft YaHei', body: 'Microsoft YaHei', code: 'Consolas' },
      colors: {
        lightMode: { light: '#faf8f8', lightgray: '#e5e5e5', gray: '#b8b8b8', darkgray: '#4e4e4e', dark: '#2b2b2b', secondary: '#284b63', tertiary: '#527d81', highlight: 'rgba(143,159,169,0.15)', textHighlight: '#fff23688' },
        darkMode: { light: '#161618', lightgray: '#393639', gray: '#646464', darkgray: '#d4d4d4', dark: '#ebebec', secondary: '#7b97aa', tertiary: '#84a59d', highlight: 'rgba(143,159,169,0.15)', textHighlight: '#b3aa0288' },
      },
    },
  },
  plugins: {
    transformers: [Plugin.FrontMatter(), Plugin.CreatedModifiedDate({ priority: ['frontmatter', 'filesystem'] }), Plugin.SyntaxHighlighting(), Plugin.ObsidianFlavoredMarkdown({ enableInHtmlEmbed: false }), Plugin.GitHubFlavoredMarkdown(), Plugin.TableOfContents(), Plugin.CrawlLinks({ markdownLinkResolution: 'shortest' }), Plugin.Description(), math],
    filters: [Plugin.RemoveDrafts()],
    emitters: [Plugin.AliasRedirects(), Plugin.ComponentResources(), Plugin.ContentPage(), Plugin.FolderPage(), Plugin.TagPage(), Plugin.ContentIndex({ enableSiteMap: false, enableRSS: false }), Plugin.Assets(), Plugin.Static(), Plugin.Favicon(), Plugin.NotFoundPage()],
  },
}
export default config
