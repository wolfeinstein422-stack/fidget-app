# how-to.md — procedures read only when needed
 
## Undoing changes
By default, go back to the most recent merged version whose own tests
passed. The owner can also name a phase label, such as `phase-2-done`.
Say in plain English what would be lost and wait for OK. Then restore
that version in a way that keeps the earlier history, and merge it.
 
## Test session for the owner
Combine the "Done when" lines of every feature at "passes tests" into
one numbered checklist, grouped by feature, saying what to tap or click
and what they should see. Ask the owner to reply for each line: works,
or doesn't (and what happened). Mark confirmed features
"owner-confirmed". For anything that doesn't work, add a fix under that
feature.
 
## Notes copies that differ
If the GitHub and Project copies differ, overwrite neither. Show the
owner the differences in plain English, say which looks newer and ask
which to keep. Then update both to match, and tell the owner if either
update fails.
 
## Splitting a large notes file
Split it by topic into smaller files, without losing anything. Update
the file map in `CLAUDE.md` and any index that lists the files.
 
## Slow tests
Time each test file. Speed up the slowest first, or move them to a slow
group that runs only with full testing. For a long run, set a time limit
that fits, or run it in the background and check once at the end. Don't
keep checking on it. For checks that run on GitHub after an upload, wait
with one background command that ends when they finish, then show only
the result and any errors.
 
## Reference results
If a change moves them when it shouldn't, find out why before going on.
Never guess new ones: run once, print the real values, check that they
make sense, then save them. Update them only for an intended change,
such as a feature the owner approved. Say in plain English which results
moved and why, record it in `docs/decisions.md`, then save the new ones.
 
## Screen checks
With light testing, or while fixing, check one screen size. With full
testing, check every size. Wait until the page is ready, not for a
fixed time. If you can't see the screen where the app runs (such as the
owner's phone), ask the owner to check, one thing at a time.

## Test link before merging
For every pull request, give the owner a test link to try it on their
phone before asking to merge:
`https://raw.githack.com/wolfeinstein422-stack/fidget-app/<commit>/index.html`
where `<commit>` is the full id of the pull request's latest commit
(`git rev-parse HEAD`). Using the commit id (not the branch name) means
the link always shows exactly that version. After any new push, give a
new link. Tell the owner that the test link keeps its own saved data
(settings, counts), separate from the live app, so testing never touches
their real numbers. raw.githack.com is a free, widely used service that
shows files from public GitHub repositories as a web page; nothing is
added to the app. Cloud sessions here can't open it, so ask the owner to
say if a link doesn't load.
