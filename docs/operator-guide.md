# Operator guide — installing and running Seasonal Mini Games on a VPS

Two ways to install, chosen by the installer's first question:

- **Standalone** — the games on their own domain (e.g. `games.example.org`) with their own HTTPS.
- **Website** — the games inside the Seasonal Entertainment website on the same server, at `https://<website domain>/games/mini-games/`, behind the website's own proxy.

The server builds nothing: it takes the app as the **signed release image** of a version tag from GitHub's container registry (`ghcr.io/weudlll-cyber/seasonal-mini-games`), checks the signature before it pulls, and refuses an image that was not signed by the release for that very commit. The database and web server images (PostgreSQL, Caddy) come from Docker Hub, pinned by digest; the server needs no setting for that (`IMAGE_REGISTRY`, unset, means `docker.io`; GitHub's runners set it to the mirror `mirror.gcr.io`). Only a released version can be installed; **no version has been released yet** (section 8). Commands in grey boxes are typed exactly as shown; `<…>` is replaced by your value.

## 1. What to prepare

1. **A VPS** with Ubuntu 24.04. Good size: 4 CPU, 8 GB RAM, 100 GB disk. Smallest that works: 2 CPU, 4 GB RAM, 20 GB free disk.
2. **An SSH key** on your Windows PC (skip if you have one). In PowerShell:
   ```
   ssh-keygen -t ed25519
   ```
   Press Enter for the default file. When you order the VPS, give the provider the content of `C:\Users\<you>\.ssh\id_ed25519.pub` as your SSH key (or, later, add that line to `/root/.ssh/authorized_keys` on the server).
3. **An age key for the backups.** Backups are encrypted so that only you can open them. In PowerShell:
   ```
   winget install FiloSottile.age
   age-keygen -o $HOME\smg-age-key.txt
   ```
   It prints a line `Public key: age1…`; the installer asks for that public key. **Keep `smg-age-key.txt` safe and never leave it on the server**: without it no backup can be opened; with it anyone can, and the backups also hold the game's secret keys. (If you run Bingo too, you may use the same key for both.)
4. **Standalone only: a domain** (e.g. `games.example.org`) with an **A record** pointing at the VPS's IPv4 address (and an AAAA record for IPv6 if the VPS has one). Set it before installing; HTTPS certificates come automatically once the name points at the server. Without a domain you can install on the bare IP address, but browsers then warn about the certificate. A CAA record allowing Let's Encrypt (`0 issue "letsencrypt.org"`) and DNSSEC, if your registrar offers it, are good additions.
5. **Website only:** the Seasonal Entertainment website must already run on this VPS with Mini Games switched on (its `docs/DEPLOYMENT.md`; section 3, step 2).
6. **If your provider has a firewall of its own,** it must allow your SSH port, 80 and 443.

## 2. Install — standalone

1. Log in to the VPS from PowerShell:
   ```
   ssh root@<VPS address>
   ```
2. Fetch the installer and run it (the one install command):
   ```
   git clone -b v1.0.0 https://github.com/weudlll-cyber/seasonal-mini-games.git smg && sudo bash smg/ops/install.sh
   ```
   It installs the release you cloned (`-b <version tag>`; `--ref <version tag>` overrides it, and a re-run keeps the ref of the last install, DECISIONS T244). A branch or commit without a release is refused. It installs the pinned `cosign` (the signature check) once.
