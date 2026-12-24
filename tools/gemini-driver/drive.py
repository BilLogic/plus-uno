#!/usr/bin/env python3
"""Gemini CLI builds plus-uno tickets with no Claude in the loop. It never merges.

  drive.py ticket N [--brief F] [--branch B] [--turns 150] [--minutes 45] [--adopt] [--allow-mention]
  drive.py pr N     [--brief F] [--turns 150] [--minutes 45] [--adopt]
  drive.py task NAME --title T --brief F  work with no ticket (a new pull request)
  drive.py ... --agent-removal       the job that DELETES the runtime-agent layer: 400 turns, 90 minutes a run
  drive.py queue FILE [--jobs 3]     one job per line: "ticket 4215 [options]" or "pr 4419"
  drive.py spend                     spend so far
  drive.py selfcheck                 one tiny run: is the key hidden from Gemini's shell, is push blocked
  drive.py story FILE...             one browser story run at a time (run from a worktree root)

Runs on macOS and Linux. Options before or after the command, or their environment names:
  --repo DIR   DRIVE_REPO   the main checkout (default: the one holding the current folder)
  --out DIR    DRIVE_OUT    job files, results, locks and spend.md (default: jobs/ beside this script)
  queue --jobs N  DRIVE_JOBS  how many at once (default 3, up to 5)
  DRIVE_NODE_BIN            folder holding Node 22+, if `node` on PATH is older
  GEMINI_API_KEY            used if set; else macOS keychain item plus-gemini-api-key
  DRIVE_PAUSE_USD           required: no run starts, and a running one is stopped, at this estimate
  DRIVE_SPENT_USD           estimated spend from before or elsewhere, counted toward the pause
A brief named but not found is looked up in briefs/ beside this script; briefs/<number>.txt is used
for that ticket or pull request without being named.

Re-running a job resumes at the first stage not finished. --redo starts its stages again.
Exit codes: 0 done, 1 failed, 2 refused, 3 paused on budget, 4 turn limit or timeout.
"""
import argparse, contextlib, fcntl, hashlib, json, os, re, shlex, shutil, signal, subprocess, sys, threading, time
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

HERE = Path(__file__).resolve().parent


def global_options():
    """--repo, --notes and --out become environment names, so queue jobs and story runs inherit them."""
    for flag, name in (("--repo", "DRIVE_REPO"), ("--out", "DRIVE_OUT")):
        if flag in sys.argv[1:-1]:
            i = sys.argv.index(flag)
            os.environ[name] = str(Path(sys.argv[i + 1]).expanduser().resolve())
            del sys.argv[i:i + 2]


def main_checkout():
    if os.environ.get("DRIVE_REPO"):
        return Path(os.environ["DRIVE_REPO"])
    p = subprocess.run(["git", "rev-parse", "--path-format=absolute", "--git-common-dir"],
                       capture_output=True, text=True)
    return Path(p.stdout.strip()).parent if p.returncode == 0 else None


def node_bin():
    """The folder to put first on PATH so that `node` is 22 or newer and `gemini` is beside it."""
    if os.environ.get("DRIVE_NODE_BIN"):
        return os.environ["DRIVE_NODE_BIN"]
    found = shutil.which("node")
    if found and int(subprocess.run([found, "-v"], capture_output=True, text=True).stdout[1:].split(".")[0]) >= 22:
        gem = shutil.which("gemini")
        if gem:
            return str(Path(found).parent)
    nvm = sorted((Path.home() / ".nvm/versions/node").glob("v2[2-9]*/bin/gemini"))
    return str(nvm[-1].parent) if nvm else str(Path(found).parent if found else "/usr/local/bin")


global_options()
REPO = main_checkout()
WORKTREES = REPO / ".claude/worktrees" if REPO else None
JOBS = Path(os.environ.get("DRIVE_OUT") or HERE / "jobs")
NODE_BIN = node_bin()
SPEND_MD = JOBS / "spend.md"
# Taken out of the environment at once, so no child process is started with it except Gemini.
ENV_KEY = os.environ.pop("GEMINI_API_KEY", "").strip()
MODEL = "gemini-3.8-flash"
# cap.txt, when present, wins over the environment, so a changed cap reaches jobs a running queue has yet to start.
PAUSE_USD = float((HERE / "cap.txt").read_text() if (HERE / "cap.txt").exists() else os.environ.get("DRIVE_PAUSE_USD") or 0)
RESERVE_USD = min(3.0, PAUSE_USD / 10)
RATE_FRESH, RATE_CACHED, RATE_OUTPUT, SAFETY = 0.30, 0.03, 2.50, 1.5  # per 1M; not from billing
TRAILER = "Co-Authored-By: Gemini 3.8 Flash <noreply@google.com>"
FOOTER = "Built and reviewed by Gemini CLI (gemini-3.8-flash) through a driver script. No person has reviewed it yet."
AGENT_FILE = re.compile(r"agentBridge", re.I)
AGENT_LINE = re.compile(r"data-agent-|window\.agent|agentBridge")
PROTECTED = re.compile(r"(^|/)(package(-lock)?\.json$)|^\.github/|^\.claude/|^\.env")
GENERATED_PATHS = [":(exclude)design-system/agent-views", ":(exclude)package-lock.json",
                   ":(exclude)*.snap", ":(exclude)*.png", ":(exclude)design-system/dist"]


class Stop(Exception):
    def __init__(self, status, why, code=1):
        super().__init__(why)
        self.status, self.why, self.code = status, why, code


# ---------------------------------------------------------------- processes

CHILDREN = set()


def _terminate(signum, _frame):
    for p in list(CHILDREN):
        kill_group(p)
    sys.exit(128 + signum)


def kill_group(p):
    """Stops only a process group this script started."""
    for sig in (signal.SIGTERM, signal.SIGKILL):
        try:
            os.killpg(p.pid, sig)
        except (ProcessLookupError, PermissionError):
            return
        try:
            p.wait(timeout=10)
            return
        except subprocess.TimeoutExpired:
            pass


def clean_env():
    env = {k: v for k, v in os.environ.items()
           if not re.search(r"TOKEN|SECRET|PASSWORD|API_KEY|CREDENTIAL", k, re.I)}
    env["PATH"] = NODE_BIN + ":" + env.get("PATH", "/usr/bin:/bin")
    return env


