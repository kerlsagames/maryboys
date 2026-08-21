import camo from "@/assets/figurines/IMG-20250411-WA0012.jpg.asset.json";
import ash from "@/assets/figurines/IMG-20250411-WA0013.jpg.asset.json";
import gtrain from "@/assets/figurines/IMG-20250411-WA0014.jpg.asset.json";
import hank from "@/assets/figurines/IMG-20250411-WA0015.jpg.asset.json";
import tucka from "@/assets/figurines/IMG-20250411-WA0016.jpg.asset.json";
import kerls from "@/assets/figurines/IMG-20250411-WA0017.jpg.asset.json";
import hawthorn from "@/assets/figurines/IMG-20250411-WA0018.jpg.asset.json";
import daz from "@/assets/figurines/IMG-20250411-WA0019.jpg.asset.json";
import heado from "@/assets/figurines/IMG-20250411-WA0020.jpg.asset.json";
import richie from "@/assets/figurines/IMG-20250411-WA0021.jpg.asset.json";
import skip from "@/assets/figurines/IMG-20250411-WA0022.jpg.asset.json";

export type Figurine = {
  url: string;
  name: string;
  tagline: string;
};

/** The 2025 Maryboys action figurine range, in blister packs. */
export const FIGURINES: Figurine[] = [
  { url: kerls.url, name: "Kerls", tagline: "Maryboys overall champ %" },
  { url: skip.url, name: "Skip", tagline: "Yeah bitches!" },
  { url: daz.url, name: "Daz", tagline: "The best in the bizz" },
  { url: hawthorn.url, name: "Hawthorn", tagline: "Cohuna's finest principal" },
  { url: heado.url, name: "Heado", tagline: "Guelfi will play 200 games!" },
  { url: tucka.url, name: "Tucka", tagline: "I just won another NBA multi" },
  { url: ash.url, name: "Ash", tagline: "I once averaged 133 in pub cricket" },
  { url: camo.url, name: "Camo", tagline: "Is that a gas leak? Double bubble Cameron on the way!" },
  { url: hank.url, name: "Hank", tagline: "Hello good chap" },
  { url: gtrain.url, name: "G Train", tagline: "Brrrmmp phhh" },
  { url: richie.url, name: "Richie", tagline: "Appin Park's finest" },
];
