# Hero video

1. Put the clip in this folder, for example `hero.mp4`.
2. In `../index.html`, find `data-video=""` and change it to `data-video="video/hero.mp4"`.

That's the only change. Until then the hero shows the team photo, which is also the video's poster.

The page already handles autoplay, mute, looping, a Pause button and pausing off screen. It doesn't autoplay for visitors who ask for reduced motion, and doesn't load the video for visitors on data saver.

Clip guide: 6 to 12 seconds, no sound needed, under 4 MB. Keep faces in the upper half and near the centre, because phones crop the sides and the headline sits over the lower part.

To shrink a clip:

    ffmpeg -i original.mov -t 10 -an -vf "scale=1600:-2,fps=24" -c:v libx264 -crf 27 -preset slow -pix_fmt yuv420p -movflags +faststart hero.mp4