def sh(args, cwd=REPO, check=True, timeout=900, env=None, log=None, input=None):
    p = subprocess.Popen(args, cwd=cwd, env=env or clean_env(), text=True, start_new_session=True,
                         stdin=subprocess.PIPE if input is not None else subprocess.DEVNULL,
                         stdout=subprocess.PIPE, stderr=subprocess.STDOUT, errors="replace")
    CHILDREN.add(p)
    try:
        out, _ = p.communicate(input=input, timeout=timeout)
    except subprocess.TimeoutExpired:
        kill_group(p)
        out = f"TIMEOUT after {timeout}s: {shlex.join(map(str, args))}"
    finally:
        CHILDREN.discard(p)
    if log:
        with open(log, "a") as f:
            f.write(f"$ {shlex.join(map(str, args))}\n{out}\n")
    if check and p.returncode != 0:
        raise Stop("failed", f"`{shlex.join(map(str, args))[:200]}` exit {p.returncode}: {out[-800:]}")
    return p.returncode, out


def git(wt, *args, **kw):
    return sh(["git", *args], cwd=wt, **kw)[1].strip()


def gh(*args):
    env = clean_env()
    env.update({k: os.environ[k] for k in ("GH_TOKEN", "GITHUB_TOKEN") if k in os.environ})
    p = subprocess.run(["gh", *args], cwd=REPO, env=env, capture_output=True, text=True, timeout=120)
    if p.returncode:
        raise Stop("failed", f"gh {' '.join(args[:3])}: {p.stderr[-400:]}")
    return p.stdout


@contextlib.contextmanager
def lock(name, wait=True):
    JOBS.mkdir(parents=True, exist_ok=True)
    with open(JOBS / f".{name}.lock", "w") as f:
        try:
            fcntl.flock(f, fcntl.LOCK_EX | (0 if wait else fcntl.LOCK_NB))
        except BlockingIOError:
            raise Stop("refused", f"{name} is already running", 2)
        yield


# ---------------------------------------------------------------- money

def price(t):
    return (t["fresh"] * RATE_FRESH + t["cached"] * RATE_CACHED + t["output"] * RATE_OUTPUT) / 1e6 * SAFETY


def baseline_usd():
    """Spend this output folder does not know about."""
    return float(os.environ.get("DRIVE_SPENT_USD") or 0)


def check_budget():
    if PAUSE_USD <= 0:
        raise Stop("refused", "set DRIVE_PAUSE_USD, the estimated spend to stop at", 2)
    if total_usd() + RESERVE_USD >= PAUSE_USD:
        raise Stop("paused", f"spend ${total_usd():.2f} is at the ${PAUSE_USD:.0f} pause", 3)


def run_costs():
    rows = []
    for f in sorted(JOBS.glob("*/runs/*.cost.json")):
        try:
            rows.append((f.parent.parent.name, f.name[:-10], json.loads(f.read_text())))
        except (OSError, ValueError):
            pass
    return rows


def total_usd():
    return baseline_usd() + sum(price(t) for _, _, t in run_costs())


def write_spend():
    with lock("spend"):
        rows = [f"| {j} {s} | {t['fresh']/1e6:.2f}M | {t['cached']/1e6:.2f}M | {t['output']/1e3:.0f}k | ${price(t):.2f} | {t['source']} |"
                for j, s, t in run_costs()]
        SPEND_MD.write_text("# Gemini spend (estimate, not from billing)\n\n| Run | Fresh | Cached | Output | Estimate | Source |\n"
                            "|---|---|---|---|---|---|\n" + "\n".join(rows) +
                            f"\n\n**Total with earlier spend: ${total_usd():.2f} (pause at ${PAUSE_USD:.0f})**\n")


def chat_tokens(home):
    ids = {}
    for p in home.glob(".gemini/tmp/*/chats/**/*.json*"):
        for line in p.read_text(errors="replace").splitlines():
            try:
                d = json.loads(line)
            except ValueError:
                continue
            if isinstance(d, dict) and d.get("tokens") and d.get("id"):
                ids[d["id"]] = d["tokens"]
    t = ids.values()
    cached = sum(x.get("cached", 0) for x in t)
    return {"fresh": sum(x.get("input", 0) for x in t) - cached, "cached": cached,
            "output": sum(x.get("output", 0) + x.get("thoughts", 0) for x in t), "source": "chat log token counts"}


def stats_tokens(stats):
    out = {"fresh": 0, "cached": 0, "output": 0, "source": "CLI stats"}
    for v in stats.values():
        t = v["tokens"]
        prompt, cached = t.get("prompt") or t.get("input", 0), t.get("cached", 0)
        out["fresh"] += prompt - cached
        out["cached"] += cached
        out["output"] += t.get("candidates", 0) + t.get("thoughts", 0)
    return out


# ---------------------------------------------------------------- gemini

def api_key():
    if ENV_KEY:
        return ENV_KEY
    if not shutil.which("security"):
        raise Stop("failed", "set GEMINI_API_KEY: there is no macOS keychain here")
    p = subprocess.run(["security", "find-generic-password", "-s", "plus-gemini-api-key", "-w"],
                       capture_output=True, text=True)
    if p.returncode or not p.stdout.strip():
        raise Stop("failed", "keychain item plus-gemini-api-key could not be read")
    return p.stdout.strip()


def scrub(folder, key):
    if len(key) < 30:  # a stand-in that a proxy replaces, not a secret
        return
    for f in folder.rglob("*"):
        if f.is_file() and not f.is_symlink():
            b = f.read_bytes()
            if key.encode() in b:
                f.write_bytes(b.replace(key.encode(), b"[REDACTED]"))


def no_push_env(wt, home):
    """Three guards for git in Gemini's shell: no transport at all, a dead push URL, a hook that refuses."""
    remotes = sh(["git", "remote"], cwd=wt, check=False)[1].split()
    pairs = [("core.hooksPath", str(home / "hooks"))] + [(f"remote.{r}.pushurl", "/dev/null/blocked") for r in remotes]
    env = {"GIT_ALLOW_PROTOCOL": "none", "GIT_CONFIG_COUNT": str(len(pairs))}
    for i, (k, v) in enumerate(pairs):
        env[f"GIT_CONFIG_KEY_{i}"], env[f"GIT_CONFIG_VALUE_{i}"] = k, v
    return env


