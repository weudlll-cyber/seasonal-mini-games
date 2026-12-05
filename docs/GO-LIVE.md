# Go-live: Mini Games on the VPS, inside the website

The move sheet for putting Seasonal Mini Games onto the VPS where the Seasonal Entertainment website runs, and for any repeat of it (a new server, a reinstall). The game lives at `https://<website domain>/games/mini-games/`; players sign in with their website account.

**Status: drafted, not rehearsed.** Nobody has made this move yet. Every command comes from [operator-guide.md](operator-guide.md) and `ops/install.sh`, in the order they run; every **expected output** is marked **(to confirm in the rehearsal)**: it is what the scripts say they print, not what a server was seen to print. The rehearsal fills in the real lines and the stops that really happened, as Bingo's sheet does for its move. Until then, nothing here is a promise.

**Every step says where it is typed:**

- **Server window**: PowerShell on your PC, after `ssh <alias>` (the prompt is the server's).
- **New PC window**: a new PowerShell window on your PC that is **not** connected to the server.
- **Browser**: your normal browser.

`<…>` means: put in your value. Type everything else exactly as shown, one command at a time.

The kit's general sheet for this kind of move is OPERATIONS "Moving a game into the website" (`node_modules/@seasonal/kit/docs/OPERATIONS.md`, since kit v0.45.0): **the website first**, updated with its installer and `--mini-games`, its question about embedding the game answered **yes** (step 3 here), then the game's own install (step 4), the first backup and the PC's pull with its daily task (steps 7 and 8). If a step here and that sheet differ, say so in the rehearsal's report.

## Before you start

- **A release.** The server builds nothing: it takes the signed image of a version tag. No version has been released yet; tag one first, wait for the release workflow (`.github/workflows/release.yml`) to finish green, and **set the image's package on GitHub to public** once (operator guide §8). Without these, step 4 stops.
- **The SSH alias** of the server in `~/.ssh/config` on your PC (a `Host <alias>` block with `HostName`, `User`, `IdentityFile`). Use the alias in every `ssh`, `scp` and pull, never the address.
- **The age key file** `$HOME\smg-age-key.txt` (operator guide §1 step 3). The installer asks for its **public** line, `age1…`. The private key stays on your PC; it goes to the server only for a moment, for the drill (step 8).
- **The website runs on this server, current, with a recent backup of its own** (step 2).
- **A quiet moment.** The website restarts once, in step 3 (a few seconds).

## Where things are

| What                              | Where                                                                                                                                                                  |
| --------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Server**                        |                                                                                                                                                                        |
| The game's stack, scripts and kit | `/opt/smg` (the kit's folder `/opt/smg/kit/`)                                                                                                                          |
| Its settings and secrets          | `/etc/smg` (`prod.env`: keep `SMG_ROUND_KEY` and `SMG_RECOVERY_KEY` as they are, operator guide §7)                                                                    |
| The game's route in the website   | `/etc/seasonal/routes/mini-games.conf` (nginx mode) or `mini-games.caddy` in the website's Caddy routes folder; the operator's address in `/etc/seasonal/operator.env` |
| The game's backups                | `/var/backups/smg/prod/` (nightly 03:30)                                                                                                                               |
| Names that differ from Bingo's    | CLI `smg`, project `smg-prod`, port `127.0.0.1:3920`, subnet `172.30.250.0/24`, backup group `smg-backup` (operator guide §3, the table)                               |
| The website                       | `/opt/seasonal-entertainment` (its installer `deploy/install.sh`)                                                                                                      |
| **Your PC**                       |                                                                                                                                                                        |
| Your age key                      | `$HOME\smg-age-key.txt`                                                                                                                                                |
| Pulled backups                    | `$HOME\SeasonalBackups\mini-games` on your PC (`-LocalDir`, operator guide §5 step 2)                                                                                  |

## 1. Log in to the server

**Where: new PC window.**

```
ssh <alias>
```

Expected: the server's prompt **(to confirm in the rehearsal)**. `Permission denied (publickey)`: you used the address instead of the alias, or the alias has no `IdentityFile`; fix `~/.ssh/config` first.

## 2. A backup of the website first

**Where: server window.** The website's own backup, as its guide says; pull it to your PC before you go on.

```
sudo systemctl start seasonal-backup.service
ls /var/backups/seasonal
```

Expected: a new `<time>.tar.age` file **(to confirm in the rehearsal; the unit and folder are the website's, taken from Bingo's move, not from this repository)**.

## 3. Switch Mini Games on in the website

**Where: server window.** Once. The website then serves its sign-in check for the games, makes the sync token for the account feed and prepares its proxy for the game's route.

```
cd /opt/seasonal-entertainment
sudo ./deploy/install.sh --update --mini-games
```

- It asks about Mini Games: answer **yes**. It restarts the website for a few seconds **(to confirm in the rehearsal)**.

Then check the website:

```
sudo ./deploy/install.sh --status
```

Expected: the website's containers run and are healthy **(to confirm in the rehearsal)**.

**In the browser:** open the website's front page; it must load and let you sign in as before.

