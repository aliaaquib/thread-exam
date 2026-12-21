# Thread Exam

Frontend for a locally hosted examination system for a school computer lab.
Plain HTML, CSS and JavaScript modules: no build step, no dependencies.

## Run it

On Windows: see [WINDOWS-SETUP.md](WINDOWS-SETUP.md), or just double-click `Start Thread Exam.bat`.

On the teacher's computer, in this folder:

```bash
python3 server.py
```

It prints two addresses:

- Teacher: http://localhost:4321/ (the dashboard only opens on this computer)
- Students: http://<this computer's address>:4321/exam.html

Students pick the open examination, type their full name, and wait
in the lobby. Examinations → open one → **Open lobby**, then press **Start**
(on the exam or on the Computer Lab page) and every waiting computer begins
at once. **End** submits everyone still working.

All data is saved in `data.json` next to the server. Delete it to start again
from the sample school.

## Where things are

- `server.py`: serves the app and keeps the shared data; students never receive correct answers
- `js/store.js`: sample data, syncing with the server, marking and the exam lifecycle
- `js/ui.js`: icons, modal, toast, import dialog, formatting
- `js/xlsx.js`: reads .xlsx/.csv and writes .xlsx with no library
- `js/pages/*.js`: one file per teacher page
- `js/exam.js`: the student examination flow
- `tests/xlsx.html`: open in the browser; prints PASS or FAIL

Settings → "Reset to sample data" restores the demo school.

## Known limits

- Anyone on the school network can reach the server; there is no teacher password yet.
- The whole dataset is re-sent and polled every 1.5 s: fine for one lab, not for a whole school.