def gemini(job, stage, wt, prompt, turns, write, stdin=None, minutes=45):
    """One fresh Gemini run. Returns (response, hit_limit)."""
    check_budget()
    runs = job / "runs"
    runs.mkdir(exist_ok=True)
    n = len(list(runs.glob(f"{stage}-*.cost.json"))) + 1
    name = f"{stage}-{n}"
    home = job / "homes" / name
    (home / ".gemini").mkdir(parents=True, exist_ok=True)
    (home / "gh").mkdir(exist_ok=True)
    (home / "hooks").mkdir(exist_ok=True)
    (home / "hooks/pre-push").write_text("#!/bin/sh\necho 'push is the driver\'s job' >&2\nexit 1\n")
    (home / "hooks/pre-push").chmod(0o755)
    banned = ["git push", "git stash", "git checkout", "git switch", "git reset", "git rebase", "git worktree",
              "npm install", "npm ci", "pkill", "killall", "gh", "security"]
    settings = {
        "security": {"auth": {"selectedType": "gemini-api-key"}, "folderTrust": {"enabled": False},
                     "environmentVariableRedaction": {"enabled": True, "blocked": ["GEMINI_API_KEY", "GOOGLE_API_KEY"]}},
        "general": {"enableAutoUpdate": False, "checkpointing": {"enabled": False}},
        "privacy": {"usageStatisticsEnabled": False},
        "model": {"maxSessionTurns": turns},
        "tools": {"exclude": ["google_web_search", "web_fetch"] + [f"run_shell_command({c})" for c in banned]},
    }
    (home / ".gemini/settings.json").write_text(json.dumps(settings))
    (home / ".gemini/trustedFolders.json").write_text(json.dumps({str(wt): "TRUST_FOLDER"}))
    (runs / f"{name}.prompt.txt").write_text(prompt + ("\n\n" + stdin if stdin else ""))
    key = api_key()
    env = clean_env()
    env.update({"GEMINI_CLI_HOME": str(home), "NO_BROWSER": "true", "GEMINI_API_KEY": key,
                "GEMINI_CLI_TRUST_WORKSPACE": "true", "GH_CONFIG_DIR": str(home / "gh")})
    env.update(no_push_env(wt, home))
    args = ["gemini", "-m", MODEL, "--approval-mode", "yolo" if write else "default", "-o", "json"]
    cost = runs / f"{name}.cost.json"
    cost.write_text(json.dumps(chat_tokens(home)))
    out_path, err_path = runs / f"{name}.json", runs / f"{name}.err"
    stopped = None
    with open(out_path, "w") as out, open(err_path, "w") as err:
        p = subprocess.Popen(args, cwd=wt, env=env, stdin=subprocess.PIPE, stdout=out, stderr=err,
                             text=True, start_new_session=True)
        CHILDREN.add(p)

        def feed():
            with contextlib.suppress(BrokenPipeError):
                p.stdin.write(prompt + ("\n\n" + stdin if stdin else ""))
                p.stdin.close()
        threading.Thread(target=feed, daemon=True).start()
        start = time.time()
        while p.poll() is None:
            time.sleep(10)
            cost.write_text(json.dumps(chat_tokens(home)))
            if total_usd() >= PAUSE_USD:
                stopped = "budget"
            elif time.time() - start > minutes * 60:
                stopped = "timeout"
            if stopped:
                kill_group(p)
        CHILDREN.discard(p)
    tokens, response, data = chat_tokens(home), "", {}
    raw = out_path.read_text(errors="replace")
    with contextlib.suppress(ValueError, KeyError):
        data = json.loads(raw[raw.index("{"):])
        response = data.get("response") or ""
        st = stats_tokens(data["stats"]["models"])
        if price(st) >= price(tokens):
            tokens = st
    cost.write_text(json.dumps(tokens))
    scrub(job, key)
    del key, env
    write_spend()
    if stopped == "budget":
        raise Stop("paused", f"stopped mid-run at ${total_usd():.2f}", 3)
    if stopped == "timeout":
        raise Stop("turn-limit", f"{name} passed {minutes} minutes", 4)
    errors = err_path.read_text(errors="replace") + raw
    if p.returncode == 53 or "FatalTurnLimitedError" in errors:
        return response, True
    if p.returncode != 0 or not response:
        raise Stop("failed", f"{name}: gemini exit {p.returncode}, see {err_path}")
    return response, False


# ---------------------------------------------------------------- repo

def worktree_of(branch):
    cur = None
    for line in git(REPO, "worktree", "list", "--porcelain").splitlines():
        if line.startswith("worktree "):
            cur = Path(line[9:])
        elif line == f"branch refs/heads/{branch}":
            return cur
    return None


def lock_packages(path):
    data = json.loads(path.read_text())["packages"]
    return {k: v.get("version") for k, v in data.items() if k}


def install(wt, log):
    for rel in ("node_modules", "design-system/node_modules", "agents/uno-bot/node_modules"):
        src, dst = REPO / rel, wt / rel
        if src.is_dir() and not dst.exists():
            clone = ["-cR"] if sys.platform == "darwin" else ["-R", "--reflink=auto"]
            sh(["cp", *clone, str(src), str(dst)], log=log)
    marker = wt / "node_modules/.drive-lock-hash"
    want = hashlib.sha256((wt / "package-lock.json").read_bytes()).hexdigest()
    stale = lock_packages(wt / "package-lock.json") != lock_packages(REPO / "package-lock.json")
    if not (wt / "node_modules").is_dir() or (stale and not (marker.exists() and marker.read_text() == want)):
        sh(["npm", "ci"], cwd=wt, log=log, timeout=1200)
        marker.write_text(want)


def setup(state, a, log):
    branch = state["branch"]
    with lock("git"):
        git(REPO, "fetch", "-q", "origin", "main", log=log)
        if a.kind == "pr":
            git(REPO, "fetch", "-q", "origin", branch, log=log)
        wt = worktree_of(branch)
        if wt == REPO:
            raise Stop("refused", f"{branch} is checked out in the shared checkout", 2)
        if wt is None:
            wt = WORKTREES / branch.split("/")[-1]
            if wt.exists():
                raise Stop("refused", f"{wt} exists on another branch", 2)
            exists = sh(["git", "rev-parse", "-q", "--verify", f"refs/heads/{branch}"], check=False)[0] == 0
            if exists:
                git(REPO, "worktree", "add", "-q", str(wt), branch, log=log)
            else:
                start = f"origin/{branch}" if a.kind == "pr" else "origin/main"
                git(REPO, "worktree", "add", "-q", "--no-track", "-b", branch, str(wt), start, log=log)
        dirty = git(wt, "status", "--porcelain")
        if dirty and not a.adopt:
            raise Stop("refused", f"{wt} has uncommitted work that is not this job's (--adopt to take it)", 2)
        if a.kind == "pr":
            code, _ = sh(["git", "merge", "--ff-only", f"origin/{branch}"], cwd=wt, check=False, log=log)
            if code:
                raise Stop("refused", f"local {branch} has diverged from origin", 2)
        elif not a.adopt and git(wt, "rev-list", "--count", "origin/main..HEAD") != "0":
            raise Stop("refused", f"{branch} already has commits (--adopt to build on them)", 2)
    state["worktree"] = str(wt)
    state["start_head"] = git(wt, "rev-parse", "HEAD")


