# Swing Coach

Film your golf swing with your phone. The app finds your main mistake and plays a short video that shows it on your own body, with the correct position drawn over it.

**Open the app: https://eduardrios.github.io/swing-coach/**

It's free, needs no account, and your videos stay on your phone.

<img src="docs/home.png" width="300" alt="The first page, with two big buttons: Film my swing and Upload a video">

## Install it on an iPhone

1. Open the link above in **Safari**.
2. Tap **Share**, then **Add to Home Screen**.
3. Open it from the new icon. Do this before your first swing, because the Home Screen app keeps its own history.
4. To use it without internet, go to **Help** and tap **Put the app on this phone** (about 45 MB).

It has been tested at phone size in Chromium and in WebKit, the engine behind Safari, but not yet on a real iPhone or an Android phone.

## Use it

1. Choose your club: **Iron**, or **Driver or wood**.
2. Tap **Film my swing** and put the phone in one of the two places below. When the app says it can see you, swing. You can also tap **Upload a video**.
3. Wait while it reads the swing. A short video takes well under a minute on a computer; a long one takes longer.
4. Watch the explanation, then practise the fix or film again.

<img src="docs/where-to-put-the-phone.png" width="440" alt="Seen from above. Front: the phone is in front of you, at your chest. Side: the phone is behind you, looking where the ball will go.">

Keep the phone upright, at hand height and about 3 metres away, with your whole body and the club in the picture. Bright light helps, and so does slow motion for videos you upload. To judge your rhythm it needs 60 pictures a second: on an iPhone, choose **Settings > Camera > Record Video > 1080p HD at 60 fps**.

**What the colours mean:** red is a clear mistake, yellow is a possible one, and green is right or the correct position.

## How it works

1. **It follows your body.** A body tracker (MediaPipe Pose) finds 33 points on your body in each picture it reads.
2. **It finds the moments of the swing:** setup, going back, top, coming down, hit, just after the hit, and finish.
3. **It measures you** at those moments: how far your hips move, how your back leans, how bent your arms are, and so on.
4. **It compares you with pros.** The normal ranges come from 795 swings by 182 pros, resized to your body.
5. **It reads the swing three times.** A mistake is red when it is far off in all three readings, or clearly off and it keeps coming back in your swings. Otherwise it shows as "maybe".
6. **It picks one thing to fix first.** If one mistake usually causes another, it shows the cause.

It knows 48 mistakes: 27 from the front and 23 from the side, with two about rhythm that count in both. It can film live or read a video, and it keeps a history so you can see if a mistake happens less often.

## What it can't do

- **No golf coach has checked the advice**, and it is not known how often it finds a beginner's real mistake.
- **It can be wrong.** In a test on pro swings it had not learned from, about 1 in 12 iron swings and 1 in 10 driver swings still got a red mistake.
- One camera can't see the clubface or your grip, so it can't explain curves in the ball's flight well.
- Distances in cm are estimates from your size in the picture.
- It only reads full swings, not chips or putts.

## Your privacy

Videos and swings are saved in your phone's browser and are never uploaded. Safari can clear a site you don't open for a while, so use **Help > Save my history** to keep a copy.

## Run it on a computer

There is nothing to build. You need Git and Python 3.

```sh
git clone https://github.com/EduardRios/swing-coach.git
cd swing-coach
python3 -m http.server 8000
```

Then open http://localhost:8000 on the same computer. The camera only works on `localhost` or an `https` address, so for a phone use the link at the top.

<details>
<summary>Where things are in the code</summary>

It's plain JavaScript, with no framework. The main files in `js`:

| File | What it does |
|---|---|
| `main.js`, `shell.js`, `today.js` | Start the app, move between screens, the first page |
| `record.js`, `capture.js`, `pose.js` | Camera, uploaded videos, the body tracker |
| `analysis.js`, `reads.js` | Find and measure the swing, and read it again |
| `advice.js`, `reference.js`, `ranges.js` | Decide what is wrong and what comes first |
| `coaching.js` | All the words: the mistake, the fix, the exercise |
| `story.js`, `compare.js` | The explaining video and its drawings |
| `store.js`, `sw.js` | History on the phone, and use without internet |

</details>

## Credits

- Body tracking: MediaPipe Pose, Apache 2.0. See `vendor/LICENSE` and `vendor/NOTICE`.
- The pro ranges were measured from swings in [GolfDB](https://github.com/wmcnally/golfdb) (McNally et al., 2019, CC BY-NC 4.0). No clips are included here.

This is a personal, non-commercial project.
