# KAVi Skit Studio

Script + character photos = a finished vertical skit, with voices, music, effects, subtitles and your closing card.

It runs on one ordinary computer or small server and costs nothing to use in Storyboard mode.

## Start it

You need [Node.js 22.13 or newer](https://nodejs.org) and [FFmpeg](https://ffmpeg.org/download.html).

```
cd kavi-skit-studio
npm install
npm run setup     # once: downloads the free voices and background removal (about 360 MB)
npm run build     # once, and after any interface change
npm start         # opens at http://localhost:8787
```

Create an account, choose **New production**, paste a script, add photos named after each character (`chief.jpg`, `accountant.jpg`), check the plan, approve it, download the video.

Try the built-in example without the interface: `npm run demo -- my-output standard`

## What works and what does not

| Part | State |
|---|---|
| Sign-in, private productions, signed media links | Works |
| Script reading, scene and shot plan, full plan editing, versions | Works, free, no AI service |
| Several photos per character, reuse across productions | Works |
| **KAVi Storyboard** video | Works, free. A motion comic: photos move, enter, slam, freeze and nod under a moving camera. **Characters do not physically act and mouths do not move.** |
| Free voices | Works. Seven voices with **American and British accents. None is Nigerian.** |
| Your own voice per line (record or upload) | Works. This is how to get real Nigerian voices today. |
| Music, effects, ducking, subtitles, SRT, 9:16 / 16:9 / 1:1 | Works |
| Cost shown before generation, approval required, retries, stop, resume after restart | Works |
| **Google Gemini Omni** (AI-acted video with speech) | Built to Google's published SDK format and tested against a stand-in server. **Never run against the real service**, because that needs a paid key. Test with one short shot first. |
| AI staging polish | Built, needs the same key, not run live |
| Automatic lip-sync of photos, Yoruba / Igbo / Hausa voices, posting to social media, teams | Not built |

Settings live in `.env`; copy `.env.example`. Never commit `.env`.

## For developers

`npm run dev` and `npm run dev:web` for live reload, `npm test`, `npm run typecheck`. See [docs/architecture.md](docs/architecture.md).

Third-party pieces: Kokoro-82M voices and MODNet (Apache-2.0), Sora typeface (OFL). Music and effects are synthesised in `server/media/sound.ts`.