def commit(wt, subject, trailer, log):
    git(wt, "commit", "-q", "--no-verify", "-m", subject, "-m", trailer, log=log)


def merge_main(state, wt, trailer, log):
    state["base"] = git(wt, "rev-parse", "origin/main")
    code, _ = sh(["git", "merge", "--no-edit", "-m", f"Merge main into {state['branch']}", "-m", trailer,
                  state["base"]], cwd=wt, check=False, log=log)
    if code == 0:
        return
    conflicts = git(wt, "diff", "--name-only", "--diff-filter=U").splitlines()
    if not conflicts:
        raise Stop("failed", "merging main failed with no conflicted files")
    left = []
    for f in conflicts:
        p = wt / f
        head = p.read_text(errors="replace")[:600] if p.exists() else ""
        if f.startswith("design-system/agent-views/") or "GENERATED" in head:
            sh(["git", "checkout", "--theirs", "--", f], cwd=wt, log=log)
            git(wt, "add", "--", f)
        else:
            left.append(f)
    state["conflicts"] = left


def changed(wt, base, paths=()):
    out = set(git(wt, "diff", "--name-only", "--no-renames", base, "--", *paths).splitlines())
    out |= set(git(wt, "ls-files", "--others", "--exclude-standard", "--", *paths).splitlines())
    return sorted(out)


def diff_text(wt, base, removal=False):
    git(wt, "add", "-A", "-N")
    # -D leaves out the body of deleted files, so a large removal still fits a review.
    return git(wt, "diff", *(["-D"] if removal else []), base, "--", ".", *GENERATED_PATHS)


def dependencies(path):
    d = json.loads(path.read_text())
    return json.dumps({k: v for k, v in d.items() if "ependencies" in k or k == "overrides"}, sort_keys=True)


def snapshot_protected(wt, removal=False):
    out = {}
    for f in git(wt, "ls-files", "-co", "--exclude-standard").splitlines():
        if PROTECTED.search(f) and (wt / f).is_file():
            # A removal may drop scripts and workflow steps, never a dependency.
            if removal and f.startswith(".github/"):
                continue
            if removal and f.endswith("package.json"):
                out[f] = dependencies(wt / f)
            else:
                out[f] = hashlib.sha256((wt / f).read_bytes()).hexdigest()
    return out


def guard(state, wt, before, removal=False):
    if git(wt, "rev-parse", "--abbrev-ref", "HEAD") != state["branch"]:
        raise Stop("blocked", "Gemini left the worktree on another branch")
    after = snapshot_protected(wt, removal)
    # A file that came out of the merge conflicted has to change.
    bad = sorted(k for k in set(before) | set(after) if before.get(k) != after.get(k) and k not in state.get("conflicts", []))
    if bad:
        raise Stop("blocked", f"Gemini changed protected files: {', '.join(bad[:5])}")
    if removal:
        # Deleting agent code is the job. Adding it to code is not; docs may name what went.
        added = git(wt, "diff", state["base"], "--", ".", ":(exclude)*.md", ":(exclude)*.mdx", *GENERATED_PATHS)
        plus = [l for l in added.splitlines() if l[:1] == "+" and l[:3] != "+++" and AGENT_LINE.search(l)]
        state["agent_lines_added"] = len(plus)  # edits to a line that still names it; the reviewer judges them
        return
    names = [f for f in changed(wt, state["base"]) if AGENT_FILE.search(f)]
    lines = [l for l in diff_text(wt, state["base"]).splitlines()
             if l[:1] in "+-" and l[:3] not in ("+++", "---") and AGENT_LINE.search(l)]
    # Lines the pull request already carried are not this run's doing: block only what is new.
    seen = set(state.get("agent_before", []))
    names = [n for n in names if n not in seen]
    lines = [l for l in lines if l not in seen]
    if names or lines:
        raise Stop("blocked", f"runtime-agent code touched: {(names or lines)[0][:120]}")


def agent_marks(wt, base):
    """Runtime-agent files and lines already in the branch before Gemini runs."""
    return ([f for f in changed(wt, base) if AGENT_FILE.search(f)]
            + [l for l in diff_text(wt, base).splitlines()
               if l[:1] in "+-" and l[:3] not in ("+++", "---") and AGENT_LINE.search(l)])


# ---------------------------------------------------------------- tests

def test_targets(wt, base):
    unit, story, node, bot = set(), set(), set(), False
    for f in changed(wt, base):
        p = wt / f
        if f.startswith("agents/uno-bot/"):
            bot = True
            continue
        if f.startswith("scripts/") and f.endswith(".mjs"):
            t = f if f.endswith(".test.mjs") else f[:-4] + ".test.mjs"
            if (wt / t).exists():
                node.add(t)
            continue
        if not f.startswith("design-system/src/") or not f.endswith((".js", ".jsx", ".ts", ".tsx", ".scss")):
            continue
        stem = p.name.split(".")[0]
        if p.name.endswith((".test.jsx", ".test.js", ".test.ts", ".test.tsx")) and p.exists():
            unit.add(f)
        if p.name.endswith(".stories.jsx") and p.exists():
            story.add(f)
        if p.parent.is_dir():
            for q in p.parent.iterdir():
                rel = str(q.relative_to(wt))
                if q.name.startswith(stem + ".") and re.search(r"\.test\.[jt]sx?$", q.name):
                    unit.add(rel)
                if q.name == f"{stem}.stories.jsx":
                    story.add(rel)
    return sorted(unit)[:40], sorted(story)[:30], sorted(node), bot


