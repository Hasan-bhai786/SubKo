# UI/UX BRIEF & DESIGN SYSTEM
**Project:** SubKo — Creator Promotion & Video Feedback Rewards
**Aesthetic:** Y2K Bento Grid / Pastel Fintech

---

## 1. THE VISUAL PHILOSOPHY
SubKo does not look like a typical "rewards" app. It looks like a high-end neo-brutalist banking app designed by a Y2K streetwear label. 

We reject flat, soulless interfaces. We embrace **tactile, playful, and trustworthy** elements. The app must feel like a premium game where the currency (BUG's) feels heavy and real.

## 2. THE CANVAS & SURFACES
* **The Parchment Canvas (`#FAF9F6`):** The absolute background. A warm off-white that makes pure white cards pop and shadow depth feel authentic.
* **Component Cards (`#FFFFFF`):** Pure white. Used strictly for lists, form inputs, and floating containers.
* **Deep Obsidian Shadow (`#16120F`):** We do not use standard blurred grey shadows. We use sharp, off-black, solid drop shadows. This provides the neo-brutalist "layered paper" effect.

## 3. THE ACCENT PASTELS (Y2K COLORS)
We use vibrant pastels to guide the user's eye, never to overwhelm.
* **Y2K Baby Pink (`#FFB7D5`):** The signature brand accent. Reserved for hero cards, welcome popups, and the Admin Dashboard.
* **Bento Lime/Mint (`#C6F277`):** The color of money. Used for the main Wallet Balance card, primary Call-To-Action buttons, and positive transaction numbers.
* **Warm Peach (`#FFD6AF`):** Used for "Promote" quick actions and Premium VIP task tags.
* **Pastel Lavender (`#E6D5FF`):** Used for "Add Money" quick actions.
* **Accent Royal Blue (`#2A6CFF`):** Deep electric blue. Used for "Refer" actions and high-priority deep-contrast highlights.

## 4. TYPOGRAPHY: EDITORIAL IMPACT
* **Scale & Weight:** Headings are massive (`34px+`) and ultra-bold (`800`). We apply tight letter-spacing (`-0.8`) and tight leading (`1.1`) so headers look like editorial posters.
* **Case Logic:** We use Title Case for section headers to remain friendly. We absolutely reject standard all-caps screaming, EXCEPT for tiny, high-contrast structural badges (e.g., `PREMIUM`, `TASK`).
* **Numbers:** Account balances and transaction amounts use the heaviest font weight available (`900` or `Black`) with tight tracking. A user's money should look bold.

## 5. BENTO GRID ARCHITECTURE
We do not build endless, structureless scrolling lists. We build compartments.
* **The Grid:** The HomeScreen is composed of distinct Bento Box cards. A wide banner for VIP tasks. A solid block for quick actions.
* **The Buttons:** Quick action buttons (`96x84px`) are perfect rounded rectangles with a `16px` radius. Icons are centered; text sits cleanly at the bottom.
* **The Cards:** Balance cards do not have borders. They float via solid background colors (Pink or Lime) and sharp black shadows.

## 6. THE ANIMATION LAYER (MICRO-INTERACTIONS)
Static apps are dead apps. SubKo breathes.
* **The Press:** Every button and card utilizes `AnimatedPressable`. When a user taps, the element physically compresses down (scale `0.96`), and springs back on release.
* **The Entrance:** Forms and lists stagger in. We use `useCardAnimation` with spring physics (`tension: 80, friction: 6`) so elements slide up and fade in smoothly when a screen mounts.
* **The Celebration:** On successful login or signup, a massive `Y2KCelebrationOverlay` triggers, blasting sparkles across the screen, turning a standard auth flow into a dopamine hit.

---
*If it doesn't look like it belongs in an art gallery and perform like it belongs on Wall Street, rewrite the CSS.*
