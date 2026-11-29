# Download originals when tasks finish

If the user asks for automatic downloads, choose a destination folder in Doubao’s **Local computer** mode and save that choice for scheduled runs. It can differ from the reference folder. Skip this guide for ordinary submissions.

1. Call `prepare_task_downloads({taskIds})` once with the accepted IDs, up to 20 per batch. For existing tasks, task numbers also work. Reuse the existing tasks for downloads.
2. Pass the tool’s JSON unchanged to the updated skill’s `scripts/download_task.py` on standard input, with the destination folder as a separate argument. Use `python3` on macOS or an installed `py -3` or `python` (Python 3) on Windows. When the script reports `started`, confirm downloads are scheduled and end the turn. Keep tickets out of chat and logs.
3. The helper checks tasks in batches and downloads each finished task independently into a `Lycobo-<task-number>` subfolder. It saves available images after partial success, downloads up to three images across the computer for the current user, and skips already-saved files.
4. `restartResume: true` confirms macOS login recovery is enabled for the current user. After a Windows restart, use Python 3 to run the same script with `--worker` and resume the local queue. The task subfolder’s `.lycobo-download.json` records failures. For `TASK_HTTP_403` in an older script, update the skill and schedule a download for the existing task. Tickets last up to seven days. Get a fresh ticket after expiry or key rotation.
