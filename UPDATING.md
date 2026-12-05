# Updating the upstream version

Upstream is the official `syncthing/syncthing` Docker image, used unmodified and pinned by tag.

## Determining the upstream version

The current pin is `images.syncthing.source.dockerTag` in `startos/manifest/index.ts`. The latest upstream release:

```sh
gh release view -R syncthing/syncthing --json tagName -q .tagName   # e.g. v2.1.7
```

The Docker tag is the release without the leading `v` (`v2.1.7` → `syncthing/syncthing:2.1.7`). Check it exists for both `linux/amd64` and `linux/arm64`:

```sh
docker manifest inspect syncthing/syncthing:2.1.7 | jq -r '.manifests[].platform | .os + "/" + .architecture'
```

## Applying the bump

1. Set the `dockerTag` in `startos/manifest/index.ts` to the new tag.
2. In `startos/versions/current.ts`, set `version` to `<upstream>:0` and rewrite `releaseNotes` from the upstream release notes.
3. **`current.ts` carries the StartOS 0.3.5.1 migration.** Before the first bump past `2.1.7:0`, spin it off: rename `current.ts` to `v2.1.7_0.ts`, rename its export to `v_2_1_7_0`, add it to `other` in `startos/versions/index.ts`, and write a fresh `current.ts` whose `up` does not repeat that migration. Bumping `current.ts` in place would delete the 0.3.5.1 migration from the graph.
4. `make release-builds`, which writes `builds/<upstream>.<revision>/`.
