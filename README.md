# Only Wings

An endless ink scroll and a field guide to *Reverend Insanity*. The field manual contains spoilers through Chapter 1285.

## Publish with GitHub Pages

1. Extract this ZIP. Put the extracted contents at the root of your repository, with `index.html`, `assets/`, `data/`, and the hidden `.nojekyll` file alongside one another.
2. Commit and push these files to your repository’s `main` branch.
3. In the repository, open **Settings → Pages**. Under **Build and deployment**, choose **Deploy from a branch**, then select **main** and **/(root)**. Click **Save**.
4. GitHub displays the site URL on the Pages settings screen when publishing finishes.

The files work at a repository subpath such as `https://username.github.io/repository/` and at a domain root. The site has no build step, API key, or server dependency.

The exported site contains the collected excerpts and the audio readings. GitHub Pages normally serves the site publicly, and this export includes no sign-in gate. Quotes and bookmarks you added while using the ChatGPT-hosted version are stored in that browser for that domain. New additions on GitHub Pages are saved in that browser for the new domain and its site path.

[GitHub Pages publishing settings](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)

## Keep personal details out of publication

This package contains the static site files. New quotes and bookmarks live in your browser’s local storage. Only the collected passages, literary sources, artwork, and narration in this package are published by GitHub Pages. For private contact details in commit history, configure your repository to use the GitHub-provided noreply address shown in GitHub’s email settings before committing. The repository owner’s GitHub username still appears on the repository and in the default Pages URL.

[GitHub commit email settings](https://docs.github.com/en/account-and-profile/how-tos/email-preferences/setting-your-commit-email-address)

## Preview locally

In the extracted folder, run `python3 -m http.server 8000` and open `http://localhost:8000/`. Serve the folder over HTTP for JavaScript modules, workers, and data loading.

## Files and credits

- `index.html`, `guide/index.html`, and `collection/index.html` contain the three pages.
- `assets/` contains the site code, landscape, and narration.
- `data/` contains the organized passages, scroll excerpts, and guide.
- The landscape adapts Lingdong Huang’s [Shan, Shui](https://github.com/LingDong-/shan-shui-inf). Its MIT notice is in `assets/vendor/LICENSE-shan-shui.txt`.
- Narration credits are in `assets/audio/voice-credit.txt`.
