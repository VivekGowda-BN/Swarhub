export const site = 'https://swarhub.vercel.app'
const image = `${site}/art/swarhub-home.png`
const pages = {
  '/': {
    title: 'SwarHub – Git for Music | Record & Version Your Songs',
    description: 'SwarHub is an online music recorder with Git-style version control. Record song ideas, branch alternate takes and hear how your songs evolve.',
  },
  '/capture': {
    title: 'Online Audio Recorder, BPM & Key Finder | SwarHub',
    description: 'Record a take or upload a WAV, MP3 or FLAC file. Estimate tempo and musical key, check audio levels and listen to a suggested highlight in your browser.',
  },
  '/opportunities': {
    title: 'Music Gigs, Band Openings & Auditions in India | SwarHub',
    description: 'Find gigs, jam sessions, band openings, collaborations and music video auditions across India. Check the original listings and apply directly.',
  },
}
export const publicPaths = Object.keys(pages)
const privateTitles = {
  '/dashboard': 'Dashboard', '/profile': 'Artist profile', '/feed': 'Feed',
  '/login': 'Log in', '/signup': 'Sign up', '/forgot-password': 'Forgot password',
  '/reset-password': 'Reset password',
}

function structuredData(path, page) {
  const website = { '@type': 'WebSite', '@id': `${site}/#website`, url: `${site}/`, name: 'SwarHub', inLanguage: 'en' }
  const current = {
    '@type': path === '/opportunities' ? 'CollectionPage' : 'WebPage',
    url: site + path, name: page.title, description: page.description,
    isPartOf: { '@id': website['@id'] }, inLanguage: 'en',
  }
  const graph = [website, current]
  if (path === '/') {
    const app = {
      '@type': 'WebApplication', '@id': `${site}/#app`, name: 'SwarHub',
      url: `${site}/`, description: page.description, applicationCategory: 'MultimediaApplication',
      operatingSystem: 'Any', browserRequirements: 'Requires JavaScript',
      image, logo: `${site}/art/swarhub-mark.png`, sameAs: 'https://github.com/VivekGowda-BN/Swarhub',
      keywords: ['GitMusic', 'music version control', 'online audio recording'],
      featureList: ['Record and upload audio', 'Branch and compare takes', 'Estimate tempo and musical key'],
    }
    current.mainEntity = { '@id': app['@id'] }
    graph.push(app)
  }
  return JSON.stringify({ '@context': 'https://schema.org', '@graph': graph }).replaceAll('<', '\\u003c')
}

// Only fixed editorial text goes into the head. Never include query strings,
// recording titles, session data or other user-provided values.
const escape = value => value.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;')
export function headHtml(pathname) {
  const route = pathname.replace(/\/+$/, '') || '/'
  const path = route === '/home' ? '/' : route
  if (!publicPaths.includes(path)) {
    return `<title data-seo>${privateTitles[path] || 'Artist access'} | SwarHub</title>
    <meta data-seo name="robots" content="noindex, follow">`
  }
  const page = pages[path]
  const title = escape(page.title)
  const description = escape(page.description)
  const url = site + path
  return `<title data-seo>${title}</title>
    <meta data-seo name="description" content="${description}">
    <meta data-seo name="robots" content="index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1">
    <link data-seo rel="canonical" href="${url}">
    <meta data-seo property="og:type" content="website">
    <meta data-seo property="og:site_name" content="SwarHub">
    <meta data-seo property="og:title" content="${title}">
    <meta data-seo property="og:description" content="${description}">
    <meta data-seo property="og:url" content="${url}">
    <meta data-seo property="og:image" content="${image}">
    <meta data-seo property="og:image:alt" content="SwarHub music workspace with its cassette player and recording tools">
    <meta data-seo name="twitter:card" content="summary_large_image">
    <meta data-seo name="twitter:title" content="${title}">
    <meta data-seo name="twitter:description" content="${description}">
    <meta data-seo name="twitter:image" content="${image}">
    <script data-seo type="application/ld+json">${structuredData(path, page)}</script>`
}

export function updateHead(pathname) {
  document.head.querySelectorAll('[data-seo]').forEach(element => element.remove())
  document.head.insertAdjacentHTML('beforeend', headHtml(pathname))
}
