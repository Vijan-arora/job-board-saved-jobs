# Job board

A small job board for an insiderOne work sample. It is made up: the jobs and
companies are not real.

## Run it

You need Node 20 or newer. There are no packages to install.

```
npm start      # then open http://localhost:3000
npm test       # runs the tests in test/
```

## What is here

- `server.js`: the web server. `GET /api/jobs?q=` lists jobs, `GET /` serves the page.
- `lib/jobs.js`: reading and searching the jobs. Pure functions.
- `jobs.json`: the jobs.
- `public/`: the page and its script.
- `test/`: tests, using Node's built-in test runner.

## Saved jobs

Run `npm start` and open http://localhost:3000. Select **Save** on a job,
then search for something else or reload the page. The job stays in
**Saved jobs** until you select **Remove**. Run `npm test` to check search,
saving, duplicates, errors, removal and persistence across restarts.

- `POST /api/saved` with `{"jobId":"j2"}` saves a job once.
- `GET /api/saved` lists the saved jobs in the order they were saved.
- `DELETE /api/saved/j2` removes that job.

Each successful request returns the current saved list. An unknown job ID
returns a 404 error.

The server stores only job IDs in `saved.json`, which it creates on the first
save. This keeps details like the stipend in one place, `jobs.json`. Everyone
using the same server shares one list. The next step would be to give each
student a separate list.

## AI Assistance

I used OpenAI Codex to help implement the saved jobs API, JSON storage, frontend functionality, tests and documentation. After reviewing the initial implementation, I requested a simpler interface that preserved the original design and removed unnecessary styling and additional visual elements. I also used Codex to understand the implementation and learn how the different parts work together.