3. Answer the questions: **standalone**; environment **prod**; your **domain** (or the IP address); your **age public key** (`age1…`). After taking the image it asks your **e-mail address** (for the certificates and as the server's contact), unless the server already has one in `/etc/seasonal/operator.env`, which every Seasonal installer shares. For an unattended run every answer is a flag (top of `ops/install.sh`; `--email <address>`), with `--yes`.
4. Wait until it says **Done**. It installs Docker if needed, takes and checks the release image, sets up the database, starts everything and checks that it answers. It also secures the server: a firewall that allows your SSH port, 80 and 443, automatic security updates, and fail2ban against password guessing on SSH.
5. **SSH is yours to set.** The installer says whether root and password login are allowed and changes nothing. Recommended: keys only (`PasswordAuthentication no`), no root login (`PermitRootLogin no` in `/etc/ssh/sshd_config`); work as your own user with `sudo`. Before turning root login off, check that your own user can log in and use `sudo`.
6. **Create the first admin:**
   ```
   sudo smg admin create-super
   ```
   It asks for e-mail, display name (3–24 letters, digits, `_`, `.` or `-`) and a password of at least 12 characters (not shown while you type). This account can host matches and open the admin app.
7. Open `https://<your domain>/`.

Behind another proxy (your own nginx or Caddy): examples in `ops/examples/`.

## 3. Install — inside the Seasonal Entertainment website

1. Log in to the VPS (`ssh root@<VPS address>`).
2. **Switch Mini Games on in the website** (once). In the website's checkout on the same server (usually `/opt/seasonal-entertainment`):
   ```
   cd /opt/seasonal-entertainment && sudo ./deploy/install.sh --update --mini-games
   ```
   Answer **yes** to its Mini Games question. The website then serves its sign-in check for the games, makes the sync token for the account feed and prepares its proxy for the game's route.
3. Run the same command as in section 2:
   ```
   git clone -b v1.0.0 https://github.com/weudlll-cyber/seasonal-mini-games.git smg && sudo bash smg/ops/install.sh
   ```
4. Answer the questions: **website**; environment **prod**; your **age public key** (`age1…`). Nothing else is asked: the installer finds the website (its own Caddy or nginx), its domain, its network and what the website prepared. It asks for the domain or the network only if it cannot tell.
5. Wait until it says **Done**. It installs Docker if needed, takes the release image, starts the app, and writes the game's route into the website's proxy: `/etc/seasonal/routes/mini-games.conf` for nginx, `mini-games.caddy` in the website's Caddy routes folder for Caddy (0600, it holds the proxy secret). It checks the website's configuration (`nginx -t` or `caddy validate`), reloads it and checks through the website that the games, the sign-in and the chat room `mini-games` answer. You edit no file of the website, there is no step afterwards, and the server's security stays the website's.
6. If the installer stops with "the website does not serve Mini Games yet", step 2 is missing: run the command it prints, then the installer again (it keeps your answers).
7. Open `https://<website domain>/games/mini-games/` and sign in with your website account. Players sign in only through the website. Its admins are the game's admins, and members it lets start games may host. Guests can watch matches and leaderboards. The chat is the website's room `mini-games`. Only the website shows the games in a frame.
8. **Make yourself the super admin,** after that first sign-in:
   ```
   sudo smg admin promote-super --name <your website name>
   ```
   or, by your website user id, `sudo smg admin promote-super --website-id <id>`. The name is your website name or the name the games show (a number is added when another player has it); upper and lower case do not matter. Reload the games page: you are signed in again, now with the admin app. It says what it did, or why not: nobody with that id or name has signed in to the games yet (sign in first), several members have that name (use `--website-id`; it lists their ids), or the account is suspended. The super admin role stays at every later sign-in: the website's roles only decide game admin and host rights. (A local account cannot sign in on a website install, so `create-super` refuses there.)
9. Nothing to enter for the website's list of open sign-ups: the website reads Mini Games' status at `/games/mini-games/api/public/open-rounds` on its own origin, a path it derives itself (spec 07 §8). A match appears there while it takes players and its host leaves "Show on the website" on; a Quick Test never does.

**Next to Seasonal Bingo Royale on one server.** Both can be installed as the website type on the same server, in either order. Nothing is shared:

|                                         | Seasonal Mini Games                                 | Seasonal Bingo Royale                      |
| --------------------------------------- | --------------------------------------------------- | ------------------------------------------ |
| Install root, config, backups           | `/opt/smg`, `/etc/smg`, `/var/backups/smg`          | `/opt/sbr`, `/etc/sbr`, `/var/backups/sbr` |
| CLI                                     | `smg`                                               | `sbr`                                      |
| Compose project, containers, volumes    | `smg-prod` (`smg-prod-app-1`, `smg-prod_pgdata`, …) | `sbr-prod`                                 |
| Name on the website's network, app port | `smg-mini-games-prod:3100`                          | `sbr-bingo-prod:3000`                      |
| Behind nginx: loopback port, subnet     | `127.0.0.1:3920`, `172.30.250.0/24`                 | `127.0.0.1:3900`, `172.30.249.0/24`        |
| Website route and route file            | `/games/mini-games/`, `mini-games.conf` / `.caddy`  | `/games/bingo/`, `bingo.conf` / `.caddy`   |
| Backup group and timer                  | `smg-backup`, `smg-backup@prod.timer`               | `sbr-backup`, `sbr-backup@prod.timer`      |

Two **standalone** installs cannot share a server: both need ports 80 and 443, and the installer refuses when they are taken. A standalone Bingo and a website-type Mini Games cannot share a server either, because the website needs 80 and 443 too.

## 4. Update

1. Update to a newer release (its version tag):
   ```
   sudo smg update v1.1.0
   ```
   It takes and checks that release's image, waits up to 10 minutes for running rounds to end (`--now` restarts at once; running rounds then resume from their event log, with their cooldowns and Frost-held answers), takes a backup and a plain database dump for a rollback, installs the new version's files and starts it (the games are away for a few seconds). A second update is refused until you confirmed or rolled back this one.
2. All good? Confirm it, which deletes the plain dump (it is not encrypted) and frees the old image:
   ```
   sudo smg confirm
   ```
3. Something wrong after an update (before `smg confirm`)?
   ```
   sudo smg rollback
   ```
   It asks, takes a backup of the current state, and goes back to the version before, with its files and settings. **If the update changed the database layout, the database goes back to the moment before the update: accounts, matches and points since then are lost** (they stay in the backup it took first). Without a layout change the data stays as it is.
4. Before a planned update you can stop new matches and rounds: `sudo smg maintenance on` (running rounds finish), and afterwards `sudo smg maintenance off`.
5. Which version runs? Every game page ends with a small line at its bottom right, "Mini Games · <commit> · <build date>": the first seven characters of the release's commit, and the day its image was built.
6. **Only for a server installed before 2026-11-26:** its first update runs the older command, which does not install the new files. After it, fetch the new source and run the installer once more; it keeps your answers, takes a backup and sets up the database's two roles:
   ```
   git -C smg pull && sudo bash smg/ops/install.sh --yes
   ```

Running the installer again at any time keeps the secrets and your earlier answers and changes only what you changed; it never switches between standalone and website without asking. One environment per server for now: a staging install needs its own VPS, and the installer refuses a second environment on the same server.

## 5. Backup, restore and the drill

The server makes an encrypted backup every night at 03:30 in `/var/backups/smg/prod/` and keeps the 14 newest plus one a week for 8 more weeks. Each holds the database, the uploads and the game's two secret keys: `SMG_ROUND_KEY`, which seals the seeds of running rounds, and `SMG_RECOVERY_KEY`, which keys the stored two-factor recovery codes. The scripts are the shared kit's. The files belong to the group `smg-backup`, so a normal user can pull them; root login over SSH can stay off.

1. Once, on the server: a user for pulling, in the group `smg-backup`, with your SSH key:
   ```
   sudo adduser --disabled-password --gecos "" backup-pull
   sudo usermod -aG smg-backup backup-pull
   sudo install -d -m 700 -o backup-pull -g backup-pull /home/backup-pull/.ssh
   sudo cp ~/.ssh/authorized_keys /home/backup-pull/.ssh/ && sudo chown backup-pull: /home/backup-pull/.ssh/authorized_keys
   ```
   (With Bingo on the same server, the same user can also be in `sbr-backup`.)
2. **Pull the new ones to your PC** (the owner's standard, kit OPERATIONS "Backups on the owner's PC", K133). Every command is typed in a **PC window** (PowerShell on your own computer). The pull script is the kit's `ops/pull-backups.ps1`, kept in `C:\Users\<you>\SeasonalBackupTools\`; the backups go to `C:\Users\<you>\SeasonalBackups\mini-games\`, the 30 newest stay there (older ones are removed on the PC only, never on the server, and none after a run that missed a file), and each run writes `download.log` beside them. A key that is not your default one goes through an SSH host alias in `C:\Users\<you>\.ssh\config` (with the address instead, the pull fails with `Permission denied (publickey)`):
   ```
   Host <alias>
       HostName <VPS address>
       User backup-pull
       IdentityFile C:\Users\<you>\.ssh\<key file>
       IdentitiesOnly yes
   ```
   Set up once (done on 2026-12-02; repeat it on a new PC, from the repository's folder):
   ```
   New-Item -ItemType Directory -Force "$HOME\SeasonalBackupTools" | Out-Null
   Copy-Item .\node_modules\@seasonal\kit\ops\pull-backups.ps1 "$HOME\SeasonalBackupTools\"
   ```
   A pull by hand:
   ```
   powershell -ExecutionPolicy Bypass -File "$HOME\SeasonalBackupTools\pull-backups.ps1" -Server backup-pull@<alias> -RemoteDir /var/backups/smg/prod -Prefix smg -LocalDir "$HOME\SeasonalBackups\mini-games"
   ```
   The daily task, "Mini Games backups" at 09:10 (after the website's 09:00 and Bingo's 09:05), with `StartWhenAvailable` so a PC that was off catches up. It is registered **disabled** until the game is on a server, with the alias `mini-games` (change `-Server` if yours is named otherwise):
   ```
   $script = "$HOME\SeasonalBackupTools\pull-backups.ps1"
   $action = New-ScheduledTaskAction -Execute 'powershell.exe' -Argument (
     "-NoProfile -ExecutionPolicy Bypass -File `"$script`" -Server backup-pull@mini-games " +
     "-RemoteDir /var/backups/smg/prod -Prefix smg -LocalDir `"$HOME\SeasonalBackups\mini-games`" " +
     "-Keep 30 -LogFile `"$HOME\SeasonalBackups\mini-games\download.log`"")
   $trigger = New-ScheduledTaskTrigger -Daily -At 09:10
   $settings = New-ScheduledTaskSettingsSet -StartWhenAvailable
   Register-ScheduledTask -TaskName 'Mini Games backups' -Action $action -Trigger $trigger -Settings $settings
   Disable-ScheduledTask -TaskName 'Mini Games backups'
   ```
   With the move onto the server: `Enable-ScheduledTask -TaskName 'Mini Games backups'` (GO-LIVE step 8). Check: `Get-ScheduledTaskInfo -TaskName 'Mini Games backups'` (`LastTaskResult` 0 is fine, 1 means a file failed) and `Get-Content "$HOME\SeasonalBackups\mini-games\download.log" -Tail 10`. On Linux or macOS: `/opt/smg/kit/ops/pull-backups.sh`, fetched from the server: `./pull-backups.sh backup-pull@<alias> /var/backups/smg/prod smg ~/SeasonalBackups/mini-games`.
3. A backup taken right now:
   ```
   sudo smg backup
   ```
4. **The drill:** check that a backup can really be restored (monthly is good): copy your key up for a moment, run the drill, delete the key:
   ```
   scp $HOME\smg-age-key.txt <you>@<VPS address>:smg-age-key.txt
   ssh -t <you>@<VPS address> "sudo smg restore --drill /var/backups/smg/prod/<file> --identity smg-age-key.txt; rm smg-age-key.txt"
   ```
   It restores into a throw-away database and compares every table's rows with the rows the backup carries; it ends with "drill passed".
5. **A restore on the same server** replaces the database and the uploads; it asks first. The same two commands, with `smg restore <file> --identity …` instead of `--drill`. It refuses a backup of another environment (a staging file on prod), or one whose keys differ from this server's, unless you add `--force-env`. On the same server the keys are the same.
6. **A restore on a new server** brings the old keys back too:
   1. Install as in section 2 or 3, with the same environment and age public key.
   2. Copy the backup file and, for a moment, your age key to the server:
      ```
      scp <file> $HOME\smg-age-key.txt <you>@<new VPS address>:
      ```
   3. On the new server:
      ```
      sudo smg restore <file> --identity smg-age-key.txt --force-env
      rm smg-age-key.txt
      ```
      `--force-env` is needed because the new server made keys of its own, and the restore refuses to replace a differing key file without it; the backup's keys then go into the settings before the app starts. Use it only with a backup of the same environment.
7. **A backup from before 2026-11-26** holds no keys: keep that server's `/etc/smg/prod.env` yourself for it. One made before 2026-11-25 (it holds `db.dump` and `uploads.tar` and no manifest) is refused as it is. Rewrite it once, on a computer with your age key and `age`, then restore the new file as above (use the environment it came from instead of `prod`, and your public key for `age1…`):
   ```
   mkdir old && age -d -i smg-age-key.txt <old file> | tar -C old -xf -
   cd old && mv uploads.tar vol-smg-prod_uploads.tar
   printf 'format=1\nprefix=smg\nenv=prod\n' > manifest.txt
   tar -cf - db.dump manifest.txt vol-smg-prod_uploads.tar | age -r age1… > ../smg-prod-converted.tar.age
   cd .. && rm -r old
   ```
8. On a development machine the drill runs against the dev database: `pnpm drill:dev` (with the dev stack up, `age` installed and `pnpm install` run).

## 6. Uninstall

1. Pull your backups to your PC first (section 5).
2. Remove the game:
   ```
   sudo smg uninstall
   ```
   It says what goes and asks you to type the environment's name (`prod`). It removes the containers, **the database and the uploads**, the nightly backup timer, the settings with the secrets, the route file in the website's proxy, and, with the server's last environment, the images, the `smg` command and `/opt/smg`.
3. **The backups stay** in `/var/backups/smg/`. Only this removes them too, for good:
   ```
   sudo smg uninstall --purge-backups
   ```

Kept in every case: Docker, the firewall and the other security settings, `/etc/seasonal/operator.env`, and the users and groups you made.

## 7. When something fails

1. **What runs?**
   ```
   sudo smg status
   ```
   The containers, readiness, the rounds running, the last and next backup (with a warning when the scheduled one failed), maintenance and, for website installs, the sign-in mode, whether the website's authorize endpoint answers, the account feed's last success and whether the proxy range still matches.
2. **The logs:**
   ```
   sudo smg logs app
   ```
   JSON lines; each request has an id that error answers carry as `requestId`. `sudo smg logs migrate` shows the database's migration step, which runs before the app; `postgres` and `caddy` work too. Docker keeps at most 5 × 20 MB per service, compressed. Optional on the server: Docker's `live-restore` (`/etc/docker/daemon.json`: `{ "live-restore": true }`).
3. **The installer stops** with a `STOP:` line that says why. Fix it and run it again; it keeps your answers.
4. **The app does not become ready** after an update: `sudo smg logs migrate`, then `sudo smg logs app`, and `sudo smg rollback`.
5. **A backup failed:** `journalctl -u smg-backup@prod`; then `sudo smg backup`.
6. **Keys.** Settings and secrets live in `/etc/smg/prod.env` (readable by root only). Keep `SMG_ROUND_KEY` as it is: a new key would make running rounds unrecoverable after a restart. Keep `SMG_RECOVERY_KEY` too: a new key would make the recovery codes issued under the old one stop working (the authenticator app keeps working).
7. **Watching it run:** the app serves Prometheus metrics at `/metrics` to scrapers on the server only; a request that came through a proxy gets 404. From the server: `sudo docker exec smg-prod-app-1 wget -qO- http://127.0.0.1:3100/metrics`. Worth watching: `smg_guess_ack_seconds` (a guess's answer time), `smg_round_queue_depth`, `smg_round_batch_seconds` (database commits), `smg_special_lag_seconds` and `smg_frost_delivery_lag_seconds` (timers running late), `smg_season_feed_age_seconds` (the In Season feed), `smg_http_requests_total` by status, and the Node process metrics. The full list is in the specification ([06 §4.6](spec/06-data-model-api-realtime.md)).
8. While `smg maintenance on` holds, opening a match or a round answers "The games are being updated"; running rounds finish.
9. Optional: Cloudflare in front for DDoS protection; then the app must trust Cloudflare's addresses (`SMG_TRUSTED_PROXIES` in `/etc/smg/prod.env`).

Not there yet: a first released version, e-mail sending, a maintenance page for players (maintenance already stops new matches and rounds).

## 8. Releases

A release is a version tag (`v1.0.0`) on a commit of `master` whose checks are green. GitHub then builds the image, signs it and publishes it (`.github/workflows/release.yml`); the signature is entered in Sigstore's public log, which names the repository.

**Once, after the first release:** open the image's package on GitHub (the repository's "Packages") and set its visibility to **public**, as the repository is. A package starts private, and the server would then need `docker login ghcr.io` with a token that may read packages.
