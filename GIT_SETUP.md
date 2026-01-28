# Git Setup — Create Repo and Push to Remote

Run these commands from the **project root** (`videosdk-room-switch/`) in your terminal.

## 1. Create repo and first commit

```bash
cd /Users/nayanasalaliya/Documents/sdk/videosdk-room-switch

# Initialize git
git init

# Stage all files (respects .gitignore: skips node_modules, .env, dist, etc.)
git add .

# Create initial commit
git commit -m "Initial commit: VideoSDK room switching demo"
```

## 2. Add remote and push (repo name: videosdk)

Replace `YOUR_GITHUB_USERNAME` with your GitHub username (or use your org/account name).

```bash
# Add remote (use repo name "videosdk")
git remote add origin https://github.com/YOUR_GITHUB_USERNAME/videosdk.git

# Ensure default branch is main
git branch -M main

# Push to remote
git push -u origin main
```

### If the remote repo is under an organization

```bash
git remote add origin https://github.com/YOUR_ORG/videosdk.git
git branch -M main
git push -u origin main
```

### If you use SSH

```bash
git remote add origin git@github.com:YOUR_GITHUB_USERNAME/videosdk.git
git branch -M main
git push -u origin main
```

---

## One-liner (after you create the empty repo on GitHub)

Create an empty repo named **videosdk** on GitHub first, then run (replace `YOUR_GITHUB_USERNAME`):

```bash
cd /Users/nayanasalaliya/Documents/sdk/videosdk-room-switch && \
git init && \
git add . && \
git commit -m "Initial commit: VideoSDK room switching demo" && \
git remote add origin https://github.com/YOUR_GITHUB_USERNAME/videosdk.git && \
git branch -M main && \
git push -u origin main
```

---

**Note:** `.env` is in `.gitignore`, so it will not be pushed. Keep your `VITE_VIDEOSDK_TOKEN` only on your machine and add it via environment or `.env` on any new clone.

---

## Troubleshooting

### "error: src refspec main does not match any"

You have no commits yet. Create the first commit before pushing:

```bash
git add .
git commit -m "Initial commit: VideoSDK room switching demo"
git push -u origin main
```

### Remote URL has a typo (e.g. `videosdk.` with trailing dot)

Fix it:

```bash
git remote set-url origin https://github.com/YOUR_USERNAME/videosdk
```