**If it fails:** the website's own guide (`docs/DEPLOYMENT.md`, "Status, uninstall, rollback" and "Restoring"), with the snapshot the installer printed or the backup from step 2. Nothing of Mini Games is installed yet.

## 4. Install the game

**Where: server window.** Two commands, one at a time (a joined line leaves a clone behind if the installer stops, and the next `git clone` then fails):

```
git clone -b <version tag> https://github.com/weudlll-cyber/seasonal-mini-games.git smg
sudo bash smg/ops/install.sh
```

It installs the release you cloned (`-b <version tag>`), first fetches the kit's small ops bundle (its image-check script) from GitHub by tag over https, and unpacks it only where its SHA-256 is the one pinned in `ops/lib/kitops.sh`; then takes the signed image by digest after checking the signature, builds nothing, and installs `cosign` once. It asks:

| Question                                  | Your answer             |
| ----------------------------------------- | ----------------------- |
| The install type                          | **website**             |
| `Environment [prod/staging]`              | press Enter (prod)      |
| `Your age public key for backups (age1…)` | your public key `age1…` |

It asks nothing else: it finds the website (nginx or its own Caddy), its domain and its network itself **(to confirm in the rehearsal)**.

### Expected output

In this order **(to confirm in the rehearsal; every line is from the installer's source, the values are the server's)**:

```
Checking the server
  …
  image source: the signed release of <version tag> in https://github.com/weudlll-cyber/seasonal-mini-games.git
  …
Starting the stack
  …
Done (<n> change(s)). Next steps:
  1. Open https://<website domain>/games/mini-games/ and sign in with your website account: …
  2. Become super admin (after that first sign-in):  sudo smg admin promote-super --name <your website name>
  The website's <nginx or caddy> already serves the route (<route file>).
  Backups run every night at 03:30 into /var/backups/smg/prod/; …
  Status: sudo smg status
```

The important line is the installer's own check through the website, which prints no manual step; a failed check ends with `STOP: installed, but the check through the website failed: …`.

### If the installer stops

Every stop is a `STOP:` line that says why; fix it and run **only the second command** again, the answers are kept.

| The line says                                                                                                    | What it means, and what to do                                                                                                                                                                                                                                                 |
| ---------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `the website does not serve Mini Games yet`                                                                      | Step 3 is missing. Run the command the line prints, then the installer again.                                                                                                                                                                                                 |
| `the Seasonal Entertainment website is not running on this server`                                               | The website is down or not on this server. Check `sudo ./deploy/install.sh --status`; do not go on.                                                                                                                                                                           |
| `ops bundle: it could not be downloaded.` / `ops bundle: its checksum is not the pinned one, so it is not used.` | The server cannot reach github.com over https, or the kit's tag in `ops/lib/kitops.sh` was not published: nothing was changed. The second is never to be worked around: the pin moves with a reviewed kit move (T475)                                                         |
| `the release image of <tag> was refused` / `<ref> is no released version`                                        | The tag has no signed release, or the package is private (operator guide §8). Nothing was changed. Fix the release; do not build on the server.                                                                                                                               |
| `the website's Caddy imports no routes folder` / `nginx has no routes folder`                                    | The website is older than the game's route. Update the website first (step 3).                                                                                                                                                                                                |
| `installed, but the check through the website failed`                                                            | The game runs, the route does not answer as it should. `sudo smg status`, `sudo smg logs app`.                                                                                                                                                                                |
| `destination path 'smg' already exists` (the clone)                                                              | A clone from an earlier try. Check it (`git -C smg log -1`, `git -C smg status --short`; `ls -d /opt/smg /etc/smg` must say "No such file"), then run only the install command. If `/opt/smg` exists, this is not a first install: read the last lines and "If a step fails". |

The clone in your home is not needed after a successful install; delete it with `rm -rf ~/smg` only once `sudo smg status` is healthy.

## 5. Check the status

**Where: server window.**

```
sudo smg status
```

Expected **(to confirm in the rehearsal)**: the containers `app` and `postgres` healthy; readiness ok; the last backup `none yet` (right until step 7) and the next at 03:30 UTC; maintenance off; sign-in `website`; the website's authorize endpoint answering; the account feed's last success; the proxy range matching (operator guide §7 step 1).

## 6. First checks in the browser

**Where: browser.**

1. Open `https://<website domain>/games/mini-games/` **signed out**. The games and the leaderboards show, and the small "← Seasonal Entertainment" is at the top left. At the bottom right: "Mini Games · <commit> · <build date>", the first seven characters of the release's commit.
2. Press **Sign in**. You go to the website's login and come back signed in with your website name.
3. Back on the server, make yourself super admin (**server window**):
   ```
   sudo smg admin promote-super --name <your website name>
   ```
   Then reload the games page: you are signed in again, now with the admin app. If it says nobody has that name, sign in first; if several members have it, use `--website-id <id>`.
