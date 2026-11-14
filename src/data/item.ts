/** A paper or a project. Both have the same card: a picture, a title, rows of facts, buttons. */
export interface Item {
  title: string;
  /** Cut to about 4:3, so that what matters fills the frame. */
  image: { src: string; alt: string };
  /** Keywords, not sentences. A logo is a file in public/crests. */
  facts: { label: string; text: string; logo?: string }[];
  links: { label: string; url: string }[];
}