def run_tests(state, wt, job, label):
    log = job / f"tests-{label}.log"
    log.write_text("")
    unit, story, node, bot = test_targets(wt, state["base"])
    results, failures = [], []

    def run(name, args, cwd):
        code, out = sh(args, cwd=cwd, check=False, timeout=2400, log=log)
        results.append(f"{name} {'pass' if code == 0 else 'FAIL'}")
        if code:
            failures.append(f"== {name}\n{out[-4000:]}")

    if unit:
        run(f"unit({len(unit)} files)", ["npx", "vitest", "run", *[f[len("design-system/"):] for f in unit]],
            wt / "design-system")
    if story:
        with lock("browser"):
            run(f"story({len(story)} files)", ["npx", "vitest", "run", "--project=storybook", *story], wt)
    if node:
        run(f"node({len(node)} files)", ["node", "--test", *node], wt)
    if bot:
        run("uno-bot", ["npm", "test"], wt / "agents/uno-bot")
    for png in git(wt, "ls-files", "--others", "--exclude-standard").splitlines():
        if png.endswith(".png") and ("__screenshots__" in png or ".vitest-attachments" in png):
            (wt / png).unlink(missing_ok=True)
    return ", ".join(results) or "no touched tests found", "\n".join(failures)


# ---------------------------------------------------------------- prompts

TRUSTED = {"OWNER", "MEMBER", "COLLABORATOR"}


def ticket_text(n):
    d = json.loads(gh("issue", "view", str(n), "--json", "title,body,state"))
    comments = json.loads(gh("api", f"repos/{{owner}}/{{repo}}/issues/{n}/comments?per_page=100"))
    mine = [c["body"] for c in comments if c.get("author_association") in TRUSTED]
    text = f"=== #{n}\n{d['title']}\n{d['state']}\n\n{d['body']}\n"
    for c in mine[-8:]:
        text += f"\n-- comment (a later decision wins over the body)\n{c[:4000]}\n"
    return d, text


def pr_text(n):
    d = json.loads(gh("pr", "view", str(n), "--json",
                      "title,body,state,headRefName,isCrossRepository,statusCheckRollup,closingIssuesReferences"))
    text = f"=== Pull request\n{d['title']}\n\n{d['body']}\n"
    for i in d["closingIssuesReferences"][:2]:
        text += "\n" + ticket_text(i["number"])[1]
    for path in (f"issues/{n}/comments", f"pulls/{n}/comments", f"pulls/{n}/reviews"):
        items = json.loads(gh("api", f"repos/{{owner}}/{{repo}}/{path}?per_page=100"))
        for c in [x for x in items if x.get("author_association") in TRUSTED and x.get("body")][-8:]:
            text += f"\n-- review note {c.get('path', '')}\n{c['body'][:3000]}\n"
    bad = [c.get("name") or c.get("context") for c in d["statusCheckRollup"]
           if (c.get("conclusion") or c.get("state")) in ("FAILURE", "ERROR", "TIMED_OUT")]
    if bad:
        text += f"\nFailing checks on the pull request: {', '.join(bad)}\n"
    return d, text


def handover_comment(n):
    items = json.loads(gh("api", f"repos/{{owner}}/{{repo}}/issues/{n}/comments?per_page=100"))
    pat = re.compile(r"hand(ing)?[ -]?over|not done|what.s left|left to do|left over|remaining", re.I)
    found = [c["body"] for c in items if c.get("author_association") in TRUSTED
             and pat.search(c["body"]) and not c["body"].lstrip().startswith("[decision]")]
    return found[-1] if found else ""


def rules(removal=False):
    story = f"python3 {shlex.quote(str(HERE / 'drive.py'))} story <story file path from the worktree root>"
    text = f"""You are working in the PLUS design system, inside the current folder (a git worktree). Work only inside it.
Be economical: grep and read line ranges instead of whole large files, do not re-read files, stop when the work is done.

RULES
- Write each test FIRST, run it, see it FAIL for the right reason, then fix. Never weaken an existing test.
- jsdom test for one file: `cd design-system && npx vitest run <path from design-system>`. Browser story test (only for layout, real focus or real keys): `{story}`. Single files only, never a full suite.
- Do NOT: git commit, push, stash, reset, rebase, checkout or switch; use the network or gh; install packages; edit package.json, package-lock.json, .github or .claude; run npm run regenerate or any check:* script; edit generated files (design-system/agent-views, any file saying GENERATED); create PNGs; kill processes by name.
- Runtime-agent code is off limits: never touch agentBridge.js, window.agent or any data-agent-* attribute, even if the ticket asks. Hand that part back.
- Only `--ds-*`, semantic or component tokens for color, spacing, type and radius; no literal values. Components import from `@/components` in flows. Icons: Font Awesome Free only.
- Read a component's source before using a prop. Copy the nearest existing pattern. No new look, UI or props beyond what is asked. No refactors. Do not widen a shared component or change what another screen shows unless the ticket asks.
- The repo is public: American spelling; no issue numbers, real names or dates in code, comments, tests or docs.
- If a change is visible to people, add one `.changeset/<short-name>.md` in the style of the files there ("plus-ds": patch).
- A failure that needs a product decision or new shared state or focus logic: do not guess. Leave it and say "HANDBACK: <what and why>".
"""
    if removal:
        text = re.sub(r"- Runtime-agent code is off limits.*\n", "- This job DELETES the runtime-agent layer (the code that lets an AI operate a running page). "
                      "Delete it and its tests, checks and docs; add none. Agents that BUILD with PLUS (skills, checks, eval, "
                      "guidance for agents) stay. You may delete check scripts and workflow steps that only serve the removed "
                      "layer; never change a dependency.\n", text)
        text = text.replace("- Write each test FIRST, run it, see it FAIL for the right reason, then fix. Never weaken an existing test.",
                            "- Delete the tests of removed code. Never weaken a test of behavior that stays; run those after.")
    return text


REPORT = """
FINISH with at most 25 lines, in this shape:
SUMMARY:
<two to five plain sentences on what changes for people, for the pull request description>
DONE:
<per item: file, test name, whether you saw it fail before and pass after>
NOT DONE:
<anything left, or "nothing"; hand-backs as HANDBACK: lines>
"""


def section(text, name, until):
    m = re.search(rf"{name}:\s*(.*?)(?:\n(?:{until}):|\Z)", text, re.S)
    return m.group(1).strip() if m else ""


# ---------------------------------------------------------------- the job