4. Open the admin app; the settings load.
5. Open a match page: the chat is the website's room `mini-games`.
6. The website's list of open sign-ups reads `/games/mini-games/api/public/open-rounds` by itself; nothing to enter. A match shows there while it takes players and its host leaves "Show on the website" on.
7. **No test match on production unless the owner says so** (Bingo's rule of 2026-12-01; the Quick Test is a development part and does not exist in the image). The first real match is the practical check.

Everything here **(to confirm in the rehearsal)**.

## 7. The first backup

**Where: server window.**

```
sudo smg backup
```

It prints the file's name **(to confirm in the rehearsal)**. Then, **once**, the user that the PC pulls with (operator guide §5 step 1), also in the server window:

```
sudo adduser --disabled-password --gecos "" backup-pull
sudo usermod -aG smg-backup backup-pull
sudo install -d -m 700 -o backup-pull -g backup-pull /home/backup-pull/.ssh
sudo cp ~/.ssh/authorized_keys /home/backup-pull/.ssh/ && sudo chown backup-pull: /home/backup-pull/.ssh/authorized_keys
```

(If Bingo shares the server, `backup-pull` exists; add it to `smg-backup` with the second line only.) Then leave the server: `exit`.

## 8. Pull the backup and run the drill

**Where: new PC window**, not connected to the server.

The PC's pull script is already in `$HOME\SeasonalBackupTools\pull-backups.ps1` (the kit's, set up on 2026-12-02, operator guide §5 step 2). The ssh alias for it is named `mini-games` in the daily task; if your alias for this server has another name, change the task's `-Server` (operator guide §5 step 2).

```
powershell -ExecutionPolicy Bypass -File "$HOME\SeasonalBackupTools\pull-backups.ps1" -Server backup-pull@<alias> -RemoteDir /var/backups/smg/prod -Prefix smg -LocalDir "$HOME\SeasonalBackups\mini-games"
```

Expected: the newest file lands in `$HOME\SeasonalBackups\mini-games`, with a `download.log` beside it **(to confirm in the rehearsal)**. The drill proves the backup can be restored. Copy the key up for a moment, run the drill, delete the key:

```
scp $HOME\smg-age-key.txt <alias>:smg-age-key.txt
ssh -t <alias> "sudo smg restore --drill /var/backups/smg/prod/<file> --identity smg-age-key.txt; rm smg-age-key.txt"
```

Expected at the end: `drill passed` **(to confirm in the rehearsal)**. Then check that the key is gone:

```
ssh <alias> "ls smg-age-key.txt"
```

Expected: `ls: cannot access 'smg-age-key.txt': No such file or directory`. If the file is still there, delete it at once: `ssh <alias> "rm smg-age-key.txt"`.

**Enable the daily pull now.** The Windows task "Mini Games backups" (every day at 09:10, with `StartWhenAvailable`, pulling into `$HOME\SeasonalBackups\mini-games`) exists since 2026-12-02 but is **disabled**, because the game has no server yet. With this move onto the server it is enabled, in a PC window, after the first pull above worked and the alias in the task is the right one (operator guide §5 step 2):

```
Enable-ScheduledTask -TaskName 'Mini Games backups'
Start-ScheduledTask -TaskName 'Mini Games backups'
Get-ScheduledTaskInfo -TaskName 'Mini Games backups'
```

`LastTaskResult` 0 is fine, 1 means a file failed; the log is `$HOME\SeasonalBackups\mini-games\download.log`.

## 9. Hand over to the players

In the website's admin, make the game visible as the website's own guide says (its games list and who may host); this repository does not know the website's admin and **this step is to be written in the rehearsal**.

## A reboot is due

If apt prints "Pending kernel upgrade" during the install, a reboot is due some day. It restarts the website, the calls and the game together: plan it with the website at a quiet time, and check `sudo smg status` and the website's `--status` afterwards.

## If a step fails

**Where to look:**

- The installer names the check that failed: read its last lines.
- `sudo smg status`: what runs, its health, the sign-in mode, the last backup.
- `sudo smg logs app` (JSON lines; an error answer's `requestId` finds its request); `sudo smg logs migrate` for the database step.
- The website: `sudo /opt/seasonal-entertainment/deploy/install.sh --status`.

**Going back without losing the website:**

- **The install failed, or the game must go:** `sudo smg uninstall`, type `prod` when asked. It removes only the game: its containers, its data, its route file, and reloads the website's proxy. The website keeps running; the game's backups stay in `/var/backups/smg/`. Then install again from step 4.
- **A later update went wrong** (before `sudo smg confirm`): `sudo smg rollback`. If the update changed the database layout, the database goes back to before the update (operator guide §4 step 3).
- **The website's update in step 3 went wrong:** the website's guide, with the snapshot it printed or the backup from step 2.
- **The game's data must come back from a backup:** operator guide §5 steps 5 and 6 (`sudo smg restore <file> --identity <key file>`; on a new server `--force-env`, once, as the guide says).

## Reference

- Updating: `sudo smg update v<X.Y.Z>`, then `sudo smg confirm` (operator guide §4).
- What the game stores about a person, for the operator's privacy page: [PRIVACY-DATA.md](PRIVACY-DATA.md). A player downloads their own data from the account page.
- What is still open before the first production: [PROD-READINESS.md](PROD-READINESS.md).
- A rehearsal of this sheet against a throw-away server fills in every **(to confirm in the rehearsal)** and step 9.
