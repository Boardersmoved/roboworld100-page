# RoboWorld100 project page

This is the private release draft. The public review page at https://roboworld100.github.io/ is hosted from a separate repository.

## Local preview

Use Node.js 24 or later.

```sh
npm ci
npm run dev
```

Open `http://127.0.0.1:4321/`. Run `npm run build` to check types and build the static site in `dist/`. Run `npm run preview` to inspect that build locally.

## Content

- `src/paper.mdx` assembles the editorial bands. `PlatformScope.astro` and `EvaluationArchitecture.astro` render the platform matrix, modular actions, and evaluation flow as native page components.
- `src/experiments.mdx` displays all eight tables from `src/data/results.json`, including an anchored benchmark explorer. The results and figures are from manuscript revision `56c6850`.
- `src/data/tasks.json` lists 104 task settings: 81 with play clips and 23 with stills. The homepage and `/tasks/` share `TaskExplorer.astro` and support `?category=tool-use&platform=gripper`; `/tasks/#task-038` opens the six-camera detail directly.
- `public/media/roboworld100-film.mp4` is the full film. Each synchronized case has a reference and four predictions, including DreamDojo-2B, with five local video/poster pairs in `public/media/eval/`. Case 086 is 20 seconds at 15 fps; Case 011 is 58.8 seconds at 30 fps. The two progress plots use the recorded Robometer timestamps from `src/data/rollout-086.json` and `src/data/tea-rollout.json`.
- The Tianji collection example pairs task-centered training episode 0 (left wrist) with the release film’s task 001 play excerpt. They are independent recorded episodes.
- Set paper, code, dataset, and citation links when the release destinations are available.

The private draft uses the Crisp Editorial Robotics theme and sets `noindex, nofollow`. Google Fonts are requested only by the browser; the build does not fetch them and the page has system fallbacks.

## Release

After release approval, publish the contents of `dist/` to the existing public GitHub Pages repository. Include `.nojekyll` so GitHub Pages serves Astro's `_astro/` assets.

## Attribution

Adapted from [Academic Project Astro Template](https://github.com/RomanHauksson/academic-project-astro-template) by Roman Hauksson-Neill, revision `0e90d4f`. The upstream project documents a [CC BY-SA 4.0 license](https://creativecommons.org/licenses/by-sa/4.0/). Adapted template materials carry that license. The RoboWorld100 paper and media are separate materials.
