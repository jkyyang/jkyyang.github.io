/** What a paper does: its own figure, then a drawing in three steps from src/lib/explain. A step has a name of one or two words and one or two short sentences. */
export interface Explanation {
  scene: "video" | "reflex" | "podcast";
  /** The item's own picture comes first, by its name in the paper. */
  figure: { name: string; text: string };
  steps: { name: string; text: string }[];
}

/** A paper or a project. Both are shown the same way: a picture, a title, where it was made or published, keywords, links. */
export interface Item {
  /** The year or years, shown at its station. Items run from the oldest to the newest. */
  when: string;
  title: string;
  /** The name in the index, at most two short lines. */
  short: string;
  /** Wider than high, with what matters near the middle. */
  image: { src: string; alt: string; /** A drawing on pale sky that is never cropped. */ whole?: boolean; /** The side that a small, narrower cut keeps. */ keep?: "left" | "right"; /** Cut at the foot only. */ top?: boolean };
  /** Follows the large picture. */
  explain?: Explanation;
  /** Who made it, who uses it, or where it was published. `label` is read before the name. A logo is a file in public/crests, shown in place of the text. */
  place?: { label?: string; text: string; logo?: string };
  /** Keywords, not sentences. The labels are for screen readers only. */
  facts: { label: string; text: string }[];
  links: { label: string; url: string }[];
}