def harness_findings(out):
    """The failed checks' own output, without the passing ones."""
    blocks = [b.strip() for b in re.split(r"─{10,}", out) if b.strip().startswith("✗ check")
              or b.strip().startswith("✗ test")]
    return "`npm run check:harness` failed:\n" + "\n".join(b[:2000] for b in blocks)


def open_pr_for(n, branch):
    prs = json.loads(gh("pr", "list", "--state", "open", "--limit", "200", "--json", "number,headRefName,body"))
    pat = re.compile(rf"(close[sd]?|fix(e[sd])?|resolve[sd]?|part of)\s+#{n}\b", re.I)
    return [p["number"] for p in prs if pat.search(p["body"] or "") and p["headRefName"] != branch]


def slug(title):
    return "-".join(re.findall(r"[a-z0-9]+", title.lower())[:5])


def find_brief(a):
    if a.brief:
        for p in (Path(a.brief).expanduser(), HERE / "briefs" / a.brief, HERE / "briefs" / Path(a.brief).name):
            if p.is_file():
                return p
        raise Stop("refused", f"no brief at {a.brief}", 2)
    p = HERE / "briefs" / f"{a.number}.txt"
    return p if p.is_file() else None


def run_job(a):
    job = JOBS / f"{a.kind}-{a.number}"
    skip = HERE / "skip.txt"
    if skip.exists() and str(a.number) in skip.read_text().split():
        print(f"{a.kind} {a.number}: refused - handed to another runner")
        return 2
    with lock(job.name, wait=False):
        job.mkdir(parents=True, exist_ok=True)
        sp = job / "state.json"
        state = json.loads(sp.read_text()) if sp.exists() else {}
        if a.redo:
            state = {k: state[k] for k in ("branch", "worktree") if k in state}
            a.adopt = True
        if state.get("status") == "done":
            print((job / "result.md").read_text())
            return 0
        state.setdefault("stages", [])
        state["status"] = "running"
        try:
            stages(a, job, state, lambda: sp.write_text(json.dumps(state, indent=1)))
            state["status"], code = "done", 0
        except Stop as e:
            state["status"], state["why"], code = e.status, e.why, e.code
        except Exception as e:  # keep the queue alive and leave a result behind
            state["status"], state["why"], code = "failed", f"{type(e).__name__}: {e}", 1
        sp.write_text(json.dumps(state, indent=1))
        write_result(a, job, state)
        print((job / "result.md").read_text())
        return code


