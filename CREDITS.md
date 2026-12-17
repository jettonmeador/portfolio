# Credits

The typefaces, code, data, sources and services the 9 Tideline builds and this site use, with their licences. Generated from `credits.json` by `scripts/build.cjs`: edit that file, not this one. The same list is on the site at https://portfolio.vibecodingforeducators.com/credits.html. Last checked 17 December 2026.

## Typefaces

Every build, and this site, sets headings in Fraunces and text in Inter. Both are free under the SIL Open Font License 1.1. The water cycle lesson, the food safety app, the plant cell, Spot the Phish and this site host the font files themselves; the other builds load them from Google Fonts.

- **[Fraunces](https://github.com/undercasetype/Fraunces)**. Undercase Type. Copyright The Fraunces Project Authors. Headings, quiz questions and numbers.
  Licence: [SIL Open Font License 1.1](fonts/OFL-Fraunces.txt). Used in: this site, [Tideline brand kit](https://portfolio.vibecodingforeducators.com/work/brand-kit.html), [The journey of a water droplet](https://portfolio.vibecodingforeducators.com/work/water-journey.html), [Two centuries of learning to read](https://portfolio.vibecodingforeducators.com/work/literacy-story.html), [Hot & Cold: Food Safety Coach](https://portfolio.vibecodingforeducators.com/work/food-safety-coach.html), [The Halden conversation](https://portfolio.vibecodingforeducators.com/work/feedback-sim.html), [Inside a plant cell](https://portfolio.vibecodingforeducators.com/work/plant-cell-3d.html), [Tidepool Catch](https://portfolio.vibecodingforeducators.com/work/tidepool-catch.html), [Spot the Phish](https://portfolio.vibecodingforeducators.com/work/spot-the-phish.html), [Study Buddy: The Dust Bowl](https://portfolio.vibecodingforeducators.com/work/study-buddy.html).
- **[Inter](https://github.com/rsms/inter)**. Copyright The Inter Project Authors. Body text, labels and buttons.
  Licence: [SIL Open Font License 1.1](fonts/OFL-Inter.txt). Used in: this site, [Tideline brand kit](https://portfolio.vibecodingforeducators.com/work/brand-kit.html), [The journey of a water droplet](https://portfolio.vibecodingforeducators.com/work/water-journey.html), [Two centuries of learning to read](https://portfolio.vibecodingforeducators.com/work/literacy-story.html), [Hot & Cold: Food Safety Coach](https://portfolio.vibecodingforeducators.com/work/food-safety-coach.html), [The Halden conversation](https://portfolio.vibecodingforeducators.com/work/feedback-sim.html), [Inside a plant cell](https://portfolio.vibecodingforeducators.com/work/plant-cell-3d.html), [Tidepool Catch](https://portfolio.vibecodingforeducators.com/work/tidepool-catch.html), [Spot the Phish](https://portfolio.vibecodingforeducators.com/work/spot-the-phish.html), [Study Buddy: The Dust Bowl](https://portfolio.vibecodingforeducators.com/work/study-buddy.html).

## Code from other people

Only 3 builds include someone else’s code. The rest are plain HTML, CSS and JavaScript written for the studio.

- **[three.js 0.187.0](https://github.com/mrdoob/three.js)**. The three.js authors. Draws the 3D cell. Bundled into `dist/scene3d.js`, which loads only on devices that can show WebGL.
  Licence: [MIT](https://github.com/mrdoob/three.js/blob/dev/LICENSE). Used in: [Inside a plant cell](https://portfolio.vibecodingforeducators.com/work/plant-cell-3d.html).
- **[scorm-again 3.7.2](https://github.com/jcputney/scorm-again)**. The scorm-again project. An independent SCORM 1.2 runtime, used as a second opinion in the test harness. Kept in `vendor/` for testing only: it isn’t in the package learners get.
  Licence: [MIT](https://github.com/jettonmeador/spot-the-phish/blob/main/vendor/scorm-again/LICENSE). Used in: [Spot the Phish](https://portfolio.vibecodingforeducators.com/work/spot-the-phish.html).
- **[Anthropic TypeScript SDK](https://github.com/anthropics/anthropic-sdk-typescript)**. Anthropic. The Worker’s connection to Claude. It runs on Cloudflare, never in the student’s browser.
  Licence: [Apache 2.0](https://github.com/anthropics/anthropic-sdk-typescript/blob/main/LICENSE). Used in: [Study Buddy: The Dust Bowl](https://portfolio.vibecodingforeducators.com/work/study-buddy.html).

## Data, standards and sources

Where a build teaches facts, these are the sources behind them. Each build’s repo has the detail.

- **[Our World in Data: Literacy rate](https://ourworldindata.org/grapher/cross-country-literacy-rates)**. Our World in Data, from UNESCO (1957) and other sources, with major processing by Our World in Data. Dataset updated 12 May 2026. Every number in the story. The download is kept unchanged in the repo, and `data/README.md` describes it.
  Licence: [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Used in: [Two centuries of learning to read](https://portfolio.vibecodingforeducators.com/work/literacy-story.html). Details: https://github.com/jettonmeador/literacy-story/blob/main/data/README.md
- **[FDA Food Code 2022](https://www.fda.gov/food/fda-food-code/food-code-2022)**. US Food and Drug Administration. Every temperature and time rule, with its section and a quote in `CONTENT.md`.
  Licence: US federal government publication. Used in: [Hot & Cold: Food Safety Coach](https://portfolio.vibecodingforeducators.com/work/food-safety-coach.html). Details: https://github.com/jettonmeador/food-safety-coach/blob/main/CONTENT.md
- **[OpenStax Biology 2e, sections 4.3 and 4.4](https://openstax.org/books/biology-2e/pages/4-3-eukaryotic-cells)**. OpenStax, Rice University. The science each part card is checked against, with Driouich et al. (2012) for the plant Golgi and BioNumbers entry 108542 for vacuole size.
  Licence: Cited as a source; no text reused. Used in: [Inside a plant cell](https://portfolio.vibecodingforeducators.com/work/plant-cell-3d.html). Details: https://github.com/jettonmeador/plant-cell-3d/blob/main/README.md
- **12 sources on the Dust Bowl**. 2 histories of the Dust Bowl, PBS American Experience and its companion sites, the National Weather Service, the USDA, the Oklahoma Historical Society and the Library of Congress. The reading was written for the studio, and every fact in it was checked against these. `SOURCES.md` lists them fact by fact, and where they disagree.
  Licence: Cited as sources; no text reused. Used in: [Study Buddy: The Dust Bowl](https://portfolio.vibecodingforeducators.com/work/study-buddy.html). Details: https://github.com/jettonmeador/study-buddy/blob/main/SOURCES.md
- **IMS and ADL SCORM 1.2 schemas**. IMS Global Learning Consortium (content packaging and metadata schemas, copyright 2001) and ADL. The schema files an LMS expects beside the manifest. They ship in the package, and the build checks the manifest against them.
  Licence: Distributed with the SCORM 1.2 standard. Used in: [Spot the Phish](https://portfolio.vibecodingforeducators.com/work/spot-the-phish.html). Details: https://github.com/jettonmeador/spot-the-phish/tree/main/schemas
- **Learning standards**. NGSS (MS-ESS2-4, MS-LS1-2) and the Common Core maths standards (4.NF.A.1, 4.NF.A.2, 4.NF.B.3). Named in the teacher guides so teachers can see where a build fits. Referenced, not reproduced.
  Licence: Referenced only. Used in: [The journey of a water droplet](https://portfolio.vibecodingforeducators.com/work/water-journey.html), [Inside a plant cell](https://portfolio.vibecodingforeducators.com/work/plant-cell-3d.html), [Tidepool Catch](https://portfolio.vibecodingforeducators.com/work/tidepool-catch.html).

## Services

One build talks to an outside service while it runs.

- **[Claude (claude-haiku-5-5) and Cloudflare Workers](https://www.anthropic.com/claude)**. Anthropic, and Cloudflare. The live tutor. A Cloudflare Worker holds the API key and the budget; if it can’t be reached, the page switches to Demo mode, which uses practice replies written ahead of time.
  Licence: Used under each provider's terms. Used in: [Study Buddy: The Dust Bowl](https://portfolio.vibecodingforeducators.com/work/study-buddy.html).

## Illustrations and sound

What each build’s pictures and sounds are, and how they were made.

- **Drawn in code**. Tideline Learning Studio. Inline SVG: the water cycle scene, the Dust Bowl header, the Spot the Phish story and tells, the literacy chart, the brand kit’s illustration and logo, and this site’s tideline. The plant cell is built from simple three.js shapes.
  Licence: Part of each build. Used in: this site, [Tideline brand kit](https://portfolio.vibecodingforeducators.com/work/brand-kit.html), [The journey of a water droplet](https://portfolio.vibecodingforeducators.com/work/water-journey.html), [Two centuries of learning to read](https://portfolio.vibecodingforeducators.com/work/literacy-story.html), [Inside a plant cell](https://portfolio.vibecodingforeducators.com/work/plant-cell-3d.html), [Spot the Phish](https://portfolio.vibecodingforeducators.com/work/spot-the-phish.html), [Study Buddy: The Dust Bowl](https://portfolio.vibecodingforeducators.com/work/study-buddy.html).
- **Sound made in the browser**. Tideline Learning Studio. The room sound and the game’s effects and music are generated with Web Audio. There are no sound files.
  Licence: Part of each build. Used in: [The Halden conversation](https://portfolio.vibecodingforeducators.com/work/feedback-sim.html), [Tidepool Catch](https://portfolio.vibecodingforeducators.com/work/tidepool-catch.html).
- **[Marcus and the meeting room](https://gemini.google.com/)**. Made with Google Gemini from my prompts, then edited with Claude Code. Painted illustrations of Marcus and the meeting room. The edits cut Marcus out of his background with rembg (MIT), using `tools/prepare_art.py`; the repo keeps the source images.
  Licence: Generated with Google Gemini, under Google's terms. Used in: [The Halden conversation](https://portfolio.vibecodingforeducators.com/work/feedback-sim.html).
- **[Pixel art sprites and tide pool background](https://gemini.google.com/)**. Made with Google Gemini from my prompts, then edited with Claude Code. The hermit crab, the shells and the tide pool background. The edits cut each sprite from the art sheet at its native pixel size, so the pixels stay crisp.
  Licence: Generated with Google Gemini, under Google's terms. Used in: [Tidepool Catch](https://portfolio.vibecodingforeducators.com/work/tidepool-catch.html).

## Tools used to build and test

These run on the studio’s machines and in GitHub Actions. None of them ships to learners.

- **[Playwright](https://github.com/microsoft/playwright)**. Microsoft. Every build’s browser tests and the brand check. This site’s checks, thumbnails and share images too.
  Licence: [Apache 2.0](https://github.com/microsoft/playwright/blob/main/LICENSE). Used in: this site, [Tideline brand kit](https://portfolio.vibecodingforeducators.com/work/brand-kit.html), [The journey of a water droplet](https://portfolio.vibecodingforeducators.com/work/water-journey.html), [Two centuries of learning to read](https://portfolio.vibecodingforeducators.com/work/literacy-story.html), [Hot & Cold: Food Safety Coach](https://portfolio.vibecodingforeducators.com/work/food-safety-coach.html), [The Halden conversation](https://portfolio.vibecodingforeducators.com/work/feedback-sim.html), [Inside a plant cell](https://portfolio.vibecodingforeducators.com/work/plant-cell-3d.html), [Tidepool Catch](https://portfolio.vibecodingforeducators.com/work/tidepool-catch.html), [Spot the Phish](https://portfolio.vibecodingforeducators.com/work/spot-the-phish.html), [Study Buddy: The Dust Bowl](https://portfolio.vibecodingforeducators.com/work/study-buddy.html).
- **[axe-core](https://github.com/dequelabs/axe-core)**. Deque Systems. Automated accessibility scans of every screen.
  Licence: [MPL 2.0](https://github.com/dequelabs/axe-core/blob/develop/LICENSE). Used in: [The Halden conversation](https://portfolio.vibecodingforeducators.com/work/feedback-sim.html), [Tidepool Catch](https://portfolio.vibecodingforeducators.com/work/tidepool-catch.html), [Spot the Phish](https://portfolio.vibecodingforeducators.com/work/spot-the-phish.html).
- **[esbuild](https://github.com/evanw/esbuild)**. The esbuild authors. Bundles the plant cell’s code and three.js.
  Licence: [MIT](https://github.com/evanw/esbuild/blob/main/LICENSE.md). Used in: [Inside a plant cell](https://portfolio.vibecodingforeducators.com/work/plant-cell-3d.html).
- **[Wrangler](https://github.com/cloudflare/workers-sdk)**. Cloudflare. Runs and deploys the Study Buddy Worker.
  Licence: [MIT or Apache 2.0](https://github.com/cloudflare/workers-sdk/blob/main/LICENSE-MIT). Used in: [Study Buddy: The Dust Bowl](https://portfolio.vibecodingforeducators.com/work/study-buddy.html).

## Notes

- The builds’ own code and writing don’t have a licence file yet, so no reuse is granted by default.
- Copyright years in the font licence files differ between builds (2018 or 2020 for Fraunces, 2016 or 2020 for Inter). This site’s copies come from the water cycle lesson.
