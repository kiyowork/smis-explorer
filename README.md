# SMIS Ecosystem Explorer

Serve this directory as a static site. For local development run `python3 -m http.server 8000` and visit http://localhost:8000/. Deploy the entire directory, including icons.

Select **Present** to choose a journey. Use Left and Right to step through it, P to play or pause, and Escape to return to the overview. The timer stops on the final step. Opening details pauses playback. The moving marker illustrates the direction of a handoff using sample explanations, without connecting to live systems.

The overview groups connections by system. **Detailed map** opens the original explorer with individual paths, module cards and the reference diagram.

## Maintenance

The new interface uses index.html, style.css, app.js, data.js and icons/. The original explorer.html bundle contains its own copy of the records. Keep both in sync when changing the architecture. The presentation captions and notes follow the order of the path IDs in each journey.