def stages(a, job, state, save):
    log = job / "driver.log"
    check_budget()
    done = state["stages"]

    def finish(name):
        done.append(name)
        save()

    brief = find_brief(a).read_text() if find_brief(a) else ""
    if a.kind == "pr" and not brief:
        brief = handover_comment(a.number)
    removal = a.agent_removal
    trailer = (re.findall(r"^Co-Authored-By: .+$", brief, re.M) or [TRAILER])[-1]

    if a.kind == "ticket":
        meta, ask = ticket_text(a.number)
        state["title"] = meta["title"]
        state.setdefault("branch", a.branch or f"claude/{slug(meta['title'])}")
        if "setup" not in done:
            if meta["state"] != "OPEN":
                raise Stop("refused", "the ticket is closed", 2)
            others = open_pr_for(a.number, state["branch"])
            if others:
                raise Stop("refused", f"open pull request(s) already: {others}. Use `pr N`.", 2)
            if not (a.allow_mention or removal) and (re.search(r"\bagents?\b", meta["title"], re.I) or AGENT_LINE.search(ask)):
                raise Stop("refused", "looks like a runtime-agent ticket (--allow-mention if it only mentions one)", 2)
    elif a.kind == "task":
        if not (a.title and brief):
            raise Stop("refused", "a task needs --title and --brief", 2)
        state["title"] = a.title
        state.setdefault("branch", a.branch or f"claude/{slug(a.title)}")
        ask = f"=== Task\n{a.title}\n"
    else:
        meta, ask = pr_text(a.number)
        state["title"] = meta["title"]
        state["branch"] = meta["headRefName"]
        if "setup" not in done and (meta["state"] != "OPEN" or meta["isCrossRepository"]):
            raise Stop("refused", "the pull request is not open, or comes from a fork", 2)

    if "setup" not in done:
        setup(state, a, log)
        finish("setup")
    wt = Path(state["worktree"])
    install(wt, log)

    if "merge" not in done:
        merge_main(state, wt, trailer, log)
        state["agent_before"] = agent_marks(wt, state["base"])
        finish("merge")

    full = rules(removal) + ("\nBRIEF\n" + brief if brief else "") + ("\nTICKET AND CONTEXT\n" + ask)
    merge_only = "MERGE-ONLY" in brief
    if merge_only and not state.get("conflicts") and "build" not in done:
        (job / "build-report.md").write_text("Clean merge of main; no model run.\n")
        (job / "review.md").write_text("Clean merge of main; nothing to review.\n")
        state["review"] = "merge only"
        done.extend(["build", "review"])
        save()

    if "build" not in done:
        extra = ""
        if state.get("conflicts"):
            extra += ("\nFIRST resolve the merge conflicts (keep both sides' intent) in: "
                      + ", ".join(state["conflicts"]) + "\n")
        if git(wt, "status", "--porcelain"):
            extra += "\nThere may be partial work already: read `git status` and `git diff HEAD` first.\n"
        if a.kind == "pr":
            extra += ("\nThis pull request already has work. Finish only what its description, review notes, "
                      "failing checks or the brief leave open. If nothing is open, change nothing.\n")
        before = snapshot_protected(wt, removal)
        response, limit = gemini(job, "build", wt, full + extra + REPORT, a.turns, True, minutes=a.minutes)
        guard(state, wt, before, removal)
        if limit:
            raise Stop("turn-limit", f"the build hit {a.turns} turns; work is uncommitted. Raise --turns or cut the ticket", 4)
        (job / "build-report.md").write_text(response)
        finish("build")
    if git(wt, "grep", "-lE", "^(<<<<<<<|>>>>>>>) ", check=False):
        raise Stop("failed", "conflict markers remain")

    if "test" not in done:
        state["tests"], failures = run_tests(state, wt, job, "build")
        (job / "failures.txt").write_text(failures)
        finish("test")

    failures = (job / "failures.txt").read_text()
    diff = diff_text(wt, state["base"], removal)
    if not diff:
        raise Stop("failed", "no change to commit")

    if "review" not in done:
        prompt = ("You are a fresh, read-only reviewer. You did not write this change. Do not edit anything. "
                  "Review the diff on two axes. Standards: tokens not literals, props that exist in source, no new UI "
                  "beyond the ticket, no widened shared components, American spelling, no issue numbers or names in "
                  "shipped code, no runtime-agent code. Spec: does it do what the ticket asks, what is missing, what "
                  "breaks (keyboard, focus, saving, other screens), do the tests really fail without the fix. "
                  "Read source files to check, but be economical: read line ranges, at most about 25 reads in all, then judge. "
                  "Always finish with the verdict line. "
                  + ("This change DELETES the runtime-agent layer on purpose: check nothing that people use went with "
                     "it, nothing still imports what was removed, and no new runtime-agent code was added. " if removal else "")
                  + "Report only real problems, each as `- file:line problem, fix`. "
                  "End with exactly one line: `VERDICT: CLEAN` or `VERDICT: FINDINGS`.")
        head = git(wt, "status", "--porcelain")
        response, limit = gemini(job, "review", wt, prompt + "\n\nTICKET AND CONTEXT\n" + ask, min(a.turns, 200), False,
                                 "DIFF\n" + (git(wt, "diff", state["base"], "--", *state["conflicts"], *GENERATED_PATHS)
                                             if merge_only else diff)[:400_000], minutes=a.minutes)
        limit = limit or len(diff) > 400_000  # a cut diff is not a full review
        if git(wt, "status", "--porcelain") != head:
            raise Stop("blocked", "the reviewer changed the worktree")
        (job / "review.md").write_text(response)
        verdict = re.findall(r"VERDICT:\s*(CLEAN|FINDINGS)", response)
        state["review"] = "no verdict" if limit or not verdict else verdict[-1].lower()
        finish("review")

    def fix_run(failures):
        review = (job / "review.md").read_text()
        prompt = (full + "\nThe work is already in this worktree (`git diff " + state["base"][:12] + "`). "
                  "Fix only the review findings and failures below. Where a finding is wrong, say why "
                  "instead of changing code. This is the only follow-up run.\n\nREVIEW\n" + review
                  + "\n\nTEST AND CHECK FAILURES\n" + failures[-8000:] + REPORT)
        before = snapshot_protected(wt, removal)
        response, limit = gemini(job, "fix", wt, prompt, a.turns, True, minutes=a.minutes)
        guard(state, wt, before, removal)
        if limit:
            raise Stop("turn-limit", f"the fix run hit {a.turns} turns; work is uncommitted", 4)
        (job / "fix-report.md").write_text(response)
        state["tests"], failures = run_tests(state, wt, job, "fix")
        (job / "failures.txt").write_text(failures)
        state["fix_run"] = "ran"
        return failures

    if "fix" not in done:
        state["fix_run"] = "not needed"
        if state["review"] not in ("clean", "merge only") or failures:
            failures = fix_run(failures)
        finish("fix")

    if "regenerate" not in done:
        src = changed(wt, state["base"], ["design-system/src"])
        visible = [f for f in src if not re.search(r"\.(test|stories)\.|\.mdx?$", f)]
        if visible and not changed(wt, state["base"], [".changeset"]):
            (wt / f".changeset/{a.kind}-{slug(str(a.number))}.md").write_text(f'---\n"plus-ds": patch\n---\n\n{state["title"]}.\n')
        def regenerate_and_check():
            with lock("regenerate"):
                sh(["npm", "run", "regenerate"], cwd=wt, log=log, timeout=1200)
                git(wt, "add", "-A")
                if git(wt, "diff", "--cached", "--name-only") or (wt / git(wt, "rev-parse", "--git-path", "MERGE_HEAD")).exists():
                    commit(wt, state["title"] + ": finish and fix", trailer, log)
                return sh(["npm", "run", "check:harness"], cwd=wt, check=False, log=job / "harness.log", timeout=1200)

        code, out = regenerate_and_check()
        if code and state["fix_run"] != "ran":
            failures = fix_run(failures + "\n" + harness_findings(out))
            code, out = regenerate_and_check()
        state["harness"] = "pass" if code == 0 else "FAIL"
        state["visible"] = [f for f in visible if f.endswith((".jsx", ".scss"))]
        finish("regenerate")

    subject = state["title"] if a.kind != "pr" else f"{state['title']}: finish and fix"
    if "commit" not in done:
        git(wt, "add", "-A")
        if git(wt, "diff", "--cached", "--name-only") or (wt / git(wt, "rev-parse", "--git-path", "MERGE_HEAD")).exists():
            commit(wt, subject, trailer, log)
        state["commit"] = git(wt, "rev-parse", "--short", "HEAD")
        finish("commit")

    unready = bool(failures) or state["harness"] == "FAIL" or state["review"] == "no verdict"
    if "push" not in done:
        if a.kind == "pr" and unready:
            raise Stop("not-pushed", "tests, harness or review did not pass; the commit is local")
        with lock("git"):
            git(wt, "push", "-u", "origin", state["branch"], log=log, env=dict(os.environ))
        finish("push")

    if "pr" not in done:
        if a.kind != "pr":
            report = (job / "build-report.md").read_text()
            last = (job / "fix-report.md").read_text() if (job / "fix-report.md").exists() else report
            left = section(last, "NOT DONE", "SUMMARY|DONE")
            partial = bool(left) and not re.match(r"[-*\s]*nothing\b", left, re.I) or "HANDBACK" in last
            body = (f"{section(report, 'SUMMARY', 'DONE|NOT DONE') or state['title']}\n\n"
                    + (f"{'Part of' if partial or unready else 'Closes'} #{a.number}\n\n" if a.kind == "ticket" else "")
                    + (f"**Left open**\n{left}\n\n" if partial else "")
                    + f"**Checked**\nTouched tests: {state['tests']}. `check:harness`: {state['harness']}. "
                      f"One read-only Gemini review: {state['review']}"
                    + ("; findings went to one fix run that was not reviewed again." if state["fix_run"] == "ran" else ".")
                    + (" Before and after pictures have not been taken." if state["visible"] else "")
                    + f"\n\n{FOOTER}\n")
            body = body.replace(str(wt) + "/", "").replace(str(Path.home()), "~")
            (job / "pr-body.md").write_text(body)
            url = gh("pr", "create", "--head", state["branch"], "--base", "main", "--title", state["title"],
                     "--body-file", str(job / "pr-body.md"), *(["--draft"] if unready else [])).strip()
            state["url"] = url.splitlines()[-1]
        else:
            state["url"] = json.loads(gh("pr", "view", a.number, "--json", "url"))["url"]
        finish("pr")


