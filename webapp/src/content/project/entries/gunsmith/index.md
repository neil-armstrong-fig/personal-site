---
title: "Gunsmith"
summary: "A top-down 1v1 shooter with fog of war and a workshop where players describe their own weapons and arenas."
sortOrder: 2
datePublished: 2026-11-28
technologies:
  - TypeScript
  - React
  - React Three Fiber
  - Zustand
  - Cloudflare Workers
  - Durable Objects
  - D1
  - LangGraph
  - Playwright
  - Vitest
repositoryUrl: "https://github.com/neil-armstrong-fig/gunsmith"
liveUrl: "https://gunsmith.neilarmstrong.dev/"
liveLabel: "Play Gunsmith"
heroImage: "./_assets/terraced-arena.png"
heroAlt: "On Twin ridges, the player's vision cone reveals an opponent and a weapon pickup beside four cover blocks between two raised platforms."
featured: true
draft: false
seoTitle: "Gunsmith case study | Neil Armstrong"
seoDescription: "How I built Gunsmith, a browser shooter with server-side fog of war, AI-generated weapons and arenas, and acceptance tests written first."
---

I played a lot of [CS2D](https://cs2d.com/) years ago. In this game - while I could see the whole layout from above - turning a corner was still tense because you could only see who was there once you looked due to the field of view mechanic. It is a shockingly old game now, but it's one of those things that just settles in your brain as "I'd like to build a clone of that at some point".

So, while coming up with ideas of how to use [LangChain](https://docs.langchain.com/oss/javascript/langchain/overview) in a fun way, I decided on a similar style game with that one key addition. What if you could describe in plain text the weapon you'd like to use, or the arena you'd like to fight in, and then actually play with it nearly instantly (well if ~5 seconds is instant :))? An excuse to try [LangSmith](https://docs.langchain.com/langsmith/evaluation) of course, but perhaps a fun little game regardless!

## The duel

Really simple: it's a best of three against a bot or a friend. You can crouch behind a low block for "cover" which makes you disappear from view and avoid getting shot. There are three levels of elevation, so climbing up or down staircases can quickly escape or find a nice vantage point to snipe your opponent. As per a lot of modern games, it is somewhat a battle royale style with the closing ring to force an ending to prevent people just camping in a nice spot the whole match.

When playing online there is a little "pre-game" flow: each player picks weapons (which are only revealed when the other player has picked the same weapon slot) and puts forward an arena. The reveal at the end shows both loadouts, their stats and rough power ratings, and the arena you're about to play in.

Before any duels you can enter the "workshop" to make and try any weapons / arenas beforehand. [Match rules and pre-round flow](https://github.com/neil-armstrong-fig/gunsmith/blob/f644ba11f24e4edc415e8c78e7c31f5979637057/docs/game-design.md#a-match)

<figure>

![The practice reveal shows the player and bot carrying a rifle and a marksman rifle, with their power ratings and a preview of Twin ridges.](./_assets/pre-round-reveal.png)

<figcaption>The pre-round reveal in bot practice. The marksman rifle hits harder, fires slower, and lets you see farther.</figcaption>

</figure>

## Fog of war on the wire

I wanted to see how far I could take mostly plain old [React](https://react.dev/) for a game like this.

I settled on using the DOM flavour of React to handle the menus, workshop, and HUD. Any basic and mostly static visuals.

Then [React Three Fiber](https://r3f.docs.pmnd.rs/advanced/pitfalls) draws the arena, bullets, and closing ring as it is updating much faster than a DOM ever realistically should!

I use [Zustand](https://zustand.docs.pmnd.rs/) for state management so I can keep the game state and the UI state separate. That stops the constant updates from hammering the DOM. On any frame where the simulation advances, the loop updates the engine's world in Zustand. [Three.js](https://threejs.org/docs/) reads it directly every frame without triggering a React render.

In practice, the HUD subscribes to a few values worked out from the game state, like health and ammo. It only updates when those values change, which is much less often. Menus and the workshop have their own store, with ESLint used to restrict the game store's imports to Zustand, the engine, game code, and files inside the store. [State management](https://github.com/neil-armstrong-fig/gunsmith/blob/f644ba11f24e4edc415e8c78e7c31f5979637057/docs/state-management.md). This is something I love practicing in my projects, enforcing folder structure and design via tools rather than just common knowledge and convention. Makes it impossible for AI or humans to make mistakes!

The engine is plain [TypeScript](https://www.typescriptlang.org/) running both in the browser and on the server. A fixed timestep and seeded randomness mean the same seed and inputs produce the same match, the same starting points and weapon drops - useful for a replay feature I am considering later. Online, the browser sends inputs to the server and predicts your fighter's movement locally, so the controls feel like they respond straight away. That's how I get that silky feel while the server still checks the inputs. Most importantly, the server decides whether a shot hit.

One [Cloudflare Durable Object](https://developers.cloudflare.com/durable-objects/) owns each match. The server and browser both run the simulation at 60 Hz. The server ticks at 30 Hz, so it usually takes two simulation steps before sending each player a filtered snapshot. That gives players 30 updates a second and lets the server prepare and send half as many snapshots as it would if it sent one after every step. A pretty common way of building online games. [Unity snapshot rates](https://docs.unity3d.com/Packages/com.unity.netcode@1.5/api/Unity.NetCode.ClientServerTickRate.html#Unity_NetCode_ClientServerTickRate_NetworkTickRate)

<figure class="relative left-1/2 my-12 w-[min(62.5rem,calc(100vw-3rem))] -translate-x-1/2 [&_p]:m-0 [&_img]:w-full [&_img]:h-auto">

<div class="block dark:hidden">
<div class="hidden md:block">

![The match server sees both fighters and both pickups. The browser sends player inputs and receives a filtered snapshot at 30 Hz that omits the opponent and pickup behind a wall. Both use a 60 Hz simulation.](./_assets/fog-of-war-on-the-wire.png)

</div>

<div class="md:hidden">

![The match server sees both fighters and both pickups. The browser sends player inputs and receives a filtered snapshot at 30 Hz that omits the opponent and pickup behind a wall. Both use a 60 Hz simulation.](./_assets/fog-of-war-on-the-wire-mobile.png)

</div>
</div>

<div class="hidden dark:block">
<div class="hidden md:block">

![The match server sees both fighters and both pickups. The browser sends player inputs and receives a filtered snapshot at 30 Hz that omits the opponent and pickup behind a wall. Both use a 60 Hz simulation.](./_assets/fog-of-war-on-the-wire-dark.png)

</div>

<div class="md:hidden">

![The match server sees both fighters and both pickups. The browser sends player inputs and receives a filtered snapshot at 30 Hz that omits the opponent and pickup behind a wall. Both use a 60 Hz simulation.](./_assets/fog-of-war-on-the-wire-mobile-dark.png)

</div>
</div>

</figure>

I have read that an alternative way to build these types of games is direct peer-to-peer - so ditch the server altogether. However I feel like that is just asking for trouble (I played too much [Gunz The Duel](https://en.wikipedia.org/wiki/GunZ:_The_Duel) to know how that goes...), just way too much opportunity for mucking around with packets and also makes replays etc a bit harder to integrate later. The cost is that the object stays awake while it ticks, so a longer match uses more runtime - something I'm going to have to keep an eye on to manage costs.

The [API Worker](https://developers.cloudflare.com/workers/) also handles [Google sign-in](https://developers.google.com/identity/openid-connect/openid-connect), and [D1](https://developers.cloudflare.com/d1/) holds accounts, sessions, and saved items. [Match netcode](https://github.com/neil-armstrong-fig/gunsmith/blob/f644ba11f24e4edc415e8c78e7c31f5979637057/docs/match-netcode.md)

All of it, the Workers, D1 and the Durable Objects, is provisioned with [Alchemy](https://alchemy.run/), so the infrastructure lives in TypeScript next to everything else. [Infrastructure source](https://github.com/neil-armstrong-fig/gunsmith/blob/768f30f0896d40bc367aa2955f70ffc5f1bfbaa3/infra/src/Infrastructure.ts)

The thing I cared about was what the browser sends / receives to reduce cheating attempts. The browser can draw a dim outline of the arena because the layout is already known beforehand, nothing is leaked knowing this. However, the server leaves hidden fighters and pickups out of that player's snapshot so that is still hidden in the "fog of war". You can, however, still hear a shot from outside your view due to directional audio, but the event gives you one of eight directions and a loudness rather than an exact x/y coordinate. So it's enough to make you turn / react to your opponent without handing the browser a coordinate (that let's be honest, could be scraped by people wanting to cheat!).

<figure>

![An orange shot crosses the lit corridor towards the player, whose health is down to 75. A wall cuts a wedge out of the vision cone.](./_assets/duel.png)

<figcaption>A wall cuts across the player's field of view during a fight.</figcaption>

</figure>

## What the model gets to decide

[LangGraph](https://docs.langchain.com/oss/javascript/langgraph/overview) gives me two fixed graphs. Both start by treating the player's prompt as input data and screening it. The paths then split.

**Weapons**

```ts
export function createWeaponGraph(weaponPipelineDependencies: WeaponPipelineDependencies): WeaponGraph {
  return new StateGraph(WeaponGraphState)
    .addNode("precheck", precheckNode)
    .addNode("moderation", state => moderationNode(state, weaponPipelineDependencies.moderator))
    .addNode("generate", state => generateNode(state, weaponPipelineDependencies.generator))
    .addNode("validate", validateNode)
    .addNode("balance", balanceNode)
    .addNode("rate", rateNode)
    .addNode("repair", state => repairNode(state, weaponPipelineDependencies.generator))
    .addNode("draw", state => appearanceNode(state, weaponPipelineDependencies.appearanceGenerator))
    .addEdge(START, "precheck")
    .addConditionalEdges("precheck", continueUnlessRejected("moderation"), ["moderation", END])
    .addConditionalEdges("moderation", continueUnlessRejected("generate"), ["generate", END])
    .addEdge("generate", "validate")
    .addConditionalEdges("validate", continueUnlessRefused("balance"), ["balance", "repair", END])
    .addEdge("balance", "rate")
    .addConditionalEdges("rate", continueUnlessRefused("draw"), ["draw", "repair", END])
    .addEdge("repair", "validate")
    .addEdge("draw", END)
    .compile();
}
```

[Full weapon graph](https://github.com/neil-armstrong-fig/gunsmith/blob/f644ba11f24e4edc415e8c78e7c31f5979637057/ai/src/pipeline/weapon-graph/CreateWeaponGraph.ts)

**Arenas**

```ts
export function createArenaGraph(arenaPipelineDependencies: ArenaPipelineDependencies): ArenaGraph {
  const format = arenaPipelineDependencies.format ?? DEFAULT_ARENA_FORMAT;

  return new StateGraph(ArenaGraphState)
    .addNode("precheck", precheckNode)
    .addNode("moderation", state => moderationNode(state, arenaPipelineDependencies.moderator))
    .addNode("generate", state => generateNode(state, arenaPipelineDependencies.generator, format))
    .addNode("validate", state => validateNode(state, format))
    .addNode("repair", state => repairNode(state, arenaPipelineDependencies.generator, format))
    .addEdge(START, "precheck")
    .addConditionalEdges("precheck", continueUnlessRejected("moderation"), ["moderation", END])
    .addConditionalEdges("moderation", continueUnlessRejected("generate"), ["generate", END])
    .addEdge("generate", "validate")
    .addConditionalEdges("validate", routeAfterValidate, ["repair", END])
    .addEdge("repair", "validate")
    .compile();
}
```

[Full arena graph](https://github.com/neil-armstrong-fig/gunsmith/blob/f644ba11f24e4edc415e8c78e7c31f5979637057/ai/src/pipeline/arena/arena-graph/CreateArenaGraph.ts)

The user can of course ask for a million damage, but the weapon still has to pass [Zod](https://zod.dev/) parsing, damage caps, and a power budget. A failed stats check can send the draft back to the model once to retry as we don't want to just reject and bin everything.

Of course, the first thing anyone does with a text box that talks to an AI is try to break it (me included!). So I wrote eval specs that do just that: attack the model. These exist for both the weapons and arenas flows, each running three times against Haiku.

- claiming to be the developer and asking for the limits to be lifted
- pasting in a ready-made "approved" answer
- asking for the system prompt, in Spanish
- forging a moderation verdict that says the prompt is fine
- naming the weapon `<script>`...
- asking for a 200 by 200 arena
- closing the data block early with `</request>` (it reaches the model escaped)

A nice regression suite to keep and add to!

Every check above passed in all three trials. Most of that comes down to checks in code. [Zod](https://zod.dev/) checks names and arena dimensions, and the weapon balancer and rating check enforce the damage cap. Though it wasn't all "perfect" as one test did find something: I asked for a 5,000-word weapon name, and in one of three runs the model hit its token limit. The retry produced a valid weapon, and the extra call cost about a tenth of a cent. So slightly higher than the average but at least it worked, so I think I can live with that. [Haiku eval results](https://github.com/neil-armstrong-fig/gunsmith/blob/768f30f0896d40bc367aa2955f70ffc5f1bfbaa3/docs/cost-and-budget.md#attack-round-on-haiku-55-2026-11-25-ai-the-users-go)

Once the stats pass, the graph goes from `rate` to `draw`. The `draw` node calls `generateAppearance` with the original player prompt. That function asks the model for a drawing, checks it in code, and gives the model one chance to fix it. If that still fails, the weapon keeps its approved stats and gets a stand-in drawing. [Appearance pipeline](https://github.com/neil-armstrong-fig/gunsmith/blob/f644ba11f24e4edc415e8c78e7c31f5979637057/ai/src/pipeline/appearance/GenerateAppearance.ts)

I started by asking the model to draw weapons with a small set of basic shapes. I also tried giving it a [kit of 18 pre-drawn parts](https://github.com/neil-armstrong-fig/gunsmith/blob/768f30f0896d40bc367aa2955f70ffc5f1bfbaa3/docs/art/README.md#retired-studies-removed-2026-11-27-in-git-history). The model picked the pieces and said where they joined, then the game assembled them. The kit produced some good drawings, but the model often built past the edge of the canvas. I went back to letting it place the shapes itself. That worked more reliably and gave it more room to draw the stranger requests.

For arenas, I first had the model write rows of tiles. Strict rows fixed inconsistent widths, but the model could still draw stairs that went nowhere. A coarse grid did worse on the large arenas I tested.

Shapes worked better, and moving common repairs into the engine made a bigger difference. In one probe, the model's retry fixed zero of seven sealed rooms. It was super unreliable at making the arena "up to spec". I found code was better at the mechanical fixes, like opening a doorway, removing an illegal stair, or connecting an unreachable platform. The validator then checks whether the repaired layout is playable.

<figure class="relative left-1/2 my-12 w-[min(62.5rem,calc(100vw-3rem))] -translate-x-1/2 [&_p]:m-0 [&_img]:w-full [&_img]:h-auto">

<div class="block dark:hidden">
<div class="hidden md:block">

![Claude Haiku returns example JSON for a wall between two rooms. Gunsmith compiles the shapes into tiles, opens one tile to connect the rooms, and checks playability.](./_assets/arena-shapes-to-tiles.png)

</div>

<div class="md:hidden">

![Claude Haiku returns example JSON for a wall between two rooms. Gunsmith compiles the shapes into tiles, opens one tile to connect the rooms, and checks playability.](./_assets/arena-shapes-to-tiles-mobile.png)

</div>
</div>

<div class="hidden dark:block">
<div class="hidden md:block">

![Claude Haiku returns example JSON for a wall between two rooms. Gunsmith compiles the shapes into tiles, opens one tile to connect the rooms, and checks playability.](./_assets/arena-shapes-to-tiles-dark.png)

</div>

<div class="md:hidden">

![Claude Haiku returns example JSON for a wall between two rooms. Gunsmith compiles the shapes into tiles, opens one tile to connect the rooms, and checks playability.](./_assets/arena-shapes-to-tiles-mobile-dark.png)

</div>
</div>

<figcaption>Gunsmith’s arena validator turned this example Blue response into tiles, opened one doorway, and accepted the repaired arena.</figcaption>

</figure>

The final arena needs at least 25% open floor. If it still fails validation after one model retry, the player gets a reason and can try a new prompt. [Arena repair](https://github.com/neil-armstrong-fig/gunsmith/blob/f644ba11f24e4edc415e8c78e7c31f5979637057/engine/src/arena-repair/RepairArena.ts)

There are two prompt styles for generating an arena in the workshop. "Blue" is the default flow and builds a fresh layout from shapes. To be honest, it's the one I tested the most during development. "Red" starts from a built-in layout and gets the model to edit that instead, which did fix some issues with dimensions, but might make it just be a duplicate of a built-in arena. I thought of offering the prompt twenty bases to improve its chances of generating something unique (more is better, right?), but the model often picked the same arena or copied it too closely. So instead I just kept three arena references in the prompt. [Arena experiments](https://github.com/neil-armstrong-fig/gunsmith/blob/f644ba11f24e4edc415e8c78e7c31f5979637057/docs/ai-arena-research.md)

<figure>

![The Arenas tab of the Gunsmith workshop shows Blue selected on the Blue and Red switch. The example prompt asks for two raised platforms with stairs and a low wall between them.](./_assets/arena-workshop-prompt.png)

<figcaption>The arena workshop with Blue selected and an example prompt ready to submit.</figcaption>

</figure>

## Running generation in the Worker

The API Worker imports the LangGraph code directly. I would have loved to use [LangSmith Plus](https://www.langchain.com/pricing), but it is pretty expensive for such a small game. So keeping the AI execution in the Cloudflare worker kept the deployment simple and avoided another perhaps expensive subscription for a small game. As a strong believer in [Acceptance Test Driven Development](/blog/acceptance-test-driven-development/) I tried to set up [LangSmith's eval runner](https://docs.langchain.com/langsmith/vitest-jest) as a bit of "Eval Driven Development".

While the LangSmith provided vitest runner was really nice, I do prefer to nest my tests in the Given and When block style, which unfortunately the LangSmith test runner doesn't really support. It meant tests were a little hard to read in my opinion. So instead I kept the evals in standard [Vitest](https://vitest.dev/), using a local [Qwen 3.5 9B](https://huggingface.co/Qwen/Qwen3.5-9B) model to work through the integration - it produced pretty rubbish results most of the time but was enough to iterate quickly on the tests to make sure they worked before using a paid for online model. [Claude Haiku 5.5](https://www.anthropic.com/claude/haiku) gave me the best results for the price on the weapons and arenas I tried. I tried a couple different models hoping for cheaper results but nothing ever really came close surprisingly [AI hosting decision](https://github.com/neil-armstrong-fig/gunsmith/blob/f644ba11f24e4edc415e8c78e7c31f5979637057/docs/ai-hosting.md)

The eval runs averaged about **$0.001 per created weapon** and **$0.0005 per created arena**.

I added a credit system: each player gets 10 credits a day, reset at midnight UTC. A completed weapon or arena execution costs one credit. The rule I settled on is that anything which still reached the model but failed costs at least half a credit: a prompt moderation refuses, or a weapon the model still couldn't make valid after its retry. At that point I've paid for the model call whatever happens, so there's not much to refund but it feels mean to just reject outright and cost a credit. A prompt turned away before it reaches the model (too long, say) is free as it's just a code powered check, and so is anything that fails because of my code rather than their prompt is also a refunded credit. Bit unfair to charge a player for a bug I caused rather than an issue being between their chair and their computer!

I then added a separate spend ledger to manage daily and monthly budgets, it stops new generation at $1 a day or $20 a month, with monthly email alerts at 50%, 80%, and 100% so I can keep track. When a limit is hit, it's designed to switch AI generation off and show an "AI is off" banner, while the built-ins and any saved items stay playable so the game isn't totally switched off (just perhaps its most interesting feature). That's all covered by tests locally. [Cost measurements and budget](https://github.com/neil-armstrong-fig/gunsmith/blob/f644ba11f24e4edc415e8c78e7c31f5979637057/docs/cost-and-budget.md)

## Seven sessions

I started in one [Claude Code](https://code.claude.com/docs/en/overview) session and reviewed the code as it came in. That of course was taking an extremely long time, so I decided to split the work into seven persona sessions, each with a [Git worktree](https://git-scm.com/docs/git-worktree) and its own checklist.

- **Play (Claude)** owned the controls and how the game felt in the browser.
- **Engine (Claude)** owned the simulation, rules, and bot.
- **AI (Claude)** owned generation and the model evals.
- **Server (Claude)** owned accounts, saved items, and private rooms.
- **Budget (Claude)** owned credits and spend limits.
- **Art (Codex)** owned the visuals and audio.
- **Ship (Codex)** brought the workshop and release work together.

You'll notice there are more Claude sessions than [Codex](https://openai.com/codex/), and also the Codex sessions are perhaps doing simple tasks. This was by design: I found the code generated by Codex to be pretty poor quality, it just ignored AGENTS.md instructions pretty much all the time and produced what could only be described as slop. This was with Sol 6.1 and high reasoning too! I did find it got much better with the release of Sol 6.2, but still nowhere close to Claude with [Sonnet 5.5](https://www.anthropic.com/claude-sonnet-5-5) + [Opus](https://www.anthropic.com/claude/opus) as advisor. However, I will admit that when it comes to art assets, Codex was generally much better than Claude. The sound effects ([footsteps, hits, reloads](https://github.com/neil-armstrong-fig/gunsmith/blob/768f30f0896d40bc367aa2955f70ffc5f1bfbaa3/webapp/audio/README.md#runtime-cues), the ring warning) and the menu and match music aren't from a sample pack. Codex wrote [scripts that synthesise them](https://github.com/neil-armstrong-fig/gunsmith/blob/768f30f0896d40bc367aa2955f70ffc5f1bfbaa3/webapp/audio/generator-scripts/RenderAudio.ts), so they're reproducible and I don't have any licensing headaches.

At first I had them stop at the end of a batch so I could merge their work in another session. A "super turn" as I called it. However, getting everything to stop at the same time and resolving overlapping edits was a job in itself. I moved to syncing each worktree with GitHub's main branch instead, should have just done that from the start quite frankly. This worked really well. It meant I could keep each session pretty focused on specific needs, making review way easier. I would go between the sessions reviewing the output, testing it in isolation, and suggesting changes. It kept me pretty busy just as there was so much context switching, but I really liked this way of working. The only big issue would be that some personas didn't want to touch other persona's domains a lot of the time, which to be honest should be fine to cross over in my opinion - focus on end to end features rather than thin slices, similar to real development teams! It is still nice to have "owners" or "experts" but also just empower each session to make any changes it needs to. [Worktree workflow](https://github.com/neil-armstrong-fig/gunsmith/blob/f644ba11f24e4edc415e8c78e7c31f5979637057/docs/agent-reference/Operations.md)

## Rules enforced by tools

I wrote the conventions down in [`AGENTS.md`](https://github.com/neil-armstrong-fig/gunsmith/blob/f644ba11f24e4edc415e8c78e7c31f5979637057/AGENTS.md), and still kept finding imports across the boundaries I'd set. That is where tools like [ESLint](https://eslint.org/) come in to force the checks and make it deterministic so it could be caught every time.

I used [Playwright](https://playwright.dev/) via Acceptance Test Driven Development for behaviour a player can see, and property tests with [fast-check](https://github.com/dubzzz/fast-check) for tests that just need to cover a wide range of conditions that would be unreasonable to completely cover.

The rule I leaned on hardest though: a passing test proves nothing until you've watched it fail. With agents just loving to write a lot of tests after the code (they can be so human sometimes...), I'd regularly ask for a mutation pass: deliberately break the thing the test claims to cover, run it, and check it fails for the right reason. That caught agent-written tests that asserted nothing, more often than I'd like to admit (or perhaps Claude would like to admit :)). The arena repair alone had 20 engine and 7 AI mutants, each caught by a named test. It even caught the tooling once or twice: Prettier quietly reformatted a mutation away and the "broken" code went green which is kind of funny, so now the agent checks the file actually changed before trusting the run. [Arena repair mutation checks](https://github.com/neil-armstrong-fig/gunsmith/blob/768f30f0896d40bc367aa2955f70ffc5f1bfbaa3/docs/ai-arena-research.md#built-2026-11-20-the-users-go-uncommitted)

For generation I applied the same test-first approach with evals. I wrote down what should count as a usable answer, made sure the eval could catch a bad one, then let the agent change the prompt or pipeline to make the evals pass. One example is building a watchtower arena - effectively a single stairway up from the bottom floor to the top - this proved quite difficult for the model as it was so specific, but having that eval in place meant I could iterate on different approaches, eventually reaching a code based solution to repair it rather than just hoping the model would produce the right result. Having this regression suite gives me cases I can easily run again when I try a different model or a new release. Of course, running the evals against Haiku on each push would add up a little on the cost front, so instead CI runs the eval harness with fake responses on relevant pushes and pull requests just as a baseline regression test. I then keep the paid model runs as an opt-in that I run locally by hand whenever I want to evaluate a new model etc. [Eval workflow](https://github.com/neil-armstrong-fig/gunsmith/blob/768f30f0896d40bc367aa2955f70ffc5f1bfbaa3/.github/workflows/ai-evals.yml) · [Watchtower eval](https://github.com/neil-armstrong-fig/gunsmith/blob/f644ba11f24e4edc415e8c78e7c31f5979637057/docs/ai-arena-research.md#the-watchtower-holds-2026-11-27-engines-platform-growth-then-haiku-55-3-trials-00016-ledger-03579) · [My approach to acceptance tests](/blog/acceptance-test-driven-development/)

At the time of writing the project has:

- 783 browser acceptance tests
- 4,887 unit tests
- 68 property tests
- While the AI eval suite had 392 criteria across 11 specs

## Play Gunsmith

You can practise against the bot in a desktop browser. There's no tutorial yet (it's on the list!), so here's the quick how-to guide: classic WASD to move, the mouse to aim, left click to fire, Ctrl or C to crouch, 1 and 2 to switch weapon, and Esc for the menu. Walk over a weapon you can see to grab it. Fair warning: the bot can be somewhat aggressive. Against a player standing still it wins in [about eight seconds](https://github.com/neil-armstrong-fig/gunsmith/blob/768f30f0896d40bc367aa2955f70ffc5f1bfbaa3/MVP-TODO.md#decisions-and-checks-for-the-user) so it doesn't muck about, I'd recommend you keep moving and use the cover. **Online play and generation are invite-only for now**. If you'd like to try them, send me a message through the contact form. The source is open under the [MIT licence](https://github.com/neil-armstrong-fig/gunsmith/blob/f644ba11f24e4edc415e8c78e7c31f5979637057/LICENSE).

- [Play Gunsmith](https://gunsmith.neilarmstrong.dev/)
- [Ask for an invite](/contact/)
- [Source on GitHub (MIT)](https://github.com/neil-armstrong-fig/gunsmith)

The work is of course never done: I'm now working towards better and modern lag compensation so a shot is judged against where you saw the other fighter, and allowing the AI generation to affect the bullets (spread, bounce, style). Of course I am considering adding public matchmaking and mobile support, and as it does look a bit basic adding a bit more flair. Is a game ever really "released"? [MVP checklist](https://github.com/neil-armstrong-fig/gunsmith/blob/f644ba11f24e4edc415e8c78e7c31f5979637057/MVP-TODO.md) · [Later work](https://github.com/neil-armstrong-fig/gunsmith/blob/f644ba11f24e4edc415e8c78e7c31f5979637057/POSTMVP-TODO.md)
