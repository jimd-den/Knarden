/** Shape of read-to-go starter content shipped with the app. */
export interface BundledSourceContent {
  key: string;
  title: string;
  attribution: string;
  sections: { title: string; text: string }[];
}
