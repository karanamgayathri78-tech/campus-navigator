# Vignan Campus Navigator (Demo)
Static site: HTML + CSS + vanilla JS + Leaflet. **All coordinates, distances and paths are simulated, not officially verified.**
Netlify: publish dir `public`, build command `echo "Static website ready"`.
Open `public/index.html` locally, or deploy via GitHub → Netlify (see below).
## Deploy
```
git clone https://github.com/karanamgayathri78-tech/campus-navigator.git && cd campus-navigator
git checkout -b static-rewrite
# remove old React/TanStack/Supabase files, keep .git
find . -mindepth 1 -maxdepth 1 ! -name .git -exec rm -rf {} +
# copy in README.md, netlify.toml and public/ from this project
git add -A && git commit -m "Rebuild as static HTML/CSS/JS campus navigator"
git push -u origin static-rewrite   # open a PR, review, then merge to main
```
Netlify auto-deploys on pushes to `main`. No environment variables needed.
