/** A paper or a project. Both have the same card: a picture, a title, rows of facts, buttons. */
export interface Item {
  /** The year or years, shown at its station. Items run from the oldest to the newest. */
  when: string;
  title: string;
  /** Cut to about 4:3, so that what matters fills the frame. */
  image: { src: string; alt: string; /** A drawing on pale sky that is never cropped. */ whole?: boolean };
  /** Keywords, not sentences. A logo is a file in public/crests, shown in place of the text. */
  facts: { label: string; text: string; logo?: string }[];
  links: { label: string; url: string }[];
}