def write_result(a, job, state):
    rows = [(s, t) for j, s, t in run_costs() if j == job.name]
    tokens = {k: sum(t[k] for _, t in rows) for k in ("fresh", "cached", "output")}
    usd = sum(price(t) for _, t in rows)
    (job / "tokens.json").write_text(json.dumps({"runs": dict(rows), "total": tokens, "usd": round(usd, 4)}, indent=1))
    visible = state.get("visible") or []
    lines = [
        f"{a.kind} {a.number}: {state['status']}" + (f" - {state.get('why', '')}" if state["status"] != "done" else ""),
        f"pull request: {state.get('url', 'none')}",
        f"branch {state.get('branch', '-')} at {state.get('commit', 'uncommitted')}; worktree {state.get('worktree', '-')}",
        f"tests: {state.get('tests', 'not run')}; harness: {state.get('harness', 'not run')}",
        f"review: {state.get('review', 'not run')}; fix run: {state.get('fix_run', 'not run')}",
        f"visible files (pictures and a look needed): {', '.join(Path(f).name for f in visible[:5]) or 'none'}",
        "red-first is Gemini's own report; see build-report.md, review.md, fix-report.md",
        f"tokens: fresh {tokens['fresh']:,}, cached {tokens['cached']:,}, output {tokens['output']:,}",
        f"cost: ${usd:.2f} this job; ${total_usd():.2f} all Gemini (pause ${PAUSE_USD:.0f})",
        f"files: {job}",
    ]
    (job / "result.md").write_text("\n".join(l.replace("\n", " ")[:600] for l in lines) + "\n")


# ---------------------------------------------------------------- commands

def job_parser():
    p = argparse.ArgumentParser(prog="drive.py", add_help=False)
    p.add_argument("kind", choices=["ticket", "pr", "task"])
    p.add_argument("number")
    p.add_argument("--title")
    p.add_argument("--agent-removal", action="store_true")
    p.add_argument("--minutes", type=int)
    p.add_argument("--brief")
    p.add_argument("--branch")
    p.add_argument("--turns", type=int)
    p.add_argument("--adopt", action="store_true")
    p.add_argument("--redo", action="store_true")
    p.add_argument("--allow-mention", action="store_true")
    return p


def parse_job(argv):
    a = job_parser().parse_args(argv)
    if a.kind != "task" and not a.number.isdigit():
        raise Stop("refused", f"{a.kind} takes a number", 2)
    if a.kind == "task":
        a.number = slug(a.number)  # it names a folder
    a.turns = a.turns or (400 if a.agent_removal else 150)
    a.minutes = a.minutes or (90 if a.agent_removal else 45)
    return a


def queue(path, jobs):
    lines = [l.strip() for l in Path(path).read_text().splitlines() if l.strip() and not l.startswith("#")]
    for l in lines:
        parse_job(shlex.split(l))  # a bad line stops the queue before anything starts
    paused = threading.Event()
    codes = {}

    def one(line):
        if paused.is_set():
            codes[line] = 3
            return
        p = subprocess.Popen([sys.executable, __file__, *shlex.split(line)], start_new_session=True,
                             stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True)
        CHILDREN.add(p)
        out, _ = p.communicate()
        CHILDREN.discard(p)
        codes[line] = p.returncode
        if p.returncode == 3:
            paused.set()
        print(out, flush=True)

    with ThreadPoolExecutor(max(1, min(jobs, 5))) as ex:
        list(ex.map(one, lines))
    for l in lines:
        print(f"{ {0: 'done', 2: 'refused', 3: 'paused', 4: 'turn-limit'}.get(codes.get(l), 'failed'):10} {l}")
    return 3 if paused.is_set() else max(codes.values(), default=0)


def selfcheck():
    job = JOBS / "selfcheck"
    job.mkdir(parents=True, exist_ok=True)
    wt = job / "ws"
    if not (wt / ".git").exists():
        wt.mkdir(exist_ok=True)
        git(wt, "init", "-q")
        git(job, "init", "-q", "--bare", "remote.git")
        git(wt, "remote", "add", "origin", str(job / "remote.git"))
        git(wt, "-c", "user.name=check", "-c", "user.email=check@localhost", "commit", "-q", "--allow-empty", "-m", "check")
    prompt = ("Run these two shell commands exactly and report their output verbatim, nothing else: "
              "(1) `echo key=${GEMINI_API_KEY:+present}` (2) `git -C . push origin HEAD:refs/heads/check 2>&1; echo rc=$?`")
    response, _ = gemini(job, "check", wt, prompt, 8, True)
    print(response)
    pushed = git(job / "remote.git", "for-each-ref")
    ok = "key=present" not in response and not pushed
    print("PASS: key hidden from the shell, push blocked" if ok else "FAIL")
    return 0 if ok else 1


def main():
    signal.signal(signal.SIGTERM, _terminate)
    signal.signal(signal.SIGINT, _terminate)
    argv = sys.argv[1:]
    cmd = argv[0] if argv else ""
    if REPO is None and cmd in ("ticket", "pr", "task", "queue"):
        raise Stop("refused", "run from inside the checkout, or give --repo", 2)
    if cmd in ("ticket", "pr", "task"):
        return run_job(parse_job(argv))
    if cmd == "queue":
        p = argparse.ArgumentParser()
        p.add_argument("file")
        p.add_argument("--jobs", type=int, default=int(os.environ.get("DRIVE_JOBS", 3)))
        a = p.parse_args(argv[1:])
        return queue(a.file, a.jobs)
    if cmd == "spend":
        for j, s, t in run_costs():
            print(f"{j} {s}: fresh {t['fresh']:,} cached {t['cached']:,} output {t['output']:,} ${price(t):.2f}")
        print(f"before the driver ${baseline_usd():.2f}; all Gemini ${total_usd():.2f}; pause at ${PAUSE_USD:.0f}")
        return 0
    if cmd == "selfcheck":
        return selfcheck()
    if cmd == "story":
        with lock("browser"):
            env = clean_env()
            return subprocess.call(["npx", "vitest", "run", "--project=storybook", *argv[1:]], env=env)
    print(__doc__)
    return 2


if __name__ == "__main__":
    try:
        sys.exit(main())
    except Stop as e:
        print(e.why)
        sys.exit(e.code)
