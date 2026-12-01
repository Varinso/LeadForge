<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

- The public root opens the browser-local demo; keep all cloud-backed campaigns and integrations under `_authenticated` so demo access never weakens live-data privacy.
- Keep cloud-backed campaign and lead listings under `_authenticated`, with owner-scoped data returned by authenticated server functions, so demo access cannot expose live records.
