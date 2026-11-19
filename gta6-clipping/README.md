# GTA 6 Clipping Kit (free)

From @aipranjal. You commented CLIP, so here is everything from the reel: where to find paid clipping
campaigns, the free Claude skill that cuts the clips for you, and how to put them together.

GTA 6 launched on 19 November 2026 (PS5 and Xbox Series X|S). Its first trailer got 90.4 million YouTube views
in 24 hours, a Guinness World Record. Streamers will be live with it for hours every day. Most people only watch
the best 30 seconds, and that's the job clippers are paid for.

---

## Part 1: Content Rewards (where the paid campaigns are)

**What it is:** a clipping and UGC campaign marketplace. Brands and creators set up campaigns and pay clippers
for the views their clips get. Payouts go through Whop.

**What it pays (from Content Rewards' own article, checked 16 Nov 2026):**
- Most campaigns pay **$1 per 1,000 views**. Half of the 710 open per-view campaigns paid $1 to $2.
- About 1 in 3 paid $2 or more per 1,000 views.
- The typical **minimum payout** was $2, and the typical **cap** was $200 per clip.
- Content Rewards takes a **10% fee** on per-view pay.
- **No follower minimum.** You need a public TikTok, Instagram, YouTube or X account.

**How to start**
1. Go to **contentrewards.com** and sign up as a creator (free).
2. Open **Discover** and filter for **clipping** campaigns. Search "gaming", "stream" or "GTA".
3. Open a campaign and **read the brief**: which footage you may use, which platforms count, the rate, the cap,
   the minimum, and any caption or tag rules.
4. Cut the clip (Part 2 does this for you), post it on your own account, and **submit the link** in the campaign.
5. The campaign owner approves it, views are counted, and your pay lands in rounds (about every 10 days).

**Example math (not a promise):** one clip with 50,000 views on a $1 per 1,000 views campaign = $50, minus the
10% fee = $45. Ten clips like that = $450. Most clips get far fewer views, and only approved clips pay.

**Rules that keep you paid**
- Only clip footage the campaign gives you or allows. Don't rip random streamers who aren't running a campaign.
- Follow the brief exactly (watermarks, tags, caption text, length).
- No fake views or bought engagement. Campaigns check, and you won't get paid.
- Post natively (no other app's watermark).

---

## Part 2: claude-shorts, the free clipping skill

**Repo:** https://github.com/agricidaniel/claude-shorts (MIT license, open source, about 435 stars)

It turns one long video into vertical 1080x1920 shorts:
1. Transcribes with word-level timing (faster-whisper, runs on your PC).
2. **Claude scores 8 to 12 candidate moments** (hook, coherence, emotion, value, payoff) and shows you a table.
3. You pick the moments, the caption style (Bold, Bounce or Clean) and the platform.
4. It snaps cuts to clean word and silence points.
5. It reframes to 9:16 (face-tracked for a facecam, cursor-tracked for screen recordings).
6. It renders animated captions with Remotion and exports for Reels, TikTok or Shorts.

**You need:** Claude Code, FFmpeg, Python 3.10+, Node.js 18+, jq. An NVIDIA GPU makes it faster, but it isn't required.
On Windows, use **WSL 2** (Ubuntu).

**Install**
```bash
git clone https://github.com/agricidaniel/claude-shorts.git
cd claude-shorts
bash setup.sh      # Python venv in ~/.shorts-skill + Remotion packages
bash install.sh    # installs the skill into Claude Code
```
Or with the skills CLI:
```bash
npx skills add https://github.com/agricidaniel/claude-shorts --skill shorts
```
(If you use the CLI, still run `setup.sh` from the repo once for the Python and Node packages.)

**Use it**
Open Claude Code in the folder with your video and type:
```
/shorts gta6_stream_part1.mp4
```
First prompt that works well for gameplay streams:
```
/shorts stream.mp4
This is a GTA 6 livestream with a facecam. Find the moments where the streamer reacts hardest:
chases, crashes, funny fails, big wins. Each clip 20-45 seconds, the hook in the first 2 seconds,
Bold captions, export for Instagram Reels.
```

---

## Part 3: The daily routine (30-60 min)

1. Pick 1-2 campaigns on Content Rewards whose footage you're allowed to clip.
2. Download the long video the campaign gives you (VOD or upload).
3. Run `/shorts` on it, approve the best 3-5 moments.
4. Post them on your accounts, spread through the day, with a strong first line on screen.
5. Submit every link in the campaign before the deadline.
6. Check which clips got views, and do more of that.

---

Sources: rockstargames.com (release date), Guinness via pushsquare.com / techcrunch.com (trailer record),
contentrewards.com/articles/clipping-side-hustle (rates, campaign counts, fees), github.com/agricidaniel/claude-shorts.
Rates change, so always check the campaign page before you start.
