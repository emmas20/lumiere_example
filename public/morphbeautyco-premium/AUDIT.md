# Morph Beauty Co. site audit

Audited: `public/morphbeautyco/index.html`, at 390px and 1440px.
Tools: UI UX Pro Max (style, typography and UX rules), Luke Wroblewski's writing through the Ask LukeW connector, axe, and Lighthouse on a local copy.

## Findings, ranked by impact

| # | Finding on the current site | Change made in the demo |
|---|---|---|
| 1 | "Book now" only jumps to the top of the artist section. On a phone, visitors then scroll through full profiles to reach the right booking link. | Book now opens a chooser with every artist, plus training, one tap from their own booking page. |
| 2 | The phone Book button is 38px tall and sits in the top corner, the hardest spot to reach with one thumb. [LukeW: large-screen phones](https://www.lukew.com/ff/1927) | A bottom bar with Services, Academy and Book now appears once the hero buttons scroll away. |
| 3 | 22 links and buttons on phones are under 44px, including the phone number, email and all "See prices and book" links. [LukeW: touch target sizes](https://www.lukew.com/ff/1085) | Every link and button is at least 44px, and the price links are now full buttons. |
| 4 | The first screen leads with the logo, not the people. The photos start below the buttons. [LukeW: content first](https://www.lukew.com/ff/1430) | The team photo fills the first screen, with the headline and Book button on it, ready for a video. |
| 5 | The menu section labels fail contrast: Natural Stone on Earthy Olive is 2.97:1 and needs 4.5:1. | Labels on olive are Warm Ivory, 5.21:1. |
| 6 | The main content takes 3.6s to show on a phone. The page stays blank until saved edits load, and photos are full-size JPGs. | The page shows right away, with phone-sized WebP copies of the same photos and fonts served from the site. |
| 7 | Reviews are the strongest proof, but they first appear about two thirds of the way down a phone page. | The hero links straight to them, and the best quote now leads the section. |
| 8 | Main sections sit behind a Menu button on phones. Visible options get used more than hidden ones. [LukeW: obvious always wins](https://www.lukew.com/ff/1945) | Services, Academy and Book now stay visible in the bottom bar. |
| 9 | The Academy reads like one more section, although it sells a different thing to a different person. | It has its own large title, educator byline, programme list, student review and one clear next step. |
| 10 | Some patterns look templated: small spaced capitals above headings, three matching boxes, offset blocks behind photos, coloured edges on cards. | All removed. The open-bottom frame from her logo is used once, on the Academy call to action. |
| 11 | Body text is light weight in a muted brown, which looks faint on phones. | Regular weight, in Soft Black or Walnut. |
| 12 | The three studio story paragraphs run together with no space between them. | Paragraph spacing fixed. |
| 13 | Service lists use one row per item, which adds a lot of phone scrolling. | Artist services use two compact columns. |

Forms: the page has none, because booking happens on each artist's own system. LukeW's advice is to [make mobile input faster and easier](https://www.lukew.com/ff/1014), so the demo adds no form.

## Style choice: Editorial Grid / Magazine

UI UX Pro Max lists this style for uneven grids, large photos, pull quotes and bylines. It fits because Morph is about people: three artists, one educator and real client quotes. It also gives the studio, the artists and the Academy their own character without leaving her palette.

The tool's automatic suggestion was "Soft UI" in pink and lavender. That was rejected because it is aimed at software products and ignores her brand. The same tool separately recommends Bodoni Moda with Jost for luxury brands, which is what she already uses.

## Kept the same

- The five brand colours, both fonts, the logo, all eight photos and all contact details
- Every editable text, link, photo and Hide button (109 of them, with the same names), so saved edits carry over

## Wording that changed

- Removed labels that repeated their headings: "Our Artists", "Services", "Kind words", "Education", "Visit", and the "Morph" and "Artists" box captions
- The hero button "Meet our artists" is now "Book with an artist", and the intro link "Book with an artist" is now "Meet our artists"
- Added: "Read our Google reviews" and the chooser's "Who would you like to see?"

## Good to know

- **The demo and the live site share the same saved content.** Saving an edit from the demo changes the live site too.
- The demo doesn't hide the page while saved edits load, so an edited line may briefly show its original wording.
- The demo is set to `noindex`. Lighthouse marks SEO down for that on purpose.
- The photos are about 1,090px wide. The hero would look sharper on large screens with a wide original from the photographer.

## Lighthouse (local copy)

| | Performance | Accessibility | Best practices | SEO |
|---|---|---|---|---|
| Current, phone | 90 | 96 | 96 | 100 |
| Demo, phone | 100 | 100 | 96 | 63 with `noindex`, 100 without |
| Current, desktop | 100 | 96 | 96 | 100 |
| Demo, desktop | 100 | 100 | 96 | 63 with `noindex`, 100 without |

The one best-practices deduction, on both sites, is a console error because the test machine's network blocks the saved-edits service.
