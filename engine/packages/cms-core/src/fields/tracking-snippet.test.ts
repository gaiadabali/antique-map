/** The tracking snippets (`./tracking-snippet`): vendors' script and fallback tags, nothing else. */
import { describe, expect, it } from 'vitest'

import { joinSnippets, readTrackingSnippet, trackingSnippet } from './tracking-snippet'

const GTM_HEAD = `<!-- Google Tag Manager -->
<script>(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':
new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],
j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src=
'https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);
})(window,document,'script','dataLayer','GTM-ABC1234');</script>
<!-- End Google Tag Manager -->`

const GTM_BODY = `<!-- Google Tag Manager (noscript) -->
<noscript><iframe src="https://www.googletagmanager.com/ns.html?id=GTM-ABC1234"
height="0" width="0" style="display:none;visibility:hidden"></iframe></noscript>
<!-- End Google Tag Manager (noscript) -->`

const GTAG = `<script async src="https://www.googletagmanager.com/gtag/js?id=G-ABC123"></script>
<script>
  window.dataLayer = window.dataLayer || [];
  function gtag(){dataLayer.push(arguments);}
  gtag('js', new Date());
  gtag('config', 'G-ABC123');
</script>`

const META = `<script>
!function(f,b,e,v,n,t,s){}(window, document,'script','https://connect.facebook.net/en_US/fbevents.js');
fbq('init', '123456789012345');
fbq('track', 'PageView');
</script>
<noscript><img height="1" width="1" style="display:none"
src="https://www.facebook.com/tr?id=123456789012345&amp;ev=PageView&amp;noscript=1"
/></noscript>`

describe('readTrackingSnippet', () => {
  it('reads the vendors’ own snippets as pasted', () => {
    const head = trackingSnippet(`${GTM_HEAD}\n${GTAG}\n${META}`)
    expect(head.scripts).toHaveLength(4)
    expect(head.scripts[0]?.code).toContain("'GTM-ABC1234'")
    expect(head.scripts[1]).toEqual({
      src: 'https://www.googletagmanager.com/gtag/js?id=G-ABC123',
      code: null,
      attributes: { async: '' },
    })
    expect(head.noscripts).toEqual([
      '<img height="1" width="1" style="display:none" src="https://www.facebook.com/tr?id=123456789012345&amp;ev=PageView&amp;noscript=1">',
    ])
    expect(trackingSnippet(GTM_BODY)).toEqual({
      scripts: [],
      noscripts: [
        '<iframe src="https://www.googletagmanager.com/ns.html?id=GTM-ABC1234" height="0" width="0" style="display:none;visibility:hidden"></iframe>',
      ],
    })
  })

  it('takes nothing as no snippet', () => {
    for (const empty of ['', '   \n', null, undefined, '<!-- only a note -->']) {
      expect(readTrackingSnippet(empty)).toEqual({
        ok: true,
        snippet: { scripts: [], noscripts: [] },
      })
    }
  })

  it('refuses anything that is not a script or its fallback, with the reason', () => {
    const refused: [string, RegExp][] = [
      ['<img src="https://x.example/p.gif" onerror="alert(1)">', /not <img>/],
      ['<script src="http://x.example/a.js"></script>', /https/],
      ['<script src="javascript:alert(1)"></script>', /https/],
      ['<script onload="alert(1)" src="https://x.example/a.js"></script>', /event handler/],
      ['<script nonce="abc">x()</script>', /"nonce"/],
      ['<script type="text/plain">x</script>', /not a script/],
      ['<script src="https://x.example/a.js">x()</script>', /not both/],
      ['<script></script>', /neither/],
      ['<script>x()', /not closed/],
      ['<noscript><div>hi</div></noscript>', /only <img> and <iframe>/],
      ['<noscript><img src="https://x.example/p" onload="x()"></noscript>', /event handler/],
      ['<noscript><iframe src="javascript:alert(1)"></iframe></noscript>', /https/],
      ['<noscript><iframe src="https://x.example/f">text</iframe></noscript>', /empty and closed/],
      ['hello <script>x()</script>', /text outside/],
      ['<style>body{}</style>', /not <style>/],
      ['x'.repeat(20_001), /at most/],
    ]
    for (const [snippet, reason] of refused) {
      const reading = readTrackingSnippet(snippet)
      expect(reading.ok, snippet.slice(0, 60)).toBe(false)
      if (!reading.ok) expect(reading.reason, snippet.slice(0, 60)).toMatch(reason)
      expect(trackingSnippet(snippet).scripts).toEqual([])
    }
  })

  it('writes a fallback’s attributes escaped, never as pasted', () => {
    const { noscripts } = trackingSnippet(
      `<noscript><img src="https://x.example/p?a=1&b=2" alt='a"b<c'></noscript>`,
    )
    expect(noscripts).toEqual(['<img src="https://x.example/p?a=1&amp;b=2" alt="a&quot;b&lt;c">'])
    // A `>` inside a value is not read as one: the snippet is refused, never cut short.
    expect(
      readTrackingSnippet(
        `<noscript><img src="https://x.example/p" alt='"><script>x()</script>'></noscript>`,
      ).ok,
    ).toBe(false)
  })

  it('joins the head’s and the body’s, in order', () => {
    const joined = joinSnippets(trackingSnippet(GTM_HEAD), trackingSnippet(GTM_BODY))
    expect(joined.scripts).toHaveLength(1)
    expect(joined.noscripts).toHaveLength(1)
  })
})
